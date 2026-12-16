import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().obligations);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can modify regulatory obligations."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "title is required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    reference_code: body.referenceCode ? String(body.referenceCode) : null,
    title: String(body.title),
    source: body.source ? String(body.source) : null,
    effective_date: null,
    owner: body.owner ? String(body.owner) : null,
    status: body.status ? String(body.status) : "NOT_ASSESSED",
  };
  getStore().obligations.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
