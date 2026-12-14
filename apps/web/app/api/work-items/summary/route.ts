import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const items = getStore().workItems;
  const open = items.filter((w) => w.status.toUpperCase() === "OPEN").length;
  const inProgress = items.filter((w) => w.status.toUpperCase() === "IN_PROGRESS").length;
  const closed = items.filter((w) => w.status.toUpperCase() === "CLOSED").length;
  return NextResponse.json({
    total: items.length,
    open,
    inProgress,
    closed,
  });
}
