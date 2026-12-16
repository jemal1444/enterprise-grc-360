import { NextRequest, NextResponse } from "next/server";
import {
  authenticate,
  getStore,
  isAuditWorkItemModule,
  requireRoles,
} from "@/lib/grc-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const item = getStore().workItems.find((w) => w.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(item);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify work items."
  );
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().workItems.find((w) => w.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  const nextModule = typeof body?.module === "string" ? body.module.trim() : item.module;
  if (
    session.role === "INTERNAL_AUDITOR" &&
    (!isAuditWorkItemModule(item.module) || !isAuditWorkItemModule(nextModule))
  ) {
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Internal Auditors can only modify Internal Audit and NBE Audit work items.",
      },
      { status: 403 }
    );
  }
  if (typeof body?.module === "string" && body.module.trim()) item.module = body.module.trim();
  if (typeof body?.title === "string") item.title = body.title;
  if (typeof body?.description === "string") item.description = body.description;
  if (typeof body?.status === "string") item.status = body.status;
  if (typeof body?.priority === "string") item.priority = body.priority;
  if (typeof body?.owner === "string") item.owner = body.owner;
  if (typeof body?.dueDate === "string") item.dueDate = body.dueDate;
  return NextResponse.json(item);
}
