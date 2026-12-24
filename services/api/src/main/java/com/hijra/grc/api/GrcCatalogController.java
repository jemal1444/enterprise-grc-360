package com.hijra.grc.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@RestController
@RequestMapping("/grc-catalog")
public class GrcCatalogController {
    private static final int EVIDENCE_STALE_DAYS_THRESHOLD = 90;
    private static final Set<String> VALID_APPLICABILITY_STATUSES = Set.of(
        "APPLICABLE",
        "ASSESSMENT_REQUIRED",
        "SELECTED_EDITIONS",
        "NOT_APPLICABLE"
    );

    private static final Set<String> VALID_INDEPENDENT_REVIEW_STATUSES = Set.of(
        "IN_REVIEW",
        "VERIFIED",
        "CHALLENGED"
    );

    private static final String GOVERNANCE_NOTICE =
        "A framework mapping is not automatically proof of compliance. Actual compliance requires control assessment and verified supporting evidence.";

    private final JdbcTemplate jdbc;

    public GrcCatalogController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public Map<String, Object> catalog() {
        List<Map<String, Object>> domains = jdbc.queryForList(
            """
            select id, code, sort_order, name, description,
                   coalesce(is_ifb_specific, false) as is_ifb_specific,
                   lead_role, created_at
            from grc_control_domain
            order by sort_order asc, id asc
            """
        );

        Map<String, String> domainCodeByName = new HashMap<>();
        for (Map<String, Object> d : domains) {
            String code = Objects.toString(d.get("code"), "");
            String name = Objects.toString(d.get("name"), "");
            if (StringUtils.hasText(code) && StringUtils.hasText(name)) {
                domainCodeByName.put(name.trim().toLowerCase(Locale.ROOT), code);
            }
        }

        List<Map<String, Object>> rawControls = jdbc.queryForList(
            """
            select id, control_code, domain_code, domain, title,
                   control_objective,
                   coalesce(control_type, 'Preventive') as control_type,
                   coalesce(review_frequency, 'Quarterly') as review_frequency,
                   evidence_expectations,
                   coalesce(criticality, 'MEDIUM') as criticality,
                   coalesce(risk_weight,
                       case upper(coalesce(criticality, 'MEDIUM'))
                           when 'CRITICAL' then 9
                           when 'HIGH' then 7
                           when 'LOW' then 3
                           else 5
                       end
                   ) as risk_weight,
                   coalesce(shariah_relevant, false) as shariah_relevant,
                   description, owner,
                   coalesce(active, true) as active
            from control
            where coalesce(active, true) = true
            order by id asc
            """
        );

        List<Map<String, Object>> controls = new ArrayList<>(rawControls.size());
        for (Map<String, Object> row : rawControls) {
            Map<String, Object> c = new LinkedHashMap<>(row);
            String domainCode = Objects.toString(c.get("domain_code"), "").trim();
            if (!StringUtils.hasText(domainCode)) {
                String domainName = Objects.toString(c.get("domain"), "").trim().toLowerCase(Locale.ROOT);
                domainCode = domainCodeByName.getOrDefault(domainName, "GEN");
            }
            c.put("domain_code", domainCode);
            int riskWeight = normalizeRiskWeight(c.get("risk_weight"), Objects.toString(c.get("criticality"), "MEDIUM"));
            c.put("risk_weight", riskWeight);
            controls.add(c);
        }

        List<Map<String, Object>> frameworks = jdbc.queryForList(
            """
            select id, code, name, purpose, category,
                   coalesce(conditional, false) as conditional,
                   coalesce(additional_reference, false) as additional_reference,
                   applicability_status, applicability_note, selected_edition,
                   coalesce(nullif(trim(jurisdiction_scope), ''), 'Enterprise-wide') as jurisdiction_scope,
                   created_at
            from grc_framework
            order by id asc
            """
        );

        List<Map<String, Object>> mappings = jdbc.queryForList(
            """
            select m.id,
                   m.framework_id,
                   f.code as framework_code,
                   f.name as framework_name,
                   m.control_id,
                   c.control_code,
                   c.title as control_title,
                   coalesce(nullif(trim(c.domain_code), ''), 'GEN') as domain_code,
                   m.clause_reference,
                   m.mapping_rationale,
                   m.mapping_status,
                   m.maker_username,
                   m.checker_username,
                   m.checker_notes,
                   m.checked_at,
                   m.independent_review_status,
                   m.independent_reviewer,
                   m.independent_review_notes,
                   m.independent_reviewed_at,
                   m.created_at,
                   m.updated_at
            from framework_control_mapping m
            join grc_framework f on f.id = m.framework_id
            join control c on c.id = m.control_id
            order by m.updated_at desc, m.id desc
            """
        );

        Set<Long> mappedControlIds = new HashSet<>();
        Set<Long> approvedControlIds = new HashSet<>();
        Set<Long> verifiedControlIds = new HashSet<>();
        long pendingApprovalCount = 0;
        long independentReviewPendingCount = 0;

        for (Map<String, Object> m : mappings) {
            Long controlId = toLong(m.get("control_id"));
            String status = Objects.toString(m.get("mapping_status"), "");
            String reviewStatus = Objects.toString(m.get("independent_review_status"), "");
            if (controlId != null) {
                mappedControlIds.add(controlId);
                if ("APPROVED".equals(status)) {
                    approvedControlIds.add(controlId);
                    if ("VERIFIED".equals(reviewStatus)) {
                        verifiedControlIds.add(controlId);
                    }
                }
            }
            if ("PENDING_APPROVAL".equals(status)) {
                pendingApprovalCount++;
            }
            if ("APPROVED".equals(status) && !"VERIFIED".equals(reviewStatus)) {
                independentReviewPendingCount++;
            }
        }

        List<Long> unmappedControlIds = new ArrayList<>();
        long ifbControlsCount = 0;
        long shariahRelevantCount = 0;
        int totalRiskWeight = 0;
        int approvedRiskWeight = 0;
        for (Map<String, Object> c : controls) {
            Long id = toLong(c.get("id"));
            int weight = normalizeRiskWeight(c.get("risk_weight"), Objects.toString(c.get("criticality"), "MEDIUM"));
            totalRiskWeight += weight;
            if (id != null && approvedControlIds.contains(id)) {
                approvedRiskWeight += weight;
            }
            if (id != null && !mappedControlIds.contains(id)) {
                unmappedControlIds.add(id);
            }
            if ("IFB".equals(c.get("domain_code"))) {
                ifbControlsCount++;
            }
            if (Boolean.TRUE.equals(c.get("shariah_relevant"))) {
                shariahRelevantCount++;
            }
        }

        int approvedCoveragePct = controls.isEmpty()
            ? 0
            : Math.round((approvedControlIds.size() * 100.0f) / controls.size());
        double avgRiskWeight = controls.isEmpty()
            ? 0.0
            : Math.round((totalRiskWeight * 10.0) / controls.size()) / 10.0;
        int weightedCoveragePct = totalRiskWeight == 0
            ? 0
            : Math.round((approvedRiskWeight * 100.0f) / totalRiskWeight);

        List<Map<String, Object>> domainSummaries = new ArrayList<>(domains.size());
        for (Map<String, Object> d : domains) {
            String dCode = Objects.toString(d.get("code"), "");
            String dName = Objects.toString(d.get("name"), "");
            int controlCount = 0;
            int approvedInDomain = 0;
            int unmappedInDomain = 0;
            int shariahInDomain = 0;
            int domainTotalWeight = 0;
            int domainApprovedWeight = 0;

            for (Map<String, Object> c : controls) {
                String cCode = Objects.toString(c.get("domain_code"), "");
                String cName = Objects.toString(c.get("domain"), "");
                if (dCode.equals(cCode) || dName.equals(cName)) {
                    controlCount++;
                    int weight = normalizeRiskWeight(c.get("risk_weight"), Objects.toString(c.get("criticality"), "MEDIUM"));
                    domainTotalWeight += weight;
                    Long cid = toLong(c.get("id"));
                    if (cid != null && approvedControlIds.contains(cid)) {
                        approvedInDomain++;
                        domainApprovedWeight += weight;
                    }
                    if (cid != null && !mappedControlIds.contains(cid)) {
                        unmappedInDomain++;
                    }
                    if (Boolean.TRUE.equals(c.get("shariah_relevant"))) {
                        shariahInDomain++;
                    }
                }
            }

            Map<String, Object> summaryRow = new LinkedHashMap<>(d);
            summaryRow.put("control_count", controlCount);
            summaryRow.put("approved_mapped_count", approvedInDomain);
            summaryRow.put("unmapped_count", unmappedInDomain);
            summaryRow.put("shariah_relevant_count", shariahInDomain);
            summaryRow.put("coverage_pct", controlCount == 0 ? 0 : Math.round((approvedInDomain * 100.0f) / controlCount));
            summaryRow.put("total_risk_weight", domainTotalWeight);
            summaryRow.put("avg_risk_weight", controlCount == 0 ? 0.0 : Math.round((domainTotalWeight * 10.0) / controlCount) / 10.0);
            summaryRow.put("approved_risk_weight", domainApprovedWeight);
            summaryRow.put("weighted_coverage_pct", domainTotalWeight == 0 ? 0 : Math.round((domainApprovedWeight * 100.0f) / domainTotalWeight));
            domainSummaries.add(summaryRow);
        }

        List<Map<String, Object>> frameworkSummaries = new ArrayList<>(frameworks.size());
        long conditionalFrameworkCount = 0;
        long ifbReferenceFrameworkCount = 0;
        for (Map<String, Object> f : frameworks) {
            Long fwId = toLong(f.get("id"));
            int mappingCount = 0;
            int approvedCount = 0;
            int pendingCount = 0;
            for (Map<String, Object> m : mappings) {
                Long mFwId = toLong(m.get("framework_id"));
                if (fwId != null && fwId.equals(mFwId)) {
                    mappingCount++;
                    String status = Objects.toString(m.get("mapping_status"), "");
                    if ("APPROVED".equals(status)) {
                        approvedCount++;
                    } else if ("PENDING_APPROVAL".equals(status)) {
                        pendingCount++;
                    }
                }
            }
            if (Boolean.TRUE.equals(f.get("conditional"))) {
                conditionalFrameworkCount++;
            }
            if (Boolean.TRUE.equals(f.get("additional_reference"))) {
                ifbReferenceFrameworkCount++;
            }

            Map<String, Object> fwSummary = new LinkedHashMap<>(f);
            fwSummary.put("mapping_count", mappingCount);
            fwSummary.put("approved_mapping_count", approvedCount);
            fwSummary.put("pending_mapping_count", pendingCount);
            frameworkSummaries.add(fwSummary);
        }

        List<Map<String, Object>> rawControlLinks = jdbc.queryForList(
            """
            select id, control_id, control_code, target_type, target_id,
                   target_ref, target_title, link_note, created_by, created_at
            from control_traceability_link
            order by created_at desc, id desc
            """
        );

        List<Map<String, Object>> evidenceTimestamps = jdbc.queryForList(
            "select id, uploaded_at from evidence"
        );
        Map<Long, Instant> evidenceUploadedAtById = new HashMap<>();
        for (Map<String, Object> ev : evidenceTimestamps) {
            Long evId = toLong(ev.get("id"));
            Instant uploadedAt = toInstant(ev.get("uploaded_at"));
            if (evId != null && uploadedAt != null) {
                evidenceUploadedAtById.put(evId, uploadedAt);
            }
        }

        int freshnessThresholdDays = EVIDENCE_STALE_DAYS_THRESHOLD;
        try {
            Integer configured = jdbc.queryForObject(
                "select evidence_freshness_days from workspace_config order by id asc limit 1",
                Integer.class
            );
            if (configured != null && configured >= 7) {
                freshnessThresholdDays = Math.min(365, configured);
            }
        } catch (Exception ignored) {
            // Fall back to default threshold when column is unavailable
        }

        long nowMillis = Instant.now().toEpochMilli();
        List<Map<String, Object>> controlLinks = new ArrayList<>(rawControlLinks.size());
        Map<Long, Integer> freshCountByControl = new HashMap<>();
        Map<Long, Integer> staleCountByControl = new HashMap<>();
        long staleEvidenceLinksCount = 0;

        for (Map<String, Object> rawLink : rawControlLinks) {
            Map<String, Object> link = new LinkedHashMap<>(rawLink);
            String targetType = Objects.toString(link.get("target_type"), "").toUpperCase(Locale.ROOT);
            if ("EVIDENCE".equals(targetType)) {
                Long ctrlId = toLong(link.get("control_id"));
                Long evId = toLong(link.get("target_id"));
                Instant uploadedAt = evId == null ? null : evidenceUploadedAtById.get(evId);
                boolean isStale = false;
                if (uploadedAt != null) {
                    long ageDays = Math.max(0L, (nowMillis - uploadedAt.toEpochMilli()) / 86_400_000L);
                    isStale = ageDays > freshnessThresholdDays;
                    link.put("evidence_age_days", ageDays);
                    link.put("evidence_freshness", isStale ? "STALE" : "FRESH");
                }
                if (isStale) {
                    staleEvidenceLinksCount++;
                    if (ctrlId != null) {
                        staleCountByControl.merge(ctrlId, 1, Integer::sum);
                    }
                } else if (ctrlId != null) {
                    freshCountByControl.merge(ctrlId, 1, Integer::sum);
                }
            }
            controlLinks.add(link);
        }

        long evidenceBackedControlsCount = 0;
        for (Map<String, Object> c : controls) {
            Long id = toLong(c.get("id"));
            int freshCount = id == null ? 0 : freshCountByControl.getOrDefault(id, 0);
            int staleCount = id == null ? 0 : staleCountByControl.getOrDefault(id, 0);
            boolean evidenceBacked = freshCount > 0;
            c.put("evidence_backed", evidenceBacked);
            c.put("fresh_evidence_count", freshCount);
            c.put("stale_evidence_count", staleCount);
            if (evidenceBacked) {
                evidenceBackedControlsCount++;
            }
        }
        int evidenceBackedPct = controls.isEmpty()
            ? 0
            : Math.round((evidenceBackedControlsCount * 100.0f) / controls.size());

        List<Map<String, Object>> controlAuditLogs = jdbc.queryForList(
            """
            select id, control_id, control_code, control_title, event_type,
                   field_label, old_value, new_value, changed_by, actor_role,
                   reason, created_at
            from control_audit_log
            order by created_at desc, id desc
            limit 200
            """
        );

        Map<String, Object> traceabilityTargets = new LinkedHashMap<>();
        traceabilityTargets.put(
            "risks",
            jdbc.queryForList("select id, risk_code as code, title, coalesce(status, 'OPEN') as status from risk order by risk_code asc")
        );
        traceabilityTargets.put(
            "findings",
            jdbc.queryForList("select id, finding_code as code, title, severity, coalesce(status, 'OPEN') as status from finding order by finding_code asc")
        );
        traceabilityTargets.put(
            "evidence",
            jdbc.queryForList("select id, ('EV-' || id) as code, filename as title, entity_type from evidence order by uploaded_at desc, id desc")
        );

        Integer totalAuditLogs = jdbc.queryForObject("select count(*) from control_audit_log", Integer.class);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("domainCount", domains.size());
        summary.put("baselineControlsCount", controls.size());
        summary.put("frameworkCount", frameworks.size());
        summary.put("ifbControlsCount", ifbControlsCount);
        summary.put("shariahRelevantCount", shariahRelevantCount);
        summary.put("totalMappingsCount", mappings.size());
        summary.put("mappedControlsCount", mappedControlIds.size());
        summary.put("approvedMappedControlsCount", approvedControlIds.size());
        summary.put("independentlyVerifiedControlsCount", verifiedControlIds.size());
        summary.put("approvedCoveragePct", approvedCoveragePct);
        summary.put("unmappedControlsCount", unmappedControlIds.size());
        summary.put("pendingApprovalCount", pendingApprovalCount);
        summary.put("independentReviewPendingCount", independentReviewPendingCount);
        summary.put("conditionalFrameworkCount", conditionalFrameworkCount);
        summary.put("ifbReferenceFrameworkCount", ifbReferenceFrameworkCount);
        summary.put("totalRiskWeight", totalRiskWeight);
        summary.put("avgRiskWeight", avgRiskWeight);
        summary.put("weightedCoveragePct", weightedCoveragePct);
        summary.put("traceabilityLinksCount", controlLinks.size());
        summary.put("auditLogCount", totalAuditLogs == null ? controlAuditLogs.size() : totalAuditLogs);
        summary.put("evidenceBackedControlsCount", evidenceBackedControlsCount);
        summary.put("evidenceBackedPct", evidenceBackedPct);
        summary.put("staleEvidenceLinksCount", staleEvidenceLinksCount);
        summary.put("evidenceFreshnessThresholdDays", freshnessThresholdDays);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("domains", domainSummaries);
        response.put("controls", controls);
        response.put("frameworks", frameworkSummaries);
        response.put("mappings", mappings);
        response.put("unmappedControlIds", unmappedControlIds);
        response.put("controlLinks", controlLinks);
        response.put("controlAuditLogs", controlAuditLogs);
        response.put("traceabilityTargets", traceabilityTargets);
        response.put("summary", summary);
        response.put("governanceNotice", GOVERNANCE_NOTICE);
        return response;
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createMapping(@RequestBody Map<String, Object> body, Authentication auth) {
        Long controlId = toLong(body.get("controlId"));
        Long frameworkId = toLong(body.get("frameworkId"));
        String clauseReference = trimToEmpty(body.get("clauseReference"));
        String mappingRationale = trimToEmpty(body.get("mappingRationale"));
        boolean submitForApproval = toBoolean(body.get("submitForApproval"));

        if (controlId == null || controlId <= 0 || frameworkId == null || frameworkId <= 0
            || !StringUtils.hasText(clauseReference) || !StringUtils.hasText(mappingRationale)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "controlId, frameworkId, clauseReference, and mappingRationale are required"
            );
        }

        Integer controlExists = jdbc.queryForObject(
            "select count(*) from control where id = ? and coalesce(active, true) = true",
            Integer.class,
            controlId
        );
        Integer frameworkExists = jdbc.queryForObject(
            "select count(*) from grc_framework where id = ?",
            Integer.class,
            frameworkId
        );
        if (controlExists == null || controlExists == 0 || frameworkExists == null || frameworkExists == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Control or framework not found");
        }

        Integer duplicateCount = jdbc.queryForObject(
            """
            select count(*)
            from framework_control_mapping
            where control_id = ?
              and framework_id = ?
              and lower(trim(clause_reference)) = lower(?)
            """,
            Integer.class,
            controlId,
            frameworkId,
            clauseReference
        );
        if (duplicateCount != null && duplicateCount > 0) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A mapping for this control, framework, and clause already exists"
            );
        }

        String makerUsername = (auth != null && StringUtils.hasText(auth.getName())) ? auth.getName() : "admin";
        String mappingStatus = submitForApproval ? "PENDING_APPROVAL" : "DRAFT";

        Long id = jdbc.queryForObject(
            """
            insert into framework_control_mapping (
                framework_id, control_id, clause_reference, mapping_rationale,
                mapping_status, maker_username, independent_review_status
            )
            values (?, ?, ?, ?, ?, ?, 'NOT_STARTED')
            returning id
            """,
            Long.class,
            frameworkId,
            controlId,
            clauseReference,
            mappingRationale,
            mappingStatus,
            makerUsername
        );

        if (id == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not create mapping");
        }
        return fetchMappingById(id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/mappings/{id}")
    @Transactional
    public Map<String, Object> updateMapping(
        @PathVariable long id,
        @RequestBody Map<String, Object> body,
        Authentication auth
    ) {
        List<Map<String, Object>> existingRows = jdbc.queryForList(
            "select id, framework_id, control_id, mapping_status, maker_username from framework_control_mapping where id = ?",
            id
        );
        if (existingRows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mapping not found");
        }
        Map<String, Object> existing = existingRows.get(0);
        String actor = (auth != null && StringUtils.hasText(auth.getName())) ? auth.getName() : "admin";
        String action = trimToEmpty(body.get("action")).toUpperCase(Locale.ROOT);

        if ("SUBMIT".equals(action)) {
            String newRationale = trimToNull(body.get("mappingRationale"));
            String newClause = trimToNull(body.get("clauseReference"));
            if (newClause != null) {
                Integer conflict = jdbc.queryForObject(
                    """
                    select count(*)
                    from framework_control_mapping
                    where framework_id = ?
                      and control_id = ?
                      and lower(trim(clause_reference)) = lower(?)
                      and id <> ?
                    """,
                    Integer.class,
                    toLong(existing.get("framework_id")),
                    toLong(existing.get("control_id")),
                    newClause,
                    id
                );
                if (conflict != null && conflict > 0) {
                    throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A mapping for this control, framework, and clause already exists"
                    );
                }
            }

            jdbc.update(
                """
                update framework_control_mapping
                set mapping_rationale = coalesce(?, mapping_rationale),
                    clause_reference = coalesce(?, clause_reference),
                    mapping_status = 'PENDING_APPROVAL',
                    maker_username = ?,
                    checker_username = null,
                    checker_notes = null,
                    checked_at = null,
                    updated_at = now()
                where id = ?
                """,
                newRationale,
                newClause,
                actor,
                id
            );
            return fetchMappingById(id);
        }

        if ("APPROVE".equals(action) || "REJECT".equals(action)) {
            String checkerIdentity = trimToNull(body.get("checkerName"));
            if (checkerIdentity == null) {
                checkerIdentity = actor;
            }
            String makerUsername = Objects.toString(existing.get("maker_username"), "");
            if (checkerIdentity.equalsIgnoreCase(makerUsername)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maker/Checker Segregation of Duties requires a checker distinct from maker (" + makerUsername + "). Specify an independent checker signer."
                );
            }

            boolean approved = "APPROVE".equals(action);
            String notes = trimToNull(body.get("notes"));
            if (notes == null) {
                notes = approved
                    ? "Checker approved mapping rationale and framework clause alignment."
                    : "Returned to maker for rationale refinement.";
            }

            if (approved) {
                jdbc.update(
                    """
                    update framework_control_mapping
                    set mapping_status = 'APPROVED',
                        checker_username = ?,
                        checker_notes = ?,
                        checked_at = now(),
                        updated_at = now()
                    where id = ?
                    """,
                    checkerIdentity,
                    notes,
                    id
                );
            } else {
                jdbc.update(
                    """
                    update framework_control_mapping
                    set mapping_status = 'REJECTED',
                        checker_username = ?,
                        checker_notes = ?,
                        checked_at = now(),
                        independent_review_status = 'NOT_STARTED',
                        independent_reviewer = null,
                        independent_review_notes = null,
                        independent_reviewed_at = null,
                        updated_at = now()
                    where id = ?
                    """,
                    checkerIdentity,
                    notes,
                    id
                );
            }
            return fetchMappingById(id);
        }

        if ("INDEPENDENT_REVIEW".equals(action)) {
            String currentStatus = Objects.toString(existing.get("mapping_status"), "");
            if (!"APPROVED".equals(currentStatus)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mapping must be Checker-Approved before completing independent mapping review."
                );
            }
            String reviewStatus = trimToNull(body.get("reviewStatus"));
            reviewStatus = reviewStatus == null ? "VERIFIED" : reviewStatus.toUpperCase(Locale.ROOT);
            if (!VALID_INDEPENDENT_REVIEW_STATUSES.contains(reviewStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid independent review status");
            }
            String reviewer = trimToNull(body.get("reviewerName"));
            if (reviewer == null) {
                reviewer = actor;
            }
            String notes = trimToNull(body.get("notes"));
            if (notes == null) {
                notes = "VERIFIED".equals(reviewStatus)
                    ? "Independent review verified alignment; compliance still requires evidence testing."
                    : "Independent challenge logged for follow-up.";
            }

            jdbc.update(
                """
                update framework_control_mapping
                set independent_review_status = ?,
                    independent_reviewer = ?,
                    independent_review_notes = ?,
                    independent_reviewed_at = now(),
                    updated_at = now()
                where id = ?
                """,
                reviewStatus,
                reviewer,
                notes,
                id
            );
            return fetchMappingById(id);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported mapping workflow action");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/frameworks/{id}")
    @Transactional
    public Map<String, Object> updateFramework(
        @PathVariable long id,
        @RequestBody Map<String, Object> body
    ) {
        Integer exists = jdbc.queryForObject("select count(*) from grc_framework where id = ?", Integer.class, id);
        if (exists == null || exists == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Framework not found");
        }

        String applicabilityStatus = trimToNull(body.get("applicabilityStatus"));
        if (applicabilityStatus != null) {
            applicabilityStatus = applicabilityStatus.toUpperCase(Locale.ROOT);
            if (!VALID_APPLICABILITY_STATUSES.contains(applicabilityStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid applicabilityStatus");
            }
        }
        String selectedEdition = trimToNull(body.get("selectedEdition"));
        String applicabilityNote = trimToNull(body.get("applicabilityNote"));

        jdbc.update(
            """
            update grc_framework
            set applicability_status = coalesce(?, applicability_status),
                selected_edition = coalesce(?, selected_edition),
                applicability_note = coalesce(?, applicability_note)
            where id = ?
            """,
            applicabilityStatus,
            selectedEdition,
            applicabilityNote,
            id
        );

        return jdbc.queryForMap(
            """
            select id, code, name, purpose, category,
                   coalesce(conditional, false) as conditional,
                   coalesce(additional_reference, false) as additional_reference,
                   applicability_status, applicability_note, selected_edition,
                   coalesce(nullif(trim(jurisdiction_scope), ''), 'Enterprise-wide') as jurisdiction_scope,
                   created_at
            from grc_framework
            where id = ?
            """,
            id
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/controls/bulk-weight")
    @Transactional
    public Map<String, Object> bulkUpdateControlRiskWeights(
        @RequestBody Map<String, Object> body,
        Authentication auth
    ) {
        Object rawIds = body.get("controlIds");
        if (!(rawIds instanceof List<?> list) || list.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one control to update.");
        }
        Set<Long> idSet = new LinkedHashSet<>();
        for (Object item : list) {
            Long parsed = toLong(item);
            if (parsed != null && parsed > 0 && idSet.size() < 200) {
                idSet.add(parsed);
            }
        }
        if (idSet.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one valid control id.");
        }

        Object rawWeight = body.containsKey("riskWeight") ? body.get("riskWeight") : body.get("risk_weight");
        Integer riskWeight = toExactInt(rawWeight);
        if (riskWeight == null || riskWeight < 1 || riskWeight > 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "riskWeight must be an integer between 1 and 10.");
        }

        String actor = auth != null && StringUtils.hasText(auth.getName()) ? auth.getName() : "admin";
        String reason = trimToNull(body.get("reason"));
        if (reason == null) {
            reason = "Bulk risk weight update";
        }

        List<Map<String, Object>> updated = new ArrayList<>();
        for (Long cid : idSet) {
            List<Map<String, Object>> found = jdbc.queryForList(
                "select id, control_code, title, coalesce(criticality, 'MEDIUM') as criticality, risk_weight from control where id = ? and coalesce(active, true) = true",
                cid
            );
            if (found.isEmpty()) continue;
            Map<String, Object> ctrl = found.get(0);
            int prevWeight = normalizeRiskWeight(ctrl.get("risk_weight"), Objects.toString(ctrl.get("criticality"), "MEDIUM"));
            if (prevWeight == riskWeight) continue;

            jdbc.update("update control set risk_weight = ? where id = ?", riskWeight, cid);
            insertControlAuditLog(
                cid,
                Objects.toString(ctrl.get("control_code"), ""),
                Objects.toString(ctrl.get("title"), ""),
                "BULK_WEIGHT_UPDATE",
                "Risk Weight",
                prevWeight + " / 10",
                riskWeight + " / 10",
                actor,
                "GRC_ADMIN",
                reason
            );
            updated.add(Map.of(
                "id", cid,
                "control_code", Objects.toString(ctrl.get("control_code"), ""),
                "risk_weight", riskWeight
            ));
        }

        return Map.of(
            "updatedCount", updated.size(),
            "riskWeight", riskWeight,
            "updated", updated
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/controls/{id}")
    @Transactional
    public Map<String, Object> updateControl(
        @PathVariable long id,
        @RequestBody Map<String, Object> body,
        Authentication auth
    ) {
        List<Map<String, Object>> found = jdbc.queryForList(
            """
            select id, control_code, domain_code, domain, title, control_objective,
                   coalesce(control_type, 'Preventive') as control_type,
                   coalesce(review_frequency, 'Quarterly') as review_frequency,
                   evidence_expectations,
                   coalesce(criticality, 'MEDIUM') as criticality,
                   risk_weight,
                   coalesce(shariah_relevant, false) as shariah_relevant,
                   description, owner, coalesce(active, true) as active
            from control
            where id = ? and coalesce(active, true) = true
            """,
            id
        );
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Control not found");
        }
        Map<String, Object> current = found.get(0);
        String actor = auth != null && StringUtils.hasText(auth.getName()) ? auth.getName() : "admin";
        String reason = trimToNull(body.get("reason"));
        String ctrlCode = Objects.toString(current.get("control_code"), "");

        int nextWeight = normalizeRiskWeight(current.get("risk_weight"), Objects.toString(current.get("criticality"), "MEDIUM"));
        String nextTitle = Objects.toString(current.get("title"), "");
        String nextOwner = Objects.toString(current.get("owner"), "Unassigned");
        String nextCrit = Objects.toString(current.get("criticality"), "MEDIUM");
        String nextType = Objects.toString(current.get("control_type"), "Preventive");
        String nextFreq = Objects.toString(current.get("review_frequency"), "Quarterly");
        String nextObj = Objects.toString(current.get("control_objective"), Objects.toString(current.get("description"), ""));
        String nextEv = Objects.toString(current.get("evidence_expectations"), "");
        boolean nextShariah = Boolean.TRUE.equals(current.get("shariah_relevant"));

        if (body.containsKey("riskWeight") || body.containsKey("risk_weight")) {
            Object rawWeight = body.containsKey("riskWeight") ? body.get("riskWeight") : body.get("risk_weight");
            Integer parsed = toExactInt(rawWeight);
            if (parsed == null || parsed < 1 || parsed > 10) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "riskWeight must be an integer between 1 and 10.");
            }
            if (parsed != nextWeight) {
                insertControlAuditLog(id, ctrlCode, nextTitle, "WEIGHT_UPDATE", "Risk Weight", nextWeight + " / 10", parsed + " / 10", actor, "GRC_ADMIN", reason);
                nextWeight = parsed;
            }
        }
        if (body.containsKey("title")) {
            String t = trimToNull(body.get("title"));
            if (t == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Control title cannot be empty.");
            }
            if (!t.equals(nextTitle)) {
                insertControlAuditLog(id, ctrlCode, t, "DETAILS_UPDATE", "Title", nextTitle, t, actor, "GRC_ADMIN", reason);
                nextTitle = t;
            }
        }
        if (body.containsKey("owner")) {
            String o = trimToNull(body.get("owner"));
            String resolvedOwner = o == null ? "Unassigned" : o;
            if (!resolvedOwner.equals(nextOwner)) {
                insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Owner", nextOwner, resolvedOwner, actor, "GRC_ADMIN", reason);
                nextOwner = resolvedOwner;
            }
        }
        if (body.containsKey("criticality")) {
            String c = trimToNull(body.get("criticality"));
            if (c != null) {
                c = c.toUpperCase(Locale.ROOT);
                if (!Set.of("CRITICAL", "HIGH", "MEDIUM", "LOW").contains(c)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid criticality level.");
                }
                if (!c.equals(nextCrit)) {
                    insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Criticality", nextCrit, c, actor, "GRC_ADMIN", reason);
                    nextCrit = c;
                }
            }
        }
        if (body.containsKey("controlType") || body.containsKey("control_type")) {
            String t = trimToNull(body.containsKey("controlType") ? body.get("controlType") : body.get("control_type"));
            if (t != null) {
                if (!Set.of("Preventive", "Detective", "Corrective", "Directive").contains(t)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid control type.");
                }
                if (!t.equals(nextType)) {
                    insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Control Type", nextType, t, actor, "GRC_ADMIN", reason);
                    nextType = t;
                }
            }
        }
        if (body.containsKey("reviewFrequency") || body.containsKey("review_frequency")) {
            String f = trimToNull(body.containsKey("reviewFrequency") ? body.get("reviewFrequency") : body.get("review_frequency"));
            if (f != null) {
                if (!Set.of("Continuous", "Per-Transaction", "Monthly", "Quarterly", "Semi-Annual", "Annual").contains(f)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid review frequency.");
                }
                if (!f.equals(nextFreq)) {
                    insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Review Frequency", nextFreq, f, actor, "GRC_ADMIN", reason);
                    nextFreq = f;
                }
            }
        }
        if (body.containsKey("controlObjective") || body.containsKey("control_objective")) {
            String obj = trimToNull(body.containsKey("controlObjective") ? body.get("controlObjective") : body.get("control_objective"));
            if (obj != null && !obj.equals(nextObj)) {
                insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Control Objective", truncate140(nextObj), truncate140(obj), actor, "GRC_ADMIN", reason);
                nextObj = obj;
            }
        }
        if (body.containsKey("evidenceExpectations") || body.containsKey("evidence_expectations")) {
            String ev = trimToNull(body.containsKey("evidenceExpectations") ? body.get("evidenceExpectations") : body.get("evidence_expectations"));
            if (ev != null && !ev.equals(nextEv)) {
                insertControlAuditLog(id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Evidence Expectations", truncate140(nextEv), truncate140(ev), actor, "GRC_ADMIN", reason);
                nextEv = ev;
            }
        }
        if (body.containsKey("shariahRelevant") || body.containsKey("shariah_relevant")) {
            Object rawShariah = body.containsKey("shariahRelevant") ? body.get("shariahRelevant") : body.get("shariah_relevant");
            boolean sh = toBoolean(rawShariah);
            if (sh != nextShariah) {
                insertControlAuditLog(
                    id, ctrlCode, nextTitle, "DETAILS_UPDATE", "Shariah Relevance",
                    nextShariah ? "Required" : "Standard", sh ? "Required" : "Standard",
                    actor, "GRC_ADMIN", reason
                );
                nextShariah = sh;
            }
        }

        jdbc.update(
            """
            update control
            set title = ?,
                owner = ?,
                criticality = ?,
                risk_weight = ?,
                control_type = ?,
                review_frequency = ?,
                control_objective = ?,
                description = ?,
                evidence_expectations = ?,
                shariah_relevant = ?
            where id = ?
            """,
            nextTitle, nextOwner, nextCrit, nextWeight, nextType, nextFreq, nextObj, nextObj, nextEv, nextShariah, id
        );

        return jdbc.queryForMap(
            """
            select id, control_code, domain_code, domain, title,
                   control_objective,
                   coalesce(control_type, 'Preventive') as control_type,
                   coalesce(review_frequency, 'Quarterly') as review_frequency,
                   evidence_expectations,
                   coalesce(criticality, 'MEDIUM') as criticality,
                   risk_weight,
                   coalesce(shariah_relevant, false) as shariah_relevant,
                   description, owner,
                   coalesce(active, true) as active
            from control
            where id = ?
            """,
            id
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/links")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createControlLink(
        @RequestBody Map<String, Object> body,
        Authentication auth
    ) {
        Long controlId = toLong(body.get("controlId"));
        String targetType = trimToEmpty(body.get("targetType")).toUpperCase(Locale.ROOT);
        Long targetId = toLong(body.get("targetId"));
        String linkNote = trimToNull(body.get("linkNote"));
        if (controlId == null || controlId <= 0 || targetId == null || targetId <= 0
            || !Set.of("RISK", "FINDING", "EVIDENCE").contains(targetType)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "controlId, targetType (RISK | FINDING | EVIDENCE), and targetId are required."
            );
        }

        List<Map<String, Object>> ctrls = jdbc.queryForList(
            "select id, control_code, title from control where id = ? and coalesce(active, true) = true",
            controlId
        );
        if (ctrls.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Control not found");
        }
        String controlCode = Objects.toString(ctrls.get(0).get("control_code"), "");
        String controlTitle = Objects.toString(ctrls.get(0).get("title"), "");

        String targetRef;
        String targetTitle;
        if ("RISK".equals(targetType)) {
            List<Map<String, Object>> rows = jdbc.queryForList("select risk_code, title from risk where id = ?", targetId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Risk not found");
            targetRef = Objects.toString(rows.get(0).get("risk_code"), "");
            targetTitle = Objects.toString(rows.get(0).get("title"), "");
        } else if ("FINDING".equals(targetType)) {
            List<Map<String, Object>> rows = jdbc.queryForList("select finding_code, title from finding where id = ?", targetId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Finding not found");
            targetRef = Objects.toString(rows.get(0).get("finding_code"), "");
            targetTitle = Objects.toString(rows.get(0).get("title"), "");
        } else {
            List<Map<String, Object>> rows = jdbc.queryForList("select filename from evidence where id = ?", targetId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Evidence not found");
            targetRef = "EV-" + targetId;
            targetTitle = Objects.toString(rows.get(0).get("filename"), "");
        }

        Integer dup = jdbc.queryForObject(
            "select count(*) from control_traceability_link where control_id = ? and target_type = ? and target_id = ?",
            Integer.class,
            controlId,
            targetType,
            targetId
        );
        if (dup != null && dup > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Traceability link already exists.");
        }

        String actor = auth != null && StringUtils.hasText(auth.getName()) ? auth.getName() : "admin";
        Long linkId = jdbc.queryForObject(
            """
            insert into control_traceability_link (
                control_id, control_code, target_type, target_id, target_ref, target_title, link_note, created_by
            ) values (?,?,?,?,?,?,?,?)
            returning id
            """,
            Long.class,
            controlId, controlCode, targetType, targetId, targetRef, targetTitle, linkNote, actor
        );

        insertControlAuditLog(
            controlId, controlCode, controlTitle, "LINK_ADDED",
            "Traceability (" + targetType + ")", null, targetRef + " — " + targetTitle,
            actor, "GRC_ADMIN", linkNote
        );

        Map<String, Object> link = jdbc.queryForMap(
            "select * from control_traceability_link where id = ?",
            linkId
        );
        return Map.of("link", link);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @DeleteMapping("/links/{id}")
    @Transactional
    public Map<String, Object> deleteControlLink(@PathVariable long id, Authentication auth) {
        List<Map<String, Object>> rows = jdbc.queryForList(
            "select * from control_traceability_link where id = ?",
            id
        );
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Traceability link not found");
        }
        Map<String, Object> removed = rows.get(0);
        jdbc.update("delete from control_traceability_link where id = ?", id);

        Long ctrlId = toLong(removed.get("control_id"));
        String ctrlCode = Objects.toString(removed.get("control_code"), "");
        String targetType = Objects.toString(removed.get("target_type"), "");
        String targetRef = Objects.toString(removed.get("target_ref"), "");
        String targetTitle = Objects.toString(removed.get("target_title"), "");
        String actor = auth != null && StringUtils.hasText(auth.getName()) ? auth.getName() : "admin";

        List<Map<String, Object>> ctrlRow = jdbc.queryForList("select title from control where id = ?", ctrlId);
        String ctrlTitle = ctrlRow.isEmpty() ? ctrlCode : Objects.toString(ctrlRow.get(0).get("title"), ctrlCode);

        if (ctrlId != null) {
            insertControlAuditLog(
                ctrlId, ctrlCode, ctrlTitle, "LINK_REMOVED",
                "Traceability (" + targetType + ")", targetRef + " — " + targetTitle, "Unlinked",
                actor, "GRC_ADMIN", null
            );
        }
        return Map.of("removed", removed);
    }

    private void insertControlAuditLog(
        long controlId,
        String controlCode,
        String controlTitle,
        String eventType,
        String fieldLabel,
        String oldValue,
        String newValue,
        String changedBy,
        String actorRole,
        String reason
    ) {
        jdbc.update(
            """
            insert into control_audit_log (
                control_id, control_code, control_title, event_type, field_label,
                old_value, new_value, changed_by, actor_role, reason
            ) values (?,?,?,?,?,?,?,?,?,?)
            """,
            controlId, controlCode, controlTitle, eventType, fieldLabel,
            oldValue, newValue, changedBy, actorRole, reason
        );
    }

    private static String truncate140(String value) {
        if (value == null) return "";
        return value.length() <= 140 ? value : value.substring(0, 140);
    }

    private Map<String, Object> fetchMappingById(long id) {
        return jdbc.queryForMap(
            """
            select m.id,
                   m.framework_id,
                   f.code as framework_code,
                   f.name as framework_name,
                   m.control_id,
                   c.control_code,
                   c.title as control_title,
                   coalesce(nullif(trim(c.domain_code), ''), 'GEN') as domain_code,
                   m.clause_reference,
                   m.mapping_rationale,
                   m.mapping_status,
                   m.maker_username,
                   m.checker_username,
                   m.checker_notes,
                   m.checked_at,
                   m.independent_review_status,
                   m.independent_reviewer,
                   m.independent_review_notes,
                   m.independent_reviewed_at,
                   m.created_at,
                   m.updated_at
            from framework_control_mapping m
            join grc_framework f on f.id = m.framework_id
            join control c on c.id = m.control_id
            where m.id = ?
            """,
            id
        );
    }

    private static int normalizeRiskWeight(Object raw, String criticality) {
        Integer parsed = toExactInt(raw);
        if (parsed != null && parsed >= 1 && parsed <= 10) {
            return parsed;
        }
        String c = criticality == null ? "MEDIUM" : criticality.trim().toUpperCase(Locale.ROOT);
        return switch (c) {
            case "CRITICAL" -> 9;
            case "HIGH" -> 7;
            case "LOW" -> 3;
            default -> 5;
        };
    }

    private static Integer toExactInt(Object val) {
        if (val == null) return null;
        if (val instanceof Number n) {
            double d = n.doubleValue();
            if (!Double.isFinite(d) || Math.rint(d) != d) return null;
            return (int) d;
        }
        try {
            String s = val.toString().trim();
            if (s.isEmpty()) return null;
            return Integer.valueOf(s);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static Long toLong(Object val) {
        if (val == null) return null;
        if (val instanceof Number n) return n.longValue();
        try {
            String s = val.toString().trim();
            return s.isEmpty() ? null : Long.valueOf(s);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static boolean toBoolean(Object val) {
        if (val instanceof Boolean b) return b;
        return val != null && "true".equalsIgnoreCase(val.toString().trim());
    }

    private static String trimToEmpty(Object val) {
        return val == null ? "" : val.toString().trim();
    }

    private static String trimToNull(Object val) {
        if (val == null) return null;
        String s = val.toString().trim();
        return s.isEmpty() ? null : s;
    }

    private static Instant toInstant(Object val) {
        if (val == null) return null;
        if (val instanceof Instant inst) return inst;
        if (val instanceof Timestamp ts) return ts.toInstant();
        if (val instanceof OffsetDateTime odt) return odt.toInstant();
        if (val instanceof Date d) return d.toInstant();
        String s = val.toString().trim();
        if (s.isEmpty()) return null;
        try {
            return Instant.parse(s);
        } catch (Exception ignored) {
            try {
                return OffsetDateTime.parse(s).toInstant();
            } catch (Exception ignored2) {
                try {
                    return LocalDate.parse(s.substring(0, Math.min(10, s.length())))
                        .atStartOfDay(ZoneOffset.UTC)
                        .toInstant();
                } catch (Exception ignored3) {
                    return null;
                }
            }
        }
    }
}
