package com.hijra.grc.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/grc-catalog")
public class GrcCatalogController {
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
        for (Map<String, Object> c : controls) {
            Long id = toLong(c.get("id"));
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

        List<Map<String, Object>> domainSummaries = new ArrayList<>(domains.size());
        for (Map<String, Object> d : domains) {
            String dCode = Objects.toString(d.get("code"), "");
            String dName = Objects.toString(d.get("name"), "");
            int controlCount = 0;
            int approvedInDomain = 0;
            int unmappedInDomain = 0;
            int shariahInDomain = 0;

            for (Map<String, Object> c : controls) {
                String cCode = Objects.toString(c.get("domain_code"), "");
                String cName = Objects.toString(c.get("domain"), "");
                if (dCode.equals(cCode) || dName.equals(cName)) {
                    controlCount++;
                    Long cid = toLong(c.get("id"));
                    if (cid != null && approvedControlIds.contains(cid)) {
                        approvedInDomain++;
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

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("domains", domainSummaries);
        response.put("controls", controls);
        response.put("frameworks", frameworkSummaries);
        response.put("mappings", mappings);
        response.put("unmappedControlIds", unmappedControlIds);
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
}
