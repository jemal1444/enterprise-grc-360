import { NextResponse } from "next/server";
import { isSetupRequired } from "@/lib/grc-store";

export async function GET() {
  return NextResponse.json({
    setupRequired: isSetupRequired(),
  });
}
