import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const raw = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "";
    if (raw) {
      const session = getStore().refreshSessions.get(raw);
      if (session) session.revoked = true;
    }
    return NextResponse.json({ status: "revoked" });
  } catch {
    return NextResponse.json({ status: "revoked" });
  }
}
