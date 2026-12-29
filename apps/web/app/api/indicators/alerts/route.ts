import { NextRequest, NextResponse } from "next/server";
import {
  authenticateSession,
  getStore,
  requireRoles,
  type GrcRole,
} from "@/lib/grc-store";
import {
  buildDigestBreachEmail,
  dispatchKpiAlertEmail,
  getAlertProviderStatus,
  parseAndValidateEmails,
  type AlertIndicatorType,
  type AlertSeverity,
  type KpiAlertLogEntry,
} from "@/lib/kpi-alerts";

const CONFIG_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER"];
const DISPATCH_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"];

const ALLOWED_SEVERITIES: AlertSeverity[] = ["RED", "AMBER"];
const ALLOWED_TYPES: AlertIndicatorType[] = ["KPI", "KRI", "KCI"];

export async function GET(req: NextRequest) {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const { config, logs } = store.kpiAlerts;
  const breachedIndicators = store.indicators.filter((i) =>
    config.triggerSeverities.includes(i.breach_status as AlertSeverity) &&
    config.indicatorTypes.includes(i.indicator_type as AlertIndicatorType)
  );
  const allFlagged = store.indicators.filter((i) => i.breach_status !== "GREEN");
  const provider = getAlertProviderStatus();

  return NextResponse.json({
    config,
    logs,
    totalIndicators: store.indicators.length,
    breachedIndicators,
    allFlaggedCount: allFlagged.length,
    provider,
    digestPreview:
      breachedIndicators.length > 0 ? buildDigestBreachEmail(breachedIndicators) : null,
    permissions: {
      canConfigure: CONFIG_ROLES.includes(session.role),
      canDispatch: DISPATCH_ROLES.includes(session.role),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    CONFIG_ROLES,
    "Only GRC Administrators or IT Risk Managers can configure KPI alert rules."
  );
  if (session instanceof NextResponse) return session;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON body." }, { status: 400 });
  }

  const state = getStore().kpiAlerts;
  const next = { ...state.config };

  if (typeof body.enabled === "boolean") {
    next.enabled = body.enabled;
  }

  if (body.recipients !== undefined) {
    const parsed = parseAndValidateEmails(body.recipients);
    if (parsed.invalid.length > 0) {
      return NextResponse.json(
        {
          error: "bad_request",
          message: `Invalid email address(es): ${parsed.invalid.slice(0, 5).join(", ")}`,
        },
        { status: 400 }
      );
    }
    next.recipients = parsed.valid;
  }

  if (Array.isArray(body.triggerSeverities)) {
    const filtered = body.triggerSeverities
      .map((s) => String(s || "").trim().toUpperCase())
      .filter((s): s is AlertSeverity => ALLOWED_SEVERITIES.includes(s as AlertSeverity));
    if (filtered.length === 0) {
      return NextResponse.json(
        { error: "bad_request", message: "Select at least one severity trigger (RED or AMBER)." },
        { status: 400 }
      );
    }
    next.triggerSeverities = Array.from(new Set(filtered));
  }

  if (Array.isArray(body.indicatorTypes)) {
    const filtered = body.indicatorTypes
      .map((t) => String(t || "").trim().toUpperCase())
      .filter((t): t is AlertIndicatorType => ALLOWED_TYPES.includes(t as AlertIndicatorType));
    if (filtered.length === 0) {
      return NextResponse.json(
        { error: "bad_request", message: "Select at least one indicator type (KPI, KRI, or KCI)." },
        { status: 400 }
      );
    }
    next.indicatorTypes = Array.from(new Set(filtered));
  }

  if (body.cooldownMinutes !== undefined) {
    const n = Number(body.cooldownMinutes);
    if (!Number.isFinite(n) || n < 0 || n > 10080) {
      return NextResponse.json(
        { error: "bad_request", message: "Cooldown must be between 0 and 10080 minutes." },
        { status: 400 }
      );
    }
    next.cooldownMinutes = Math.round(n);
  }

  next.updatedBy = session.username;
  next.updatedAt = new Date().toISOString();
  state.config = next;

  return NextResponse.json({
    config: state.config,
    provider: getAlertProviderStatus(),
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    DISPATCH_ROLES,
    "Only GRC Administrators, IT Risk Managers, or Compliance Officers can trigger alert digests."
  );
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const state = store.kpiAlerts;
  const matched = store.indicators.filter(
    (i) =>
      state.config.triggerSeverities.includes(i.breach_status as AlertSeverity) &&
      state.config.indicatorTypes.includes(i.indicator_type as AlertIndicatorType)
  );

  if (matched.length === 0) {
    return NextResponse.json(
      {
        error: "no_breached_indicators",
        message: "No KPI, KRI, or KCI indicators currently exceed the configured alert thresholds.",
      },
      { status: 400 }
    );
  }

  const email = buildDigestBreachEmail(matched);
  const dispatch = await dispatchKpiAlertEmail({
    recipients: state.config.recipients,
    subject: email.subject,
    body: email.body,
  });

  const highestSeverity: AlertSeverity = matched.some((i) => i.breach_status === "RED") ? "RED" : "AMBER";
  const entry: KpiAlertLogEntry = {
    id: state.nextAlertId++,
    timestamp: new Date().toISOString(),
    triggerMode: "MANUAL_DIGEST",
    indicatorCode: `${matched.length} ITEM${matched.length === 1 ? "" : "S"}`,
    indicatorName: `Breach Digest (${matched.map((i) => i.code).slice(0, 4).join(", ")}${matched.length > 4 ? ", ..." : ""})`,
    indicatorType: Array.from(new Set(matched.map((i) => i.indicator_type))).join("/"),
    previousBreachStatus: "DIGEST",
    newBreachStatus: highestSeverity,
    currentValue: null,
    threshold: null,
    unit: null,
    recipients: [...state.config.recipients],
    subject: email.subject,
    body: email.body,
    deliveryStatus: dispatch.deliveryStatus,
    providerMode: dispatch.providerMode,
    providerNote: dispatch.providerNote,
    triggeredBy: session.username,
  };

  state.logs.unshift(entry);
  if (state.logs.length > 200) {
    state.logs.length = 200;
  }

  return NextResponse.json(
    {
      alert: entry,
      provider: getAlertProviderStatus(),
    },
    { status: 201 }
  );
}
