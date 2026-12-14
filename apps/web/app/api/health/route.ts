import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "UP", service: "enterprise-grc-360" });
}
