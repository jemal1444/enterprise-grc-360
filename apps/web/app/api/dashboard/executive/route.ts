import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const items = getStore().workItems;
  return NextResponse.json({
    workItems: items.length,
    open: items.filter((w) => w.status.toUpperCase() === "OPEN").length,
    inProgress: items.filter((w) => w.status.toUpperCase() === "IN_PROGRESS").length,
    closed: items.filter((w) => w.status.toUpperCase() === "CLOSED").length,
  });
}
