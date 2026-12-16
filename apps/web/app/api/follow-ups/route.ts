import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const status = req.nextUrl.searchParams.get("status");
  const overdue = req.nextUrl.searchParams.get("overdue") === "true";
  const today = new Date().toISOString().slice(0, 10);

  let rows = getStore().followUps;
  if (status) {
    rows = rows.filter((f) => f.status === status);
  }
  if (overdue) {
    rows = rows.filter(
      (f) =>
        Boolean(f.dueDate) &&
        f.dueDate! < today &&
        !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
    );
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot create audit follow-up actions."
  );
  if (session instanceof NextResponse) return session;
  try {
    const body = await req.json();
    const actionTitle = typeof body?.actionTitle === "string" ? body.actionTitle.trim() : "";
    const actionOwner = typeof body?.actionOwner === "string" ? body.actionOwner.trim() : "";
    if (!actionTitle || !actionOwner) {
      return NextResponse.json(
        { error: "bad_request", message: "Action title and owner are required" },
        { status: 400 }
      );
    }
    const now = new Date().toISOString();
    const created = {
      id: nextId(),
      findingId: typeof body?.findingId === "number" ? body.findingId : null,
      actionCode: typeof body?.actionCode === "string" && body.actionCode.trim() ? body.actionCode.trim() : null,
      actionTitle,
      actionDescription: typeof body?.actionDescription === "string" ? body.actionDescription : null,
      actionOwner,
      ownerEmail: typeof body?.ownerEmail === "string" && body.ownerEmail.trim() ? body.ownerEmail.trim() : null,
      dueDate: typeof body?.dueDate === "string" && body.dueDate ? body.dueDate : null,
      status: typeof body?.status === "string" && body.status ? body.status : "OPEN",
      managementResponse: typeof body?.managementResponse === "string" ? body.managementResponse : null,
      verificationStatus: "PENDING",
      reminderEnabled: body?.reminderEnabled === undefined ? true : Boolean(body.reminderEnabled),
      createdAt: now,
      updatedAt: now,
    };
    getStore().followUps.unshift(created);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid follow-up payload" },
      { status: 400 }
    );
  }
}
