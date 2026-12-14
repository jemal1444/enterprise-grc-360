import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const domain = req.nextUrl.searchParams.get("domain");
  const rows = getStore().controls.filter((c) => c.active && (!domain || c.domain === domain));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const body = await req.json();
  if (!body?.controlCode || !body?.title || !body?.domain) {
    return NextResponse.json(
      { error: "bad_request", message: "controlCode, title, and domain are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    control_code: String(body.controlCode),
    title: String(body.title),
    domain: String(body.domain),
    description: body.description ? String(body.description) : null,
    owner: body.owner ? String(body.owner) : null,
    criticality: body.criticality ? String(body.criticality) : "MEDIUM",
    active: true,
  };
  getStore().controls.push(created);
  return NextResponse.json(created, { status: 201 });
}
