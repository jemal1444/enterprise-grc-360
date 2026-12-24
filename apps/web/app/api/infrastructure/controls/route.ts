import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const domainCode = (req.nextUrl.searchParams.get("domainCode") || "").trim().toUpperCase();
  const controls = getStore().infraControls;
  return NextResponse.json(
    domainCode ? controls.filter((c) => c.domain_code.toUpperCase() === domainCode) : controls
  );
}
