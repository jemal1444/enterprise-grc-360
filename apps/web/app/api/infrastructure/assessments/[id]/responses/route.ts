import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const store = getStore();
  const assessment = store.infraAssessments.find((a) => a.id === Number(id));
  if (!assessment) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const ctrlById = new Map(store.infraControls.map((c) => [c.id, c]));
  const domById = new Map(store.infraDomains.map((d) => [d.id, d]));
  const rows = store.infraResponses
    .filter((r) => r.assessment_id === assessment.id)
    .map((r) => {
      const ctrl = ctrlById.get(r.control_id);
      const dom = ctrl ? domById.get(ctrl.domain_id) : undefined;
      return {
        ...r,
        control_ref: ctrl?.control_ref || "",
        control_title: ctrl?.title || "",
        pillar: ctrl?.pillar || "RELIABILITY",
        criticality: ctrl?.criticality || "HIGH",
        guidance: ctrl?.guidance || "",
        domain_code: dom?.code || ctrl?.domain_code || "",
        domain_name: dom?.name || "",
      };
    });
  return NextResponse.json(rows);
}
