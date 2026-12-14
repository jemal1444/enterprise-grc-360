import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);
  const activeEngagements = store.engagements.filter(
    (e) => !["CLOSED", "CANCELLED"].includes(e.status.toUpperCase())
  ).length;
  const openFindings = store.findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
  );
  const priorityFindings = openFindings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase())
  ).length;
  const openFollowUps = store.followUps.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
  );
  const overdueFollowUps = openFollowUps.filter(
    (f) => Boolean(f.dueDate) && f.dueDate! < today
  ).length;

  return NextResponse.json({
    activeEngagements,
    findings: {
      total: store.findings.length,
      open: openFindings.length,
      priority: priorityFindings,
    },
    followUps: {
      total: store.followUps.length,
      open: openFollowUps.length,
      overdue: overdueFollowUps,
    },
  });
}
