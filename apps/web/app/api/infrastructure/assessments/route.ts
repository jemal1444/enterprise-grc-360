import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json(
    store.infraAssessments.map((a) => {
      const resps = store.infraResponses.filter((r) => r.assessment_id === a.id);
      return {
        ...a,
        total_controls: resps.length,
        compliant_count: resps.filter((r) => r.answer === "YES").length,
        gap_count: resps.filter((r) => r.answer === "NO" || r.answer === "PARTIAL").length,
      };
    })
  );
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can launch infrastructure assessments."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.name || !String(body.name).trim()) {
    return NextResponse.json({ error: "bad_request", message: "name is required" }, { status: 400 });
  }
  const store = getStore();
  const assessor = body.assessor ? String(body.assessor).trim() : session.username;
  const assessment = {
    id: nextId(),
    name: String(body.name).trim(),
    assessor,
    assessment_date: body.assessmentDate ? String(body.assessmentDate).trim() : new Date().toISOString().slice(0, 10),
    status: body.status ? String(body.status).trim().toUpperCase() : "IN_PROGRESS",
  };
  store.infraAssessments.unshift(assessment);
  for (const c of store.infraControls) {
    store.infraResponses.push({
      id: nextId(),
      assessment_id: assessment.id,
      control_id: c.id,
      answer: "UNANSWERED",
      evidence_note: null,
      gap: null,
      recommendation: null,
      owner: assessor,
      target_date: null,
      status: "OPEN",
    });
  }
  return NextResponse.json(assessment, { status: 201 });
}
