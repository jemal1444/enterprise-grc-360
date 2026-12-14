import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const todayMs = Date.now();
  const todayStr = new Date(todayMs).toISOString().slice(0, 10);

  const completedAudits = store.engagements.filter(
    (e) => e.status.toUpperCase() === "COMPLETED" || e.status.toUpperCase() === "CLOSED"
  );
  const inProgressAudits = store.engagements.filter((e) =>
    ["IN_PROGRESS", "FIELDWORK", "REPORTING"].includes(e.status.toUpperCase())
  );
  const plannedAudits = store.engagements.filter(
    (e) => e.status.toUpperCase() === "PLANNED"
  );

  const openFindings = store.findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
  );
  const highRiskFindings = openFindings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase())
  );

  const overdueFindings = openFindings.filter(
    (f) => Boolean(f.due_date) && f.due_date! < todayStr
  ).length;
  const overdueFollowUps = store.followUps.filter(
    (f) =>
      Boolean(f.dueDate) &&
      f.dueDate! < todayStr &&
      !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
  ).length;
  const overdueNbeFollowUps = store.nbeFollowUps.filter(
    (f) =>
      Boolean(f.due_date) &&
      f.due_date < todayStr &&
      f.status !== "VERIFIED"
  ).length;

  const ratingCounts = {
    SATISFACTORY: 0,
    NEEDS_IMPROVEMENT: 0,
    UNSATISFACTORY: 0,
    UNRATED: 0,
  };
  for (const e of store.engagements) {
    const r = e.overall_rating || "UNRATED";
    ratingCounts[r] = (ratingCounts[r] || 0) + 1;
  }
  const ratedCount =
    ratingCounts.SATISFACTORY +
    ratingCounts.NEEDS_IMPROVEMENT +
    ratingCounts.UNSATISFACTORY;
  const dominantRating =
    ratingCounts.UNSATISFACTORY > 0
      ? "UNSATISFACTORY"
      : ratingCounts.NEEDS_IMPROVEMENT >= ratingCounts.SATISFACTORY && ratedCount > 0
        ? "NEEDS_IMPROVEMENT"
        : ratedCount > 0
          ? "SATISFACTORY"
          : "UNRATED";

  const findingsByRating = {
    CRITICAL: openFindings.filter((f) => f.severity.toUpperCase() === "CRITICAL").length,
    HIGH: openFindings.filter((f) => f.severity.toUpperCase() === "HIGH").length,
    MEDIUM: openFindings.filter((f) => f.severity.toUpperCase() === "MEDIUM").length,
    LOW: openFindings.filter((f) => f.severity.toUpperCase() === "LOW").length,
  };

  const aging = {
    d0_30: 0,
    d31_60: 0,
    d61_90: 0,
    d90_plus: 0,
  };
  for (const f of openFindings) {
    const createdMs = Date.parse(f.created_at) || todayMs;
    const ageDays = Math.max(0, Math.floor((todayMs - createdMs) / (24 * 60 * 60 * 1000)));
    if (ageDays <= 30) aging.d0_30 += 1;
    else if (ageDays <= 60) aging.d31_60 += 1;
    else if (ageDays <= 90) aging.d61_90 += 1;
    else aging.d90_plus += 1;
  }

  const totalEntities = store.auditUniverse.length;
  const highRiskEntities = store.auditUniverse.filter((u) =>
    ["CRITICAL", "HIGH"].includes(u.risk_rating)
  ).length;
  const coveredOrActiveEntities = store.auditUniverse.filter((u) =>
    ["COVERED", "IN_PROGRESS"].includes(u.coverage_status)
  ).length;
  const universeCoveragePct = totalEntities
    ? Math.round((coveredOrActiveEntities / totalEntities) * 100)
    : 0;

  const recentActivity = [...store.engagements]
    .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""))
    .slice(0, 5);

  const upcomingAudits = store.engagements
    .filter((e) => e.status.toUpperCase() === "PLANNED")
    .slice(0, 5);

  const priorityQueue = [
    ...openFindings
      .filter((f) => ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase()) || f.escalated)
      .map((f) => ({
        id: `finding-${f.id}`,
        kind: "FINDING" as const,
        ref: f.finding_code,
        title: f.title,
        owner: f.owner || "Unassigned",
        priority: f.severity,
        dueDate: f.due_date || "—",
        status: f.status,
        overdue: Boolean(f.due_date) && f.due_date! < todayStr,
      })),
    ...store.followUps
      .filter((u) => !["CLOSED", "VERIFIED"].includes(u.status.toUpperCase()))
      .map((u) => ({
        id: `followup-${u.id}`,
        kind: "FOLLOW_UP" as const,
        ref: u.actionCode || `FUP-${u.id}`,
        title: u.actionTitle,
        owner: u.actionOwner,
        priority: u.dueDate && u.dueDate < todayStr ? "HIGH" : "MEDIUM",
        dueDate: u.dueDate || "—",
        status: u.status,
        overdue: u.dueDate ? u.dueDate < todayStr : false,
      })),
  ].slice(0, 6);

  return NextResponse.json({
    auditsCompleted: completedAudits.length,
    auditsPlanned: store.engagements.length,
    auditsInProgress: inProgressAudits.length,
    auditsPending: plannedAudits.length,
    openFindingsCount: openFindings.length,
    highRiskFindingsCount: highRiskFindings.length,
    actionsOverdueCount: overdueFindings + overdueFollowUps + overdueNbeFollowUps,
    overdueBreakdown: {
      findings: overdueFindings,
      actions: overdueFollowUps + overdueNbeFollowUps,
    },
    overallRating: {
      summary: dominantRating,
      counts: ratingCounts,
    },
    planProgress: {
      total: store.engagements.length,
      completed: completedAudits.length,
      inProgress: inProgressAudits.length,
      pending: plannedAudits.length,
      completionPct: store.engagements.length
        ? Math.round((completedAudits.length / store.engagements.length) * 100)
        : 0,
    },
    findingsByRating,
    findingsAging: aging,
    auditUniverse: {
      totalEntities,
      highRiskEntities,
      coveragePct: universeCoveragePct,
    },
    recentActivity,
    upcomingAudits,
    priorityQueue,
  });
}
