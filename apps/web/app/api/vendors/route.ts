import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().vendors);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can modify third-party vendor records."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.vendorCode || !body?.name) {
    return NextResponse.json(
      { error: "bad_request", message: "vendorCode and name are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    vendor_code: String(body.vendorCode),
    name: String(body.name),
    service_category: body.serviceCategory ? String(body.serviceCategory) : null,
    criticality: body.criticality ? String(body.criticality) : null,
    owner: body.owner ? String(body.owner) : null,
    status: body.status ? String(body.status) : "ACTIVE",
  };
  getStore().vendors.push(created);
  return NextResponse.json(created, { status: 201 });
}
