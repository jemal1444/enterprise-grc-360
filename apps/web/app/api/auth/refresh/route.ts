import { NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME, setAuthCookies } from "@/lib/auth-cookie";
import { getStore, isCrossOriginCookieRequest, issueTokens } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bodyToken = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "";
    const cookieToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value?.trim() || "";
    if (!bodyToken && cookieToken && isCrossOriginCookieRequest(req)) {
      return NextResponse.json(
        { error: "forbidden", message: "Cross-origin refresh request rejected" },
        { status: 403 }
      );
    }
    const raw = bodyToken || cookieToken;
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
    const user = store.users.find((u) => u.id === existing.userId);
    if (!user || !user.enabled || user.locked) {
      existing.revoked = true;
      return NextResponse.json(
        { error: "unauthorized", message: "Account disabled, locked, or missing" },
        { status: 401 }
      );
    }
    existing.revoked = true;
    const issued = issueTokens(user);
    const res = NextResponse.json(issued);
    setAuthCookies(req, res, issued.accessToken, issued.refreshToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Malformed refresh request" },
      { status: 400 }
    );
  }
}

