import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const statusFilter = req.nextUrl.searchParams.get("status");
  const templates = statusFilter
    ? store.checklistTemplates.filter((t) => t.status === statusFilter)
    : store.checklistTemplates;

  const result = templates.map((t) => {
    const items = store.checklistItems
      .filter((i) => i.template_id === t.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    const passCount = items.filter((i) => i.result === "PASS").length;
    const failCount = items.filter((i) => i.result === "FAIL").length;
    const naCount = items.filter((i) => i.result === "N/A").length;
    const testedCount = items.filter((i) => i.result !== "PENDING").length;
    return {
      ...t,
      pass_count: passCount,
      fail_count: failCount,
      na_count: naCount,
      tested_count: testedCount,
      items,
    };
  });

  return NextResponse.json(result);
}
