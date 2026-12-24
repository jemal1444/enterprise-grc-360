import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles } from "@/lib/grc-store";
import type { ControlFrequency, ControlType, CriticalityLevel } from "@/lib/ifb-catalog-seed";

const VALID_TYPES: ControlType[] = ["Preventive", "Detective", "Corrective", "Directive"];
const VALID_FREQS: ControlFrequency[] = [
  "Continuous",
  "Per-Transaction",
  "Monthly",
  "Quarterly",
  "Semi-Annual",
  "Annual",
];
const VALID_CRITS: CriticalityLevel[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can update baseline controls."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const controlId = Number(id);
  if (!Number.isInteger(controlId) || controlId <= 0) {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid control id" },
      { status: 400 }
    );
  }

  const store = getStore();
  const control = store.controls.find((c) => c.id === controlId && c.active);
  if (!control) {
    return NextResponse.json(
      { error: "not_found", message: "Control not found" },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "bad_request", message: "Request body is required" },
      { status: 400 }
    );
  }

  const reason =
    typeof body.reason === "string" && body.reason.trim()
      ? body.reason.trim().slice(0, 400)
      : null;
  const now = new Date().toISOString();
  const newLogs: Array<{
    event_type: "WEIGHT_UPDATE" | "DETAILS_UPDATE";
    field_label: string;
    old_value: string | null;
    new_value: string;
  }> = [];

  const hasWeight =
    body.riskWeight !== undefined || body.risk_weight !== undefined;
  if (hasWeight) {
    const rawWeight = body.riskWeight ?? body.risk_weight;
    const parsed = Number(rawWeight);
    if (
      rawWeight === null ||
      rawWeight === "" ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 10
    ) {
      return NextResponse.json(
        {
          error: "bad_request",
          message: "riskWeight must be an integer between 1 and 10.",
        },
        { status: 400 }
      );
    }
    const prevWeight = control.risk_weight ?? 5;
    if (prevWeight !== parsed) {
      control.risk_weight = parsed;
      newLogs.push({
        event_type: "WEIGHT_UPDATE",
        field_label: "Risk Weight",
        old_value: `${prevWeight} / 10`,
        new_value: `${parsed} / 10`,
      });
    }
  }

  if (typeof body.title === "string") {
    const nextTitle = body.title.trim();
    if (!nextTitle) {
      return NextResponse.json(
        { error: "bad_request", message: "Control title cannot be empty." },
        { status: 400 }
      );
    }
    if (nextTitle !== control.title) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Title",
        old_value: control.title,
        new_value: nextTitle,
      });
      control.title = nextTitle;
    }
  }

  if (typeof body.owner === "string") {
    const nextOwner = body.owner.trim() || "Unassigned";
    if (nextOwner !== (control.owner || "Unassigned")) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Owner",
        old_value: control.owner || "Unassigned",
        new_value: nextOwner,
      });
      control.owner = nextOwner;
    }
  }

  if (body.criticality !== undefined) {
    const nextCrit = String(body.criticality).trim().toUpperCase() as CriticalityLevel;
    if (!VALID_CRITS.includes(nextCrit)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid criticality level." },
        { status: 400 }
      );
    }
    if (nextCrit !== control.criticality) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Criticality",
        old_value: control.criticality,
        new_value: nextCrit,
      });
      control.criticality = nextCrit;
    }
  }

  const rawType = body.controlType ?? body.control_type;
  if (rawType !== undefined) {
    const nextType = String(rawType).trim() as ControlType;
    if (!VALID_TYPES.includes(nextType)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid control type." },
        { status: 400 }
      );
    }
    if (nextType !== control.control_type) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Control Type",
        old_value: control.control_type || "Preventive",
        new_value: nextType,
      });
      control.control_type = nextType;
    }
  }

  const rawFreq = body.reviewFrequency ?? body.review_frequency;
  if (rawFreq !== undefined) {
    const nextFreq = String(rawFreq).trim() as ControlFrequency;
    if (!VALID_FREQS.includes(nextFreq)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid review frequency." },
        { status: 400 }
      );
    }
    if (nextFreq !== control.review_frequency) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Review Frequency",
        old_value: control.review_frequency || "Quarterly",
        new_value: nextFreq,
      });
      control.review_frequency = nextFreq;
    }
  }

  const rawObj = body.controlObjective ?? body.control_objective;
  if (typeof rawObj === "string") {
    const nextObj = rawObj.trim();
    if (nextObj && nextObj !== (control.control_objective || control.description || "")) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Control Objective",
        old_value: (control.control_objective || control.description || "").slice(0, 140),
        new_value: nextObj.slice(0, 140),
      });
      control.control_objective = nextObj;
      control.description = nextObj;
    }
  }

  const rawEv = body.evidenceExpectations ?? body.evidence_expectations;
  if (typeof rawEv === "string") {
    const nextEv = rawEv.trim();
    if (nextEv && nextEv !== (control.evidence_expectations || "")) {
      newLogs.push({
        event_type: "DETAILS_UPDATE",
        field_label: "Evidence Expectations",
        old_value: (control.evidence_expectations || "").slice(0, 140),
        new_value: nextEv.slice(0, 140),
      });
      control.evidence_expectations = nextEv;
    }
  }

  const rawShariah = body.shariahRelevant ?? body.shariah_relevant;
  if (typeof rawShariah === "boolean" && rawShariah !== Boolean(control.shariah_relevant)) {
    newLogs.push({
      event_type: "DETAILS_UPDATE",
      field_label: "Shariah Relevance",
      old_value: control.shariah_relevant ? "Required" : "Standard",
      new_value: rawShariah ? "Required" : "Standard",
    });
    control.shariah_relevant = rawShariah;
  }

  const createdLogs = newLogs.map((entry) => {
    const record = {
      id: nextId(),
      control_id: control.id,
      control_code: control.control_code,
      control_title: control.title,
      event_type: entry.event_type,
      field_label: entry.field_label,
      old_value: entry.old_value,
      new_value: entry.new_value,
      changed_by: session.username,
      actor_role: session.role,
      reason,
      created_at: now,
    };
    store.controlAuditLogs.unshift(record);
    return record;
  });

  return NextResponse.json({
    ...control,
    auditLogsAdded: createdLogs,
  });
}
