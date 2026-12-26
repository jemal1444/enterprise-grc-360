import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import {
  defaultRiskWeightForCriticality,
  type ControlFrequency,
  type ControlType,
  type CriticalityLevel,
} from "@/lib/ifb-catalog-seed";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const domain = req.nextUrl.searchParams.get("domain");
  const domainCode = req.nextUrl.searchParams.get("domainCode");
  const shariah = req.nextUrl.searchParams.get("shariah");
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  const rows = getStore().controls.filter((c) => {
    if (!c.active) return false;
    if (domain && c.domain !== domain && c.domain_code !== domain) return false;
    if (domainCode && c.domain_code !== domainCode) return false;
    if (shariah === "true" && !c.shariah_relevant) return false;
    if (q) {
      const hay = `${c.control_code} ${c.title} ${c.domain} ${c.control_objective || ""} ${c.owner || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "COMPLIANCE_OFFICER", "IS_SECURITY_OFFICER", "IT_CONTROL_OWNER"],
    "Only authorized control governance roles can add controls to the control library."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const body = await req.json();
  if (!body?.controlCode || !body?.title || (!body?.domain && !body?.domainCode)) {
    return NextResponse.json(
      { error: "bad_request", message: "controlCode, title, and domain are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.controlCode).trim().toUpperCase();
  if (store.controls.some((c) => c.control_code.toUpperCase() === code)) {
    return NextResponse.json(
      { error: "conflict", message: `Control code ${code} already exists` },
      { status: 409 }
    );
  }

  const criticality = (body.criticality || "MEDIUM") as CriticalityLevel;
  const rawWeight = body.riskWeight ?? body.risk_weight;
  let riskWeight = defaultRiskWeightForCriticality(criticality);
  if (rawWeight !== undefined && rawWeight !== null && rawWeight !== "") {
    const parsed = Number(rawWeight);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10) {
      return NextResponse.json(
        { error: "bad_request", message: "riskWeight must be an integer between 1 and 10" },
        { status: 400 }
      );
    }
    riskWeight = parsed;
  }

  const matchedDomain = store.controlDomains.find(
    (d) => d.code === body.domainCode || d.name === body.domain
  );

  const created = {
    id: nextId(),
    control_code: code,
    title: String(body.title).trim(),
    domain: matchedDomain ? matchedDomain.name : String(body.domain),
    domain_code: matchedDomain ? matchedDomain.code : body.domainCode ? String(body.domainCode) : undefined,
    control_objective: body.controlObjective
      ? String(body.controlObjective).trim()
      : body.description
        ? String(body.description).trim()
        : String(body.title).trim(),
    control_type: (body.controlType || "Preventive") as ControlType,
    review_frequency: (body.reviewFrequency || "Quarterly") as ControlFrequency,
    evidence_expectations: body.evidenceExpectations
      ? String(body.evidenceExpectations).trim()
      : "Signed control execution log and periodic review evidence.",
    shariah_relevant: Boolean(body.shariahRelevant),
    description: body.description ? String(body.description) : body.controlObjective ? String(body.controlObjective) : null,
    owner: body.owner ? String(body.owner) : matchedDomain?.lead_role || auth,
    criticality,
    risk_weight: riskWeight,
    active: true,
  };
  store.controls.push(created);
  return NextResponse.json(created, { status: 201 });
}
