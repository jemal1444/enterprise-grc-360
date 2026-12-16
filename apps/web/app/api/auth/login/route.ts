import { NextRequest, NextResponse } from "next/server";
import { setAuthCookies } from "@/lib/auth-cookie";
import { authenticateUserCredentials, isSetupRequired, issueTokens } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    if (isSetupRequired()) {
      return NextResponse.json(
        {
          error: "setup_required",
          message: "Initial workspace security setup is required before signing in.",
        },
        { status: 409 }
      );
    }
    const body = await req.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!username || !password) {
      return NextResponse.json(
        { error: "unauthorized", message: "Username and password are required" },
        { status: 400 }
      );
    }
    const auth = authenticateUserCredentials(username, password);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.status === 403 ? "forbidden" : "unauthorized", message: auth.message },
        { status: auth.status }
      );
    }
    const issued = issueTokens(auth.user);
    const res = NextResponse.json(issued);
    setAuthCookies(req, res, issued.accessToken, issued.refreshToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Malformed login request" },
      { status: 400 }
    );
  }
}

