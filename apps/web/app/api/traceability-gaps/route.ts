import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export type CoverageTier = "COVERED" | "PARTIAL" | "GAP";

function tierForPct(pct: number): CoverageTier {
  if (pct >= 80) return "COVERED";
  if (pct >= 40) return "PARTIAL";
  return "GAP";
}

function daysUntil(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return null;
  return Math.ceil((ts - Date.now()) / 86_400_000);
}

function isClosedStatus(status: string | null | undefined): boolean {
  const s = String(status || "").toUpperCase();
  return s === "CLOSED" || s === "VERIFIED" || s === "DONE" || s === "COMPLETED" || s === "ACCEPTED";
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const meLower = String(auth || "").trim().toLowerCase();
  const userObj = store.users.find((u) => u.username.toLowerCase() === meLower);
  const myNames = [meLower, String(userObj?.displayName || "").trim().toLowerCase()].filter(Boolean);
  const matchesMe = (owner: string | null | undefined): boolean => {
    const o = String(owner || "").trim().toLowerCase();
    if (!o) return false;
    return myNames.some((n) => o === n || o.includes(n) || n.includes(o));
  };

  const nowMs = Date.now();
  const freshDaysRaw = Number(store.workspaceConfig?.evidence_freshness_days);
  const STALE_DAYS =
    Number.isFinite(freshDaysRaw) && freshDaysRaw >= 7 ? Math.min(365, Math.round(freshDaysRaw)) : 90;

  const activeControls = store.controls.filter((c) => c.active);
  const controlByCode = new Map(activeControls.map((c) => [c.control_code.toUpperCase(), c]));
  const evidenceById = new Map(store.evidence.map((e) => [e.id, e]));

  const freshEvidenceControlIds = new Set<number>();
  const riskLinksByControlId = new Map<number, number>();
  const findingLinksByControlId = new Map<number, number>();

  for (const link of store.controlLinks || []) {
    if (link.target_type === "EVIDENCE") {
      const ev = evidenceById.get(link.target_id);
      if (ev?.uploaded_at) {
        const ageDays = Math.max(0, Math.floor((nowMs - new Date(ev.uploaded_at).getTime()) / 86_400_000));
        if (ageDays <= STALE_DAYS) freshEvidenceControlIds.add(link.control_id);
      } else {
        freshEvidenceControlIds.add(link.control_id);
      }
    } else if (link.target_type === "RISK") {
      riskLinksByControlId.set(link.control_id, (riskLinksByControlId.get(link.control_id) || 0) + 1);
    } else if (link.target_type === "FINDING") {
      findingLinksByControlId.set(link.control_id, (findingLinksByControlId.get(link.control_id) || 0) + 1);
    }
  }

  const mappings = store.frameworkMappings || [];
  const mappedControlIds = new Set(mappings.map((m) => m.control_id));
  const approvedControlIds = new Set(
    mappings.filter((m) => m.mapping_status === "APPROVED").map((m) => m.control_id)
  );
  const verifiedControlIds = new Set(
    mappings
      .filter((m) => m.mapping_status === "APPROVED" && m.independent_review_status === "VERIFIED")
      .map((m) => m.control_id)
  );

  // Build framework × coverage rows
  const frameworkMatrix = store.grcFrameworks.map((fw) => {
    const fwCodeUpper = fw.code.toUpperCase();
    const fwMappings = mappings.filter((m) => m.framework_id === fw.id);
    const uniqueCtrlIds = new Set(fwMappings.map((m) => m.control_id));
    const approvedCtrlIds = new Set(
      fwMappings.filter((m) => m.mapping_status === "APPROVED").map((m) => m.control_id)
    );
    const verifiedCtrlIds = new Set(
      fwMappings
        .filter((m) => m.mapping_status === "APPROVED" && m.independent_review_status === "VERIFIED")
        .map((m) => m.control_id)
    );
    const evidenceCtrlCount = [...uniqueCtrlIds].filter((cid) => freshEvidenceControlIds.has(cid)).length;
    const riskCount = [...uniqueCtrlIds].reduce((acc, cid) => acc + (riskLinksByControlId.get(cid) || 0), 0);
    const linkedFindingCount = [...uniqueCtrlIds].reduce(
      (acc, cid) => acc + (findingLinksByControlId.get(cid) || 0),
      0
    );

    const fwObligations = store.obligations.filter(
      (o) =>
        (o.framework_code || "").toUpperCase().includes(fwCodeUpper) ||
        (o.source || "").toUpperCase().includes(fwCodeUpper)
    );
    const mappedObligations = fwObligations.filter(
      (o) => o.linked_control_code && controlByCode.has(o.linked_control_code.toUpperCase())
    );
    const unmappedObligationsCount = fwObligations.length - mappedObligations.length;

    const domainCoverage = store.controlDomains.map((d) => {
      const domCtrls = activeControls.filter((c) => c.domain_code === d.code || c.domain === d.name);
      const mappedInDom = domCtrls.filter((c) => uniqueCtrlIds.has(c.id)).length;
      const approvedInDom = domCtrls.filter((c) => approvedCtrlIds.has(c.id)).length;
      const pct = domCtrls.length > 0 ? Math.round((approvedInDom / domCtrls.length) * 100) : 0;
      return {
        domainCode: d.code,
        domainName: d.name,
        totalControls: domCtrls.length,
        mappedControls: mappedInDom,
        approvedControls: approvedInDom,
        coveragePct: pct,
        tier: tierForPct(pct),
      };
    });

    const denominator = Math.max(uniqueCtrlIds.size, 1);
    const mappingScore = uniqueCtrlIds.size > 0 ? (approvedCtrlIds.size / denominator) * 100 : 0;
    const evidenceScore = uniqueCtrlIds.size > 0 ? (evidenceCtrlCount / denominator) * 100 : 0;
    const obScore = fwObligations.length > 0 ? (mappedObligations.length / fwObligations.length) * 100 : mappingScore;
    const coveragePct = Math.round(
      fwMappings.length > 0 ? mappingScore * 0.5 + evidenceScore * 0.25 + obScore * 0.25 : 0
    );

    const openFindings = store.findings.filter((f) => {
      if (isClosedStatus(f.status)) return false;
      const refs = [
        ...(f.nbe_requirements || []),
        ...(f.iso_27001_refs || []),
        ...(f.iso_42001_clauses || []),
        String(f.criteria || ""),
      ]
        .join(" ")
        .toUpperCase();
      if (fwCodeUpper.includes("NBE") && refs.includes("NBE")) return true;
      if (fwCodeUpper.includes("27001") && refs.includes("27001")) return true;
      if (fwCodeUpper.includes("42001") && refs.includes("42001")) return true;
      return false;
    }).length;

    return {
      frameworkId: fw.id,
      frameworkCode: fw.code,
      frameworkName: fw.name,
      category: fw.category || "Regulatory",
      conditional: Boolean(fw.conditional),
      totalMappings: fwMappings.length,
      mappedControlsCount: uniqueCtrlIds.size,
      approvedControlsCount: approvedCtrlIds.size,
      verifiedControlsCount: verifiedCtrlIds.size,
      evidenceBackedCount: evidenceCtrlCount,
      linkedRisksCount: riskCount,
      openFindingsCount: openFindings + linkedFindingCount,
      obligationsCount: fwObligations.length,
      unmappedObligationsCount,
      coveragePct,
      tier: tierForPct(coveragePct),
      domainCoverage,
    };
  });

  // Per-domain summary rows
  const domainSummary = store.controlDomains.map((d) => {
    const domCtrls = activeControls.filter((c) => c.domain_code === d.code || c.domain === d.name);
    const mappedCount = domCtrls.filter((c) => mappedControlIds.has(c.id)).length;
    const approvedCount = domCtrls.filter((c) => approvedControlIds.has(c.id)).length;
    const verifiedCount = domCtrls.filter((c) => verifiedControlIds.has(c.id)).length;
    const evidenceCount = domCtrls.filter((c) => freshEvidenceControlIds.has(c.id)).length;
    const coveragePct = domCtrls.length > 0 ? Math.round((approvedCount / domCtrls.length) * 100) : 0;
    return {
      domainCode: d.code,
      domainName: d.name,
      totalControls: domCtrls.length,
      mappedControls: mappedCount,
      approvedControls: approvedCount,
      verifiedControls: verifiedCount,
      evidenceBackedControls: evidenceCount,
      unmappedControls: domCtrls.length - mappedCount,
      coveragePct,
      tier: tierForPct(coveragePct),
    };
  });

  // Unmapped / Gap obligations (both Obligations register and NBE requirements)
  const unmappedObligations = [
    ...store.obligations
      .filter((o) => {
        const code = String(o.linked_control_code || "").trim().toUpperCase();
        const status = String(o.compliance_status || "").toUpperCase();
        return !code || !controlByCode.has(code) || status === "NON_COMPLIANT" || status === "GAP";
      })
      .map((o) => ({
        id: `OB-${o.id}`,
        numericId: o.id,
        sourceType: "OBLIGATION" as const,
        code: o.reference_code || `OBL-${o.id}`,
        title: o.title,
        framework: o.framework_code || o.source || "General Regulatory",
        owner: o.owner || "Unassigned",
        dueDate: o.due_date || null,
        daysLeft: daysUntil(o.due_date),
        status: o.compliance_status || o.status || "UNASSESSED",
        linkedControl: o.linked_control_code || null,
        gapReason: !o.linked_control_code
          ? "No control mapped"
          : !controlByCode.has(o.linked_control_code.toUpperCase())
          ? `Control ${o.linked_control_code} not found in catalog`
          : `Status: ${o.compliance_status}`,
        targetView: "Compliance",
      })),
    ...store.nbeRequirements
      .filter((r) => {
        const missingCtrl = !r.mapped_control || !r.mapped_control.trim();
        return (
          missingCtrl ||
          r.compliance_status === "NON_COMPLIANT" ||
          r.compliance_status === "UNASSESSED" ||
          r.gap_classification === "MAJOR" ||
          r.gap_classification === "CRITICAL"
        );
      })
      .map((r) => ({
        id: `NBE-${r.id}`,
        numericId: r.id,
        sourceType: "NBE_REQUIREMENT" as const,
        code: r.clause_ref,
        title: `${r.directive_name} — ${r.category}`,
        framework: "NBE Directive",
        owner: "Compliance Officer",
        dueDate: null,
        daysLeft: null,
        status: r.compliance_status,
        linkedControl: r.mapped_control || null,
        gapReason: !r.mapped_control
          ? "No control mapped"
          : r.gap_classification !== "NONE"
          ? `${r.gap_classification} gap (${r.compliance_status})`
          : r.compliance_status,
        targetView: "NBE Audit Checklist",
      })),
  ];

  // Unmapped / unverified controls
  const controlGaps = activeControls
    .filter((c) => !approvedControlIds.has(c.id) || !freshEvidenceControlIds.has(c.id))
    .map((c) => {
      const hasAnyMapping = mappedControlIds.has(c.id);
      const hasApprovedMapping = approvedControlIds.has(c.id);
      const hasFreshEvidence = freshEvidenceControlIds.has(c.id);
      return {
        id: c.id,
        controlCode: c.control_code,
        title: c.title,
        domainCode: c.domain_code || "GEN",
        domain: c.domain || "General",
        criticality: c.criticality || "MEDIUM",
        owner: c.owner || "Unassigned",
        hasAnyMapping,
        hasApprovedMapping,
        hasFreshEvidence,
        gapLabel: !hasAnyMapping
          ? "Unmapped"
          : !hasApprovedMapping
          ? "Pending Approval"
          : "Missing Fresh Evidence",
      };
    });

  // Printable NBE & Internal Audit Finding Summary Cards
  const findingCards = [
    ...store.findings.map((f) => ({
      id: `IA-${f.id}`,
      numericId: f.id,
      source: "INTERNAL_AUDIT" as const,
      code: f.finding_code,
      title: f.title,
      severity: String(f.severity || "MEDIUM").toUpperCase(),
      status: String(f.status || "OPEN").toUpperCase(),
      owner: f.owner || "Unassigned",
      dueDate: f.due_date || null,
      daysLeft: daysUntil(f.due_date),
      escalated: Boolean(f.escalated),
      criteria:
        f.criteria ||
        [...(f.nbe_requirements || []), ...(f.iso_27001_refs || [])].slice(0, 3).join(", ") ||
        "Internal Audit Standards",
      rootCause: f.root_cause || "Root cause analysis pending documentation.",
      recommendation: f.recommendation || f.action_plan || "Remediation action plan pending owner update.",
      managementResponse: f.management_response || "",
      linkedControls: f.linked_control_refs || [],
    })),
    ...store.nbeFollowUps.map((n) => ({
      id: `NBE-FU-${n.id}`,
      numericId: n.id,
      source: "NBE_AUDIT" as const,
      code: n.observation_ref,
      title: n.title,
      severity: n.escalated ? "CRITICAL" : n.status === "REOPENED" ? "HIGH" : "MEDIUM",
      status: n.status,
      owner: n.action_owner || "Unassigned",
      dueDate: n.due_date || null,
      daysLeft: daysUntil(n.due_date),
      escalated: Boolean(n.escalated),
      criteria: n.requirement_ref || "NBE Supervisory Directive",
      rootCause: n.reopen_reason || "Tracked under NBE inspection follow-up register.",
      recommendation: n.milestones || "Complete corrective milestones and upload verification evidence.",
      managementResponse: n.management_response || "",
      linkedControls: [],
    })),
  ];

  // Unified My Work Queue
  const myWorkQueue = [
    ...store.workItems
      .filter((w) => !isClosedStatus(w.status))
      .map((w) => ({
        id: `WI-${w.id}`,
        numericId: w.id,
        kind: "WORK_ITEM" as const,
        code: `WI-${w.id}`,
        title: w.title,
        module: w.module,
        owner: w.owner || "Unassigned",
        assignedToMe: matchesMe(w.owner),
        status: w.status,
        priority: w.priority || "Medium",
        dueDate: w.dueDate || null,
        daysLeft: daysUntil(w.dueDate),
        targetView: w.module,
      })),
    ...store.findings
      .filter((f) => !isClosedStatus(f.status))
      .map((f) => ({
        id: `F-${f.id}`,
        numericId: f.id,
        kind: "FINDING" as const,
        code: f.finding_code,
        title: f.title,
        module: "Internal Audit",
        owner: f.owner || "Unassigned",
        assignedToMe: matchesMe(f.owner),
        status: f.status,
        priority: f.severity || "MEDIUM",
        dueDate: f.due_date || null,
        daysLeft: daysUntil(f.due_date),
        targetView: "Findings Register",
      })),
    ...(store.itGrc.evidenceRequests || [])
      .filter((e) => e.status !== "ACCEPTED")
      .map((e) => ({
        id: `EVR-${e.id}`,
        numericId: e.id,
        kind: "EVIDENCE_REQUEST" as const,
        code: e.reqCode,
        title: `${e.controlCode}: ${e.title}`,
        module: e.framework,
        owner: e.owner || "Unassigned",
        assignedToMe: matchesMe(e.owner),
        status: e.status,
        priority: e.status === "OVERDUE" ? "HIGH" : "MEDIUM",
        dueDate: e.dueDate || null,
        daysLeft: daysUntil(e.dueDate),
        targetView: "IT Control Testing",
      })),
    ...(store.itGrc.policyAttestations || [])
      .filter((p) => p.status !== "COMPLETED")
      .map((p) => ({
        id: `ATT-${p.id}`,
        numericId: p.id,
        kind: "ATTESTATION" as const,
        code: p.attCode,
        title: `${p.policyTitle} (${p.attestedCount}/${p.targetHeadcount} attested)`,
        module: p.department,
        owner: p.owner || "Unassigned",
        assignedToMe: matchesMe(p.owner),
        status: p.status,
        priority: "MEDIUM",
        dueDate: p.dueDate || null,
        daysLeft: daysUntil(p.dueDate),
        targetView: "IT Policies & Standards",
      })),
    ...store.nbeFollowUps
      .filter((n) => n.status !== "VERIFIED")
      .map((n) => ({
        id: `NBEFU-${n.id}`,
        numericId: n.id,
        kind: "NBE_FOLLOWUP" as const,
        code: n.observation_ref,
        title: n.title,
        module: "NBE Audit",
        owner: n.action_owner || "Unassigned",
        assignedToMe: matchesMe(n.action_owner),
        status: n.status,
        priority: n.escalated ? "CRITICAL" : "HIGH",
        dueDate: n.due_date || null,
        daysLeft: daysUntil(n.due_date),
        targetView: "NBE Follow-up Tracker",
      })),
  ].sort((a, b) => {
    if (a.assignedToMe !== b.assignedToMe) return a.assignedToMe ? -1 : 1;
    const da = a.daysLeft ?? 9999;
    const db = b.daysLeft ?? 9999;
    return da - db;
  });

  const evidenceBackedControlsCount = activeControls.filter((c) => freshEvidenceControlIds.has(c.id)).length;
  const approvedControlsCount = approvedControlIds.size;
  const overallCoveragePct = activeControls.length
    ? Math.round((approvedControlsCount / activeControls.length) * 100)
    : 0;

  return NextResponse.json({
    summary: {
      frameworksCount: store.grcFrameworks.length,
      domainsCount: store.controlDomains.length,
      totalControls: activeControls.length,
      mappedControls: mappedControlIds.size,
      approvedControls: approvedControlsCount,
      evidenceBackedControls: evidenceBackedControlsCount,
      overallCoveragePct,
      overallTier: tierForPct(overallCoveragePct),
      unmappedObligationsCount: unmappedObligations.length,
      controlGapsCount: controlGaps.length,
      openFindingsCount: findingCards.filter((f) => !isClosedStatus(f.status)).length,
      internalFindingsCount: findingCards.filter((f) => f.source === "INTERNAL_AUDIT").length,
      nbeFindingsCount: findingCards.filter((f) => f.source === "NBE_AUDIT").length,
      myWorkAssignedCount: myWorkQueue.filter((w) => w.assignedToMe).length,
      myWorkTotalCount: myWorkQueue.length,
    },
    currentUser: {
      username: auth,
      displayName: userObj?.displayName || auth,
    },
    frameworks: frameworkMatrix,
    domains: domainSummary,
    unmappedObligations,
    controlGaps,
    findingCards,
    myWorkQueue,
    policyAttestations: store.itGrc.policyAttestations || [],
    policiesCount: store.policies.length,
  });
}
