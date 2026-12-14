import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().risks);
}

export async function POST(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const body = await req.json();
  if (!body?.riskCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "riskCode and title are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    risk_code: String(body.riskCode),
    title: String(body.title),
    category: body.category ? String(body.category) : null,
    description: body.description ? String(body.description) : null,
    owner: body.owner ? String(body.owner) : null,
    inherent_likelihood: body.inherentLikelihood != null ? Number(body.inherentLikelihood) : null,
    inherent_impact: body.inherentImpact != null ? Number(body.inherentImpact) : null,
    residual_likelihood: body.residualLikelihood != null ? Number(body.residualLikelihood) : null,
    residual_impact: body.residualImpact != null ? Number(body.residualImpact) : null,
    treatment: body.treatment ? String(body.treatment) : "MITIGATE",
    status: body.status ? String(body.status) : "OPEN",
    created_at: new Date().toISOString(),
  };
  getStore().risks.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
