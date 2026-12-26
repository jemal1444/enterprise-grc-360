import { NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME, clearAuthCookies } from "@/lib/auth-cookie";
import {
  extractBearerOrCookieToken,
  getStore,
  isCrossOriginCookieRequest,
} from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    const store = getStore();
    const { token: accessToken, viaCookie } = extractBearerOrCookieToken(req);
    const body = await req.json().catch(() => ({}));
    const bodyRefresh = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "";
    const cookieRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value?.trim() || "";
    const usesCookieAuth = viaCookie || (!bodyRefresh && Boolean(cookieRefresh));
    if (usesCookieAuth && isCrossOriginCookieRequest(req)) {
      return NextResponse.json(
        { error: "forbidden", message: "Cross-origin logout request rejected" },
        { status: 403 }
      );
    }
    if (accessToken) {
      store.accessTokens.delete(accessToken);
    }
    const raw = bodyRefresh || cookieRefresh;
    if (raw) {
      const session = store.refreshSessions.get(raw);
      if (session) session.revoked = true;
    }
    const res = NextResponse.json({ status: "revoked" });
    clearAuthCookies(req, res);
    return res;
  } catch {
    const res = NextResponse.json({ status: "revoked" });
    clearAuthCookies(req, res);
    return res;
  }
}

