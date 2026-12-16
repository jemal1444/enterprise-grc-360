import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const activeControls = store.controls.filter((c) => c.active);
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

  const domainSummaries = store.controlDomains.map((d) => {
    const domainCtrls = activeControls.filter((c) => c.domain_code === d.code || c.domain === d.name);
    const approvedInDomain = domainCtrls.filter((c) => approvedControlIds.has(c.id)).length;
    const unmappedInDomain = domainCtrls.filter((c) => !mappedControlIds.has(c.id)).length;
    const shariahInDomain = domainCtrls.filter((c) => c.shariah_relevant).length;
    return {
      ...d,
      control_count: domainCtrls.length,
      approved_mapped_count: approvedInDomain,
      unmapped_count: unmappedInDomain,
      shariah_relevant_count: shariahInDomain,
      coverage_pct: domainCtrls.length ? Math.round((approvedInDomain / domainCtrls.length) * 100) : 0,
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

  return NextResponse.json({
    domains: domainSummaries,
    controls: activeControls,
    frameworks: frameworkSummaries,
    mappings,
    unmappedControlIds: unmappedControls.map((c) => c.id),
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
