import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/grc-store";

export const REFRESH_COOKIE_NAME = "grc360_refresh";

function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get("x-forwarded-proto") || "";
  if (forwardedProto.split(",")[0]?.trim().toLowerCase() === "https") {
    return true;
  }
  return req.nextUrl.protocol === "https:";
}

export function setAuthCookies(
  req: NextRequest,
  res: NextResponse,
  accessToken: string,
  refreshToken: string
) {
  const secure = isHttpsRequest(req);
  const baseOptions = {
    httpOnly: true,
    path: "/",
    secure,
    sameSite: (secure ? "none" : "lax") as "none" | "lax",
    ...(secure ? { partitioned: true } : {}),
  };

  res.cookies.set(AUTH_COOKIE_NAME, accessToken, {
    ...baseOptions,
    maxAge: 60 * 60,
  });

  res.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseOptions,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearAuthCookies(req: NextRequest, res: NextResponse) {
  const secure = isHttpsRequest(req);
  const baseOptions = {
    httpOnly: true,
    path: "/",
    secure,
    sameSite: (secure ? "none" : "lax") as "none" | "lax",
    maxAge: 0,
    ...(secure ? { partitioned: true } : {}),
  };

  res.cookies.set(AUTH_COOKIE_NAME, "", baseOptions);
  res.cookies.set(REFRESH_COOKIE_NAME, "", baseOptions);
}
