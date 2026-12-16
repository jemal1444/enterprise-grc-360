import { NextRequest, NextResponse } from "next/server";
import { authenticateSession, extractBearerOrCookieToken } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;
  const { token } = extractBearerOrCookieToken(req);
  return NextResponse.json({
    userId: session.userId,
    username: session.username,
    displayName: session.displayName,
    role: session.role,
    permissions: session.permissions,
    accessToken: token,
  });
}

