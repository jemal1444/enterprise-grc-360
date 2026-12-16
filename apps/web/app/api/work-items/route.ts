import { NextRequest, NextResponse } from "next/server";
import {
  authenticate,
  getStore,
  isAuditWorkItemModule,
  nextId,
  requireRoles,
} from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const mod = req.nextUrl.searchParams.get("module");
  const items = getStore().workItems;
  const filtered = mod
    ? items.filter((w) => w.module.toLowerCase() === mod.toLowerCase())
    : items;
  return NextResponse.json(filtered);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers have read-only access and cannot create work items."
  );
  if (session instanceof NextResponse) return session;
  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const mod = typeof body?.module === "string" ? body.module.trim() : "";
    if (!title || !mod) {
      return NextResponse.json(
        { error: "bad_request", message: "module and title are required" },
        { status: 400 }
      );
    }
    if (session.role === "INTERNAL_AUDITOR" && !isAuditWorkItemModule(mod)) {
      return NextResponse.json(
        {
          error: "forbidden",
          message:
            "Internal Auditors can only create work items under Internal Audit or NBE Audit.",
        },
        { status: 403 }
      );
    }
    const item = {
      id: nextId(),
      module: mod,
      title,
      description: typeof body?.description === "string" ? body.description : "",
      status: typeof body?.status === "string" && body.status ? body.status : "OPEN",
      priority: typeof body?.priority === "string" && body.priority ? body.priority : "MEDIUM",
      owner: typeof body?.owner === "string" && body.owner ? body.owner : undefined,
      dueDate: typeof body?.dueDate === "string" && body.dueDate ? body.dueDate : undefined,
      createdAt: new Date().toISOString(),
    };
    getStore().workItems.unshift(item);
    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid work item payload" },
      { status: 400 }
    );
  }
}
