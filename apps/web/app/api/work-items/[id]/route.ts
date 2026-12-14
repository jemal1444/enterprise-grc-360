import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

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
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const item = getStore().workItems.find((w) => w.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.module === "string") item.module = body.module;
  if (typeof body?.title === "string") item.title = body.title;
  if (typeof body?.description === "string") item.description = body.description;
  if (typeof body?.status === "string") item.status = body.status;
  if (typeof body?.priority === "string") item.priority = body.priority;
  if (typeof body?.owner === "string") item.owner = body.owner;
  if (typeof body?.dueDate === "string") item.dueDate = body.dueDate;
  return NextResponse.json(item);
}
