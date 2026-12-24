import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import { defaultRiskWeightForCriticality } from "@/lib/ifb-catalog-seed";

function normalizeRiskWeight(raw: unknown, criticality: string | null | undefined): number {
  const n = Number(raw);
  if (typeof raw === "number" && Number.isInteger(n) && n >= 1 && n <= 10) {
    return n;
  }
  if (typeof raw === "string" && raw.trim() !== "" && Number.isInteger(n) && n >= 1 && n <= 10) {
    return n;
  }
  return defaultRiskWeightForCriticality(criticality);
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const evidenceById = new Map(store.evidence.map((e) => [e.id, e]));
  const nowMs = Date.now();
  const rawFreshnessDays = Number(store.workspaceConfig?.evidence_freshness_days);
  const STALE_DAYS_THRESHOLD =
    Number.isFinite(rawFreshnessDays) && rawFreshnessDays >= 7
      ? Math.min(365, Math.round(rawFreshnessDays))
      : 90;
  const controlLinks = (store.controlLinks || []).map((l) => {
    if (l.target_type !== "EVIDENCE") return l;
    const ev = evidenceById.get(l.target_id);
    if (!ev || !ev.uploaded_at) return l;
    const ageDays = Math.max(0, Math.floor((nowMs - new Date(ev.uploaded_at).getTime()) / 86_400_000));
    return {
      ...l,
      evidence_age_days: ageDays,
      evidence_freshness: ageDays > STALE_DAYS_THRESHOLD ? "STALE" : "FRESH",
    };
  });

  const activeControls = store.controls
    .filter((c) => c.active)
    .map((c) => {
      const evLinks = controlLinks.filter((l) => l.control_id === c.id && l.target_type === "EVIDENCE");
      const freshCount = evLinks.filter((l) => (l as { evidence_freshness?: string }).evidence_freshness !== "STALE").length;
      const staleCount = evLinks.filter((l) => (l as { evidence_freshness?: string }).evidence_freshness === "STALE").length;
      return {
        ...c,
        risk_weight: normalizeRiskWeight(c.risk_weight, c.criticality),
        evidence_backed: freshCount > 0,
        fresh_evidence_count: freshCount,
        stale_evidence_count: staleCount,
      };
    });
  const mappings = store.frameworkMappings;

  const mappedControlIds = new Set(mappings.map((m) => m.control_id));
  const approvedControlIds = new Set(
    mappings.filter((m) => m.mapping_status === "APPROVED").map((m) => m.control_id)
  );
  const verifiedControlIds = new Set(
    mappings
      .filter((m) => m.mapping_status === "APPROVED" && m.independent_review_status === "VERIFIED")
      .map((m) => m.control_id)
  );

  const unmappedControls = activeControls.filter((c) => !mappedControlIds.has(c.id));
  const approvedCoveragePct = activeControls.length
    ? Math.round((approvedControlIds.size / activeControls.length) * 100)
    : 0;

  const totalRiskWeight = activeControls.reduce((sum, c) => sum + c.risk_weight, 0);
  const approvedRiskWeight = activeControls
    .filter((c) => approvedControlIds.has(c.id))
    .reduce((sum, c) => sum + c.risk_weight, 0);
  const avgRiskWeight = activeControls.length
    ? Math.round((totalRiskWeight / activeControls.length) * 10) / 10
    : 0;
  const weightedCoveragePct = totalRiskWeight
    ? Math.round((approvedRiskWeight / totalRiskWeight) * 100)
    : 0;

  const domainSummaries = store.controlDomains.map((d) => {
    const domainCtrls = activeControls.filter((c) => c.domain_code === d.code || c.domain === d.name);
    const approvedInDomain = domainCtrls.filter((c) => approvedControlIds.has(c.id)).length;
    const unmappedInDomain = domainCtrls.filter((c) => !mappedControlIds.has(c.id)).length;
    const shariahInDomain = domainCtrls.filter((c) => c.shariah_relevant).length;
    const domainTotalWeight = domainCtrls.reduce((sum, c) => sum + c.risk_weight, 0);
    const domainApprovedWeight = domainCtrls
      .filter((c) => approvedControlIds.has(c.id))
      .reduce((sum, c) => sum + c.risk_weight, 0);
    const domainAvgWeight = domainCtrls.length
      ? Math.round((domainTotalWeight / domainCtrls.length) * 10) / 10
      : 0;
    const domainWeightedCoveragePct = domainTotalWeight
      ? Math.round((domainApprovedWeight / domainTotalWeight) * 100)
      : 0;
    return {
      ...d,
      control_count: domainCtrls.length,
      approved_mapped_count: approvedInDomain,
      unmapped_count: unmappedInDomain,
      shariah_relevant_count: shariahInDomain,
      coverage_pct: domainCtrls.length ? Math.round((approvedInDomain / domainCtrls.length) * 100) : 0,
      total_risk_weight: domainTotalWeight,
      avg_risk_weight: domainAvgWeight,
      approved_risk_weight: domainApprovedWeight,
      weighted_coverage_pct: domainWeightedCoveragePct,
    };
  });

  const frameworkSummaries = store.grcFrameworks.map((f) => {
    const fwMappings = mappings.filter((m) => m.framework_id === f.id);
    return {
      ...f,
      mapping_count: fwMappings.length,
      approved_mapping_count: fwMappings.filter((m) => m.mapping_status === "APPROVED").length,
      pending_mapping_count: fwMappings.filter((m) => m.mapping_status === "PENDING_APPROVAL").length,
    };
  });

  const controlAuditLogs = (store.controlAuditLogs || []).slice(0, 200);
  const evidenceBackedControlsCount = activeControls.filter((c) => c.evidence_backed).length;
  const evidenceBackedPct = activeControls.length
    ? Math.round((evidenceBackedControlsCount / activeControls.length) * 100)
    : 0;
  const staleEvidenceLinksCount = controlLinks.filter(
    (l) => l.target_type === "EVIDENCE" && (l as { evidence_freshness?: string }).evidence_freshness === "STALE"
  ).length;
  const traceabilityTargets = {
    risks: store.risks.map((r) => ({
      id: r.id,
      code: r.risk_code,
      title: r.title,
      status: r.status,
    })),
    findings: store.findings.map((f) => ({
      id: f.id,
      code: f.finding_code,
      title: f.title,
      severity: f.severity,
      status: f.status,
    })),
    evidence: store.evidence.map((e) => ({
      id: e.id,
      code: `EV-${e.id}`,
      title: e.original_filename,
      entity_type: e.entity_type,
    })),
  };

  return NextResponse.json({
    domains: domainSummaries,
    controls: activeControls,
    frameworks: frameworkSummaries,
    mappings,
    unmappedControlIds: unmappedControls.map((c) => c.id),
    controlLinks,
    controlAuditLogs,
    traceabilityTargets,
    summary: {
      domainCount: store.controlDomains.length,
      baselineControlsCount: activeControls.length,
      frameworkCount: store.grcFrameworks.length,
      ifbControlsCount: activeControls.filter((c) => c.domain_code === "IFB").length,
      shariahRelevantCount: activeControls.filter((c) => c.shariah_relevant).length,
      totalMappingsCount: mappings.length,
      mappedControlsCount: mappedControlIds.size,
      approvedMappedControlsCount: approvedControlIds.size,
      independentlyVerifiedControlsCount: verifiedControlIds.size,
      approvedCoveragePct,
      unmappedControlsCount: unmappedControls.length,
      pendingApprovalCount: mappings.filter((m) => m.mapping_status === "PENDING_APPROVAL").length,
      independentReviewPendingCount: mappings.filter(
        (m) => m.mapping_status === "APPROVED" && m.independent_review_status !== "VERIFIED"
      ).length,
      conditionalFrameworkCount: store.grcFrameworks.filter((f) => f.conditional).length,
      ifbReferenceFrameworkCount: store.grcFrameworks.filter((f) => f.additional_reference).length,
      totalRiskWeight,
      avgRiskWeight,
      weightedCoveragePct,
      traceabilityLinksCount: controlLinks.length,
      auditLogCount: store.controlAuditLogs.length,
      evidenceBackedControlsCount,
      evidenceBackedPct,
      staleEvidenceLinksCount,
      evidenceFreshnessThresholdDays: STALE_DAYS_THRESHOLD,
    },
    governanceNotice:
      "A framework mapping is not automatically proof of compliance. Actual compliance requires control assessment and verified supporting evidence.",
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can create framework-to-control mappings."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;

  const body = await req.json();
  const controlId = Number(body?.controlId);
  const frameworkId = Number(body?.frameworkId);
  const clauseReference = String(body?.clauseReference || "").trim();
  const mappingRationale = String(body?.mappingRationale || "").trim();
  const submitForApproval = Boolean(body?.submitForApproval);

  if (!controlId || !frameworkId || !clauseReference || !mappingRationale) {
    return NextResponse.json(
      {
        error: "bad_request",
        message: "controlId, frameworkId, clauseReference, and mappingRationale are required",
      },
      { status: 400 }
    );
  }

  const store = getStore();
  const control = store.controls.find((c) => c.id === controlId && c.active);
  const framework = store.grcFrameworks.find((f) => f.id === frameworkId);

  if (!control || !framework) {
    return NextResponse.json(
      { error: "not_found", message: "Control or framework not found" },
      { status: 404 }
    );
  }

  const duplicate = store.frameworkMappings.find(
    (m) =>
      m.control_id === controlId &&
      m.framework_id === frameworkId &&
      m.clause_reference.toLowerCase() === clauseReference.toLowerCase()
  );
  if (duplicate) {
    return NextResponse.json(
      { error: "conflict", message: "A mapping for this control, framework, and clause already exists" },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    framework_id: framework.id,
    framework_code: framework.code,
    framework_name: framework.name,
    control_id: control.id,
    control_code: control.control_code,
    control_title: control.title,
    domain_code: control.domain_code || "GEN",
    clause_reference: clauseReference,
    mapping_rationale: mappingRationale,
    mapping_status: submitForApproval ? ("PENDING_APPROVAL" as const) : ("DRAFT" as const),
    maker_username: auth,
    checker_username: null,
    checker_notes: null,
    checked_at: null,
    independent_review_status: "NOT_STARTED" as const,
    independent_reviewer: null,
    independent_review_notes: null,
    independent_reviewed_at: null,
    created_at: now,
    updated_at: now,
  };

  store.frameworkMappings.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
