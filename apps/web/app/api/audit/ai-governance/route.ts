import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().aiGovernanceState);
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers have read-only access and cannot modify AI Governance Framework or Acceptable-Use Policy records."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const state = getStore().aiGovernanceState;

  if (Array.isArray(body?.rules)) {
    state.rules = body.rules;
  }
  if (Array.isArray(body?.platforms)) {
    state.platforms = body.platforms;
  }
  if (Array.isArray(body?.attestations)) {
    state.attestations = body.attestations;
  }
  if (Array.isArray(body?.oversightBodies)) {
    state.oversightBodies = body.oversightBodies;
  }
  if (Array.isArray(body?.ethicalPrinciples)) {
    state.ethicalPrinciples = body.ethicalPrinciples;
  }
  if (Array.isArray(body?.raciMatrix)) {
    state.raciMatrix = body.raciMatrix;
  }
  if (Array.isArray(body?.approvalGates)) {
    state.approvalGates = body.approvalGates;
  }

  state.updatedAt = new Date().toISOString();
  state.updatedBy = session.displayName || session.username;

  return NextResponse.json(state);
}
