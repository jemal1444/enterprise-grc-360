import { NextRequest, NextResponse } from "next/server";
import { getStore, issueTokens } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const raw = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "";
    if (!raw) {
      return NextResponse.json(
        { error: "unauthorized", message: "Invalid refresh token" },
        { status: 401 }
      );
    }
    const store = getStore();
    const existing = store.refreshSessions.get(raw);
    if (!existing || existing.revoked || existing.expiresAt < Date.now()) {
      return NextResponse.json(
        { error: "unauthorized", message: "Expired refresh token" },
        { status: 401 }
      );
    }
    existing.revoked = true;
    return NextResponse.json(issueTokens(existing.username));
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Malformed refresh request" },
      { status: 400 }
    );
  }
}
