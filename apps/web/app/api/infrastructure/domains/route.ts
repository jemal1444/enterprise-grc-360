import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const counts = new Map<number, number>();
  for (const c of store.infraControls) {
    counts.set(c.domain_id, (counts.get(c.domain_id) || 0) + 1);
  }
  return NextResponse.json(
    store.infraDomains.map((d) => ({
      ...d,
      control_count: counts.get(d.id) ?? d.control_count,
    }))
  );
}

