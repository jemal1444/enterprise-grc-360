import { NextRequest, NextResponse } from "next/server";
import { issueTokens } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!username || !password) {
      return NextResponse.json(
        { error: "unauthorized", message: "Invalid username or password" },
        { status: 401 }
      );
    }
    return NextResponse.json(issueTokens(username));
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Malformed login request" },
      { status: 400 }
    );
  }
}
