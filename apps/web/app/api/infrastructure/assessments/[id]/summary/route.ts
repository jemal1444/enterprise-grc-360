import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/grc-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  return NextResponse.json({
    id: Number(id),
    name: "Infrastructure Assessment",
    status: "DRAFT",
    total_controls: 0,
    completed: 0,
    gaps: 0,
    compliant: 0,
  });
}
