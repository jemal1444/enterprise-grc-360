import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const risk = getStore().risks.find((r) => r.id === Number(id));
  if (!risk) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body?.title === "string") risk.title = body.title;
  if (typeof body?.description === "string") risk.description = body.description;
  if (typeof body?.owner === "string") risk.owner = body.owner;
  if (body?.residualLikelihood != null) risk.residual_likelihood = Number(body.residualLikelihood);
  if (body?.residualImpact != null) risk.residual_impact = Number(body.residualImpact);
  if (typeof body?.treatment === "string") risk.treatment = body.treatment;
  if (typeof body?.status === "string") risk.status = body.status;
  return NextResponse.json(risk);
}
