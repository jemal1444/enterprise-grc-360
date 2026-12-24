package com.hijra.grc.api;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@RestController
public class InternalAuditExtendedController {

    private static final Set<String> VALID_WP_TYPES = Set.of("WALKTHROUGH", "SAMPLING", "CONTROL_TEST", "SUBSTANTIVE");
    private static final Set<String> VALID_CHECKLIST_RESULTS = Set.of("PASS", "FAIL", "N/A", "PENDING");
    private static final Set<String> VALID_NBE_FOLLOWUP_STATUSES = Set.of(
        "OPEN", "IN_PROGRESS", "SUBMITTED_FOR_VERIFICATION", "VERIFIED", "REOPENED"
    );
    private static final Set<String> ALLOWED_TABLES = Set.of(
        "audit_engagement", "finding", "checklist_item", "checklist_template",
        "audit_working_paper", "audit_universe_entity", "nbe_exam_request",
        "nbe_submission_pack", "nbe_requirement", "nbe_follow_up"
    );

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public InternalAuditExtendedController(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    // -------------------------------------------------------------------------
    // Audit Engagements PATCH
    // -------------------------------------------------------------------------

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/audit/engagements/{id}")
    public Map<String, Object> updateEngagement(@PathVariable long id, @RequestBody Map<String, Object> body) {
        requireExists("audit_engagement", id, "Audit engagement not found");
        String status = stringOrNull(body.get("status"));
        if (status != null) status = status.toUpperCase(Locale.ROOT);
        String overallRating = stringOrNull(body.get("overallRating"));
        if (overallRating != null) overallRating = overallRating.toUpperCase(Locale.ROOT);

        jdbc.update(
            """
            update audit_engagement
            set status = coalesce(?, status),
                overall_rating = coalesce(?, overall_rating),
                scope = coalesce(?, scope),
                objectives = coalesce(?, objectives),
                audit_program = coalesce(?, audit_program),
                lead_auditor = coalesce(?, lead_auditor),
                start_date = coalesce(?, start_date),
                end_date = coalesce(?, end_date),
                updated_at = now()
            where id = ?
            """,
            status,
            overallRating,
            body.get("scope") instanceof String s ? s : null,
            body.get("objectives") instanceof String s ? s : null,
            body.get("auditProgram") instanceof String s ? s : null,
            body.get("leadAuditor") instanceof String s ? s : null,
            parseDate(body.get("startDate")),
            parseDate(body.get("endDate")),
            id
        );
        return jdbc.queryForMap("select * from audit_engagement where id = ?", id);
    }

    // -------------------------------------------------------------------------
    // Audit Findings PATCH
    // -------------------------------------------------------------------------

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/findings/{id}")
    public Map<String, Object> updateFinding(@PathVariable long id,
                                             @RequestBody Map<String, Object> body,
                                             Authentication auth) {
        requireExists("finding", id, "Audit finding not found");
        String actor = auth != null ? auth.getName() : "auditor";

        String severity = stringOrNull(body.get("severity"));
        if (severity != null) severity = severity.toUpperCase(Locale.ROOT);

        String status = stringOrNull(body.get("status"));
        String verificationStatus = null;
        String verifiedBy = null;
        Boolean escalated = body.get("escalated") instanceof Boolean b ? b : null;

        if (status != null) {
            status = status.toUpperCase(Locale.ROOT);
            if ("SUBMITTED_FOR_VERIFICATION".equals(status)) {
                verificationStatus = "SUBMITTED";
            } else if ("VERIFIED".equals(status) || "CLOSED".equals(status)) {
                verificationStatus = "VERIFIED";
                verifiedBy = actor;
                escalated = false;
            } else if ("REOPENED".equals(status)) {
                verificationStatus = "REOPENED";
            }
        }

        jdbc.update(
            """
            update finding
            set severity = coalesce(?, severity),
                root_cause = coalesce(?, root_cause),
                recommendation = coalesce(?, recommendation),
                owner = coalesce(?, owner),
                due_date = coalesce(?, due_date),
                management_response = coalesce(?, management_response),
                action_plan = coalesce(?, action_plan),
                criteria = coalesce(?, criteria),
                reopen_reason = coalesce(?, reopen_reason),
                escalated = coalesce(?, escalated),
                status = coalesce(?, status),
                verification_status = coalesce(?, verification_status),
                verified_by = case when ? = 'REOPENED' then null else coalesce(?, verified_by) end,
                iso_42001_clauses = coalesce(?, iso_42001_clauses),
                nbe_requirements = coalesce(?, nbe_requirements),
                iso_27001_refs = coalesce(?, iso_27001_refs),
                linked_control_refs = coalesce(?, linked_control_refs),
                updated_at = now()
            where id = ?
            """,
            severity,
            body.get("rootCause") instanceof String s ? s : null,
            body.get("recommendation") instanceof String s ? s : null,
            body.get("owner") instanceof String s ? s : null,
            parseDate(body.get("dueDate")),
            body.get("managementResponse") instanceof String s ? s : null,
            body.get("actionPlan") instanceof String s ? s : null,
            body.get("criteria") instanceof String s ? s.trim() : null,
            body.get("reopenReason") instanceof String s ? s : null,
            escalated,
            status,
            verificationStatus,
            status,
            verifiedBy,
            toJsonOrNull(body.get("iso42001Clauses")),
            toJsonOrNull(body.get("nbeRequirements")),
            toJsonOrNull(body.get("iso27001Refs")),
            toJsonOrNull(body.get("linkedControlRefs")),
            id
        );

        return normalizeFinding(jdbc.queryForMap("select * from finding where id = ?", id));
    }

    // -------------------------------------------------------------------------
    // Checklists PATCH Item & POST Complete
    // -------------------------------------------------------------------------

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/checklists/items/{id}")
    public Map<String, Object> updateChecklistItem(@PathVariable long id,
                                                   @RequestBody Map<String, Object> body,
                                                   Authentication auth) {
        requireExists("checklist_item", id, "Checklist item not found");
        String actor = auth != null ? auth.getName() : "auditor";

        String result = stringOrNull(body.get("result"));
        if (result != null) {
            result = result.toUpperCase(Locale.ROOT);
            if (!VALID_CHECKLIST_RESULTS.contains(result)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid checklist result value");
            }
            if ("PENDING".equals(result)) {
                jdbc.update(
                    "update checklist_item set result = 'PENDING', tested_by = null, tested_at = null where id = ?",
                    id
                );
            } else {
                jdbc.update(
                    "update checklist_item set result = ?, tested_by = ?, tested_at = now() where id = ?",
                    result, actor, id
                );
            }
        }
        if (body.get("auditorComment") instanceof String comment) {
            jdbc.update("update checklist_item set auditor_comment = ? where id = ?", comment, id);
        }
        return jdbc.queryForMap("select * from checklist_item where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/checklists/templates/{id}/complete")
    @Transactional
    public Map<String, Object> completeChecklistTemplate(@PathVariable long id,
                                                         @RequestBody(required = false) Map<String, Object> body,
                                                         Authentication auth) {
        requireExists("checklist_template", id, "Checklist template not found");
        String actor = auth != null ? auth.getName() : "auditor";
        String reviewer = body != null && body.get("reviewedBy") instanceof String s && StringUtils.hasText(s)
            ? s.trim()
            : actor;

        jdbc.update(
            "update checklist_template set status = 'COMPLETED', completed_at = now(), reviewed_by = ? where id = ?",
            reviewer, id
        );
        jdbc.update(
            """
            update checklist_item
            set result = 'PASS',
                tested_by = ?,
                tested_at = now(),
                auditor_comment = coalesce(nullif(auditor_comment, ''), 'Reviewed and verified during checklist sign-off.')
            where template_id = ? and upper(coalesce(result, 'PENDING')) = 'PENDING'
            """,
            reviewer, id
        );
        return jdbc.queryForMap("select * from checklist_template where id = ?", id);
    }

    // -------------------------------------------------------------------------
    // Working Papers
    // -------------------------------------------------------------------------

    @GetMapping("/audit/working-papers")
    public List<Map<String, Object>> listWorkingPapers(@RequestParam(required = false) Long engagementId) {
        if (engagementId != null) {
            return jdbc.queryForList(
                "select * from audit_working_paper where engagement_id = ? order by updated_at desc, id desc",
                engagementId
            );
        }
        return jdbc.queryForList("select * from audit_working_paper order by updated_at desc, id desc");
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/audit/working-papers")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createWorkingPaper(@RequestBody Map<String, Object> body, Authentication auth) {
        String title = stringOrNull(body.get("title"));
        String summary = stringOrNull(body.get("testingSummary"));
        if (!StringUtils.hasText(title) || !StringUtils.hasText(summary)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title and testing summary are required");
        }
        String actor = auth != null ? auth.getName() : "auditor";
        Long engagementId = longOrNull(body.get("engagementId"));
        if (engagementId == null) {
            List<Long> engIds = jdbc.queryForList("select id from audit_engagement order by id asc limit 1", Long.class);
            engagementId = engIds.isEmpty() ? null : engIds.get(0);
        }
        String wpCode = stringOrNull(body.get("wpCode"));
        if (!StringUtils.hasText(wpCode)) {
            wpCode = "WP-2026-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        }
        String procType = Objects.toString(body.get("procedureType"), "CONTROL_TEST").trim().toUpperCase(Locale.ROOT);
        if (!VALID_WP_TYPES.contains(procType)) {
            procType = "CONTROL_TEST";
        }

        Long id = jdbc.queryForObject(
            """
            insert into audit_working_paper (
                engagement_id, wp_code, title, procedure_type, sample_size,
                testing_summary, reviewer_notes, status, prepared_by, updated_at
            ) values (?,?,?,?,?,?,?,'DRAFT',?,now())
            returning id
            """,
            Long.class,
            engagementId,
            wpCode,
            title,
            procType,
            stringOrNull(body.get("sampleSize")),
            summary,
            stringOrNull(body.get("reviewerNotes")),
            actor
        );
        return jdbc.queryForMap("select * from audit_working_paper where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/audit/working-papers/{id}")
    public Map<String, Object> updateWorkingPaper(@PathVariable long id,
                                                  @RequestBody Map<String, Object> body,
                                                  Authentication auth) {
        requireExists("audit_working_paper", id, "Working paper not found");
        String actor = auth != null ? auth.getName() : "auditor";
        String status = stringOrNull(body.get("status"));
        if (status != null) status = status.toUpperCase(Locale.ROOT);
        String reviewer = "APPROVED".equals(status) ? actor : null;

        jdbc.update(
            """
            update audit_working_paper
            set reviewer_notes = coalesce(?, reviewer_notes),
                testing_summary = coalesce(?, testing_summary),
                status = coalesce(?, status),
                reviewed_by = coalesce(?, reviewed_by),
                updated_at = now()
            where id = ?
            """,
            body.get("reviewerNotes") instanceof String s ? s : null,
            body.get("testingSummary") instanceof String s ? s : null,
            status,
            reviewer,
            id
        );
        return jdbc.queryForMap("select * from audit_working_paper where id = ?", id);
    }

    // -------------------------------------------------------------------------
    // Audit Universe
    // -------------------------------------------------------------------------

    @GetMapping("/audit/universe")
    public List<Map<String, Object>> listAuditUniverse() {
        return jdbc.queryForList("select * from audit_universe_entity order by id asc");
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/audit/universe")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createUniverseEntity(@RequestBody Map<String, Object> body, Authentication auth) {
        String name = stringOrNull(body.get("name"));
        String businessUnit = stringOrNull(body.get("businessUnit"));
        if (!StringUtils.hasText(name) || !StringUtils.hasText(businessUnit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Entity name and business unit are required");
        }
        String actor = auth != null ? auth.getName() : "auditor";
        String entityCode = stringOrNull(body.get("entityCode"));
        if (!StringUtils.hasText(entityCode)) {
            entityCode = "UNI-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase(Locale.ROOT);
        }
        String riskRating = Objects.toString(body.get("riskRating"), "MEDIUM").trim().toUpperCase(Locale.ROOT);
        if (!Set.of("CRITICAL", "HIGH", "MEDIUM", "LOW").contains(riskRating)) riskRating = "MEDIUM";

        int inherentScore = 12;
        if (body.get("inherentScore") instanceof Number n) {
            inherentScore = n.intValue();
        }
        String coverage = Objects.toString(body.get("coverageStatus"), "UNAUDITED").trim().toUpperCase(Locale.ROOT);
        if (!Set.of("COVERED", "IN_PROGRESS", "DUE", "UNAUDITED").contains(coverage)) coverage = "UNAUDITED";

        Long id = jdbc.queryForObject(
            """
            insert into audit_universe_entity (
                entity_code, name, business_unit, risk_rating, inherent_score,
                last_audit_date, audit_frequency, coverage_status, owner
            ) values (?,?,?,?,?,?,?,?,?)
            returning id
            """,
            Long.class,
            entityCode,
            name,
            businessUnit,
            riskRating,
            inherentScore,
            parseDate(body.get("lastAuditDate")),
            Objects.toString(body.get("auditFrequency"), "Annual"),
            coverage,
            StringUtils.hasText(stringOrNull(body.get("owner"))) ? stringOrNull(body.get("owner")) : actor
        );
        return jdbc.queryForMap("select * from audit_universe_entity where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/audit/universe/{id}")
    public Map<String, Object> updateUniverseEntity(@PathVariable long id, @RequestBody Map<String, Object> body) {
        requireExists("audit_universe_entity", id, "Audit universe entity not found");
        String riskRating = stringOrNull(body.get("riskRating"));
        if (riskRating != null) riskRating = riskRating.toUpperCase(Locale.ROOT);
        String coverageStatus = stringOrNull(body.get("coverageStatus"));
        if (coverageStatus != null) coverageStatus = coverageStatus.toUpperCase(Locale.ROOT);

        jdbc.update(
            """
            update audit_universe_entity
            set risk_rating = coalesce(?, risk_rating),
                coverage_status = coalesce(?, coverage_status),
                last_audit_date = coalesce(?, last_audit_date),
                owner = coalesce(?, owner),
                updated_at = now()
            where id = ?
            """,
            riskRating,
            coverageStatus,
            parseDate(body.get("lastAuditDate")),
            body.get("owner") instanceof String s ? s : null,
            id
        );
        return jdbc.queryForMap("select * from audit_universe_entity where id = ?", id);
    }

    // -------------------------------------------------------------------------
    // AI Governance & Acceptable-Use Policy State
    // -------------------------------------------------------------------------

    @GetMapping("/audit/ai-governance")
    public Map<String, Object> getAiGovernance() {
        List<Map<String, Object>> rows = jdbc.queryForList(
            "select payload::text as payload, updated_at, updated_by from ai_governance_state where id = 1"
        );
        if (rows.isEmpty()) {
            return defaultAiGovernanceState();
        }
        try {
            Map<String, Object> state = mapper.readValue(
                Objects.toString(rows.get(0).get("payload"), "{}"),
                new TypeReference<LinkedHashMap<String, Object>>() {}
            );
            state.putIfAbsent("rules", List.of());
            state.putIfAbsent("platforms", List.of());
            state.putIfAbsent("attestations", List.of());
            state.putIfAbsent("oversightBodies", List.of());
            state.putIfAbsent("ethicalPrinciples", List.of());
            state.putIfAbsent("raciMatrix", List.of());
            state.putIfAbsent("approvalGates", List.of());
            Object updatedAt = rows.get(0).get("updated_at");
            state.put("updatedAt", updatedAt instanceof Timestamp ts ? ts.toInstant().toString() : Instant.now().toString());
            state.put("updatedBy", Objects.toString(rows.get(0).get("updated_by"), "IS Audit"));
            return state;
        } catch (Exception e) {
            return defaultAiGovernanceState();
        }
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/audit/ai-governance")
    @Transactional
    public Map<String, Object> updateAiGovernance(@RequestBody Map<String, Object> body, Authentication auth) {
        Map<String, Object> current = new LinkedHashMap<>(getAiGovernance());
        for (String key : List.of("rules", "platforms", "attestations", "oversightBodies", "ethicalPrinciples", "raciMatrix", "approvalGates")) {
            if (body.get(key) instanceof List<?> list) {
                current.put(key, list);
            }
        }
        String actor = auth != null ? auth.getName() : "auditor";
        String nowIso = Instant.now().toString();
        current.put("updatedAt", nowIso);
        current.put("updatedBy", actor);
        try {
            String json = mapper.writeValueAsString(current);
            jdbc.update(
                """
                insert into ai_governance_state (id, payload, updated_at, updated_by)
                values (1, ?::jsonb, now(), ?)
                on conflict (id) do update
                set payload = excluded.payload, updated_at = now(), updated_by = excluded.updated_by
                """,
                json, actor
            );
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid AI governance payload");
        }
        return current;
    }

    // -------------------------------------------------------------------------
    // Audit Summary Report
    // -------------------------------------------------------------------------

    @GetMapping("/audit/reports/summary")
    public Map<String, Object> auditSummaryReport(Authentication auth) {
        String actor = auth != null ? auth.getName() : "Internal Audit";
        List<Map<String, Object>> engagements = jdbc.queryForList("select id, audit_code, title from audit_engagement");
        Map<Long, Map<String, Object>> engById = new HashMap<>();
        for (Map<String, Object> e : engagements) {
            engById.put(((Number) e.get("id")).longValue(), e);
        }

        List<Map<String, Object>> templates = jdbc.queryForList(
            "select * from checklist_template where upper(coalesce(status, 'ACTIVE')) = 'COMPLETED' order by completed_at desc nulls last, created_at desc"
        );
        List<Map<String, Object>> allItems = jdbc.queryForList(
            "select * from checklist_item order by sort_order asc, id asc"
        );
        Map<Long, List<Map<String, Object>>> itemsByTemplate = new HashMap<>();
        for (Map<String, Object> item : allItems) {
            if (item.get("template_id") instanceof Number n) {
                itemsByTemplate.computeIfAbsent(n.longValue(), k -> new ArrayList<>()).add(item);
            }
        }

        int totalTested = 0, totalPassed = 0, totalFailed = 0;
        List<Map<String, Object>> completedChecklists = new ArrayList<>();
        for (Map<String, Object> t : templates) {
            long tid = ((Number) t.get("id")).longValue();
            List<Map<String, Object>> items = itemsByTemplate.getOrDefault(tid, List.of());
            int passCount = 0, failCount = 0, naCount = 0, testedCount = 0;
            List<Map<String, Object>> mappedItems = new ArrayList<>();
            for (Map<String, Object> item : items) {
                String res = Objects.toString(item.get("result"), "PENDING").toUpperCase(Locale.ROOT);
                if (!"PENDING".equals(res)) testedCount++;
                if ("PASS".equals(res)) passCount++;
                else if ("FAIL".equals(res)) failCount++;
                else if ("N/A".equals(res)) naCount++;

                Map<String, Object> mi = new LinkedHashMap<>();
                mi.put("id", item.get("id"));
                mi.put("itemRef", Objects.toString(item.get("item_ref"), "CHK-" + item.get("id")));
                mi.put("question", Objects.toString(item.get("question"), ""));
                mi.put("expectedEvidence", Objects.toString(item.get("expected_evidence"), ""));
                mi.put("result", res);
                mi.put("auditorComment", Objects.toString(item.get("auditor_comment"), ""));
                mi.put("testedBy", Objects.toString(item.get("tested_by"), Objects.toString(t.get("reviewed_by"), Objects.toString(t.get("created_by"), "IS Audit Team"))));
                mi.put("testedAt", isoString(item.get("tested_at"), isoString(t.get("completed_at"), isoString(t.get("created_at"), Instant.now().toString()))));
                mappedItems.add(mi);
            }
            totalTested += testedCount;
            totalPassed += passCount;
            totalFailed += failCount;

            Map<String, Object> eng = t.get("engagement_id") instanceof Number n ? engById.get(n.longValue()) : null;
            Map<String, Object> mc = new LinkedHashMap<>();
            mc.put("id", tid);
            mc.put("name", Objects.toString(t.get("name"), "Audit Checklist"));
            mc.put("sourceFilename", Objects.toString(t.get("source_filename"), ""));
            mc.put("engagementCode", eng != null ? Objects.toString(eng.get("audit_code"), "GENERAL") : "GENERAL");
            mc.put("engagementTitle", eng != null ? Objects.toString(eng.get("title"), "General Assurance") : "General Assurance");
            mc.put("reviewedBy", Objects.toString(t.get("reviewed_by"), Objects.toString(t.get("created_by"), "Internal Audit")));
            mc.put("completedAt", isoString(t.get("completed_at"), isoString(t.get("created_at"), Instant.now().toString())));
            mc.put("itemCount", items.size());
            mc.put("testedCount", testedCount);
            mc.put("passCount", passCount);
            mc.put("failCount", failCount);
            mc.put("naCount", naCount);
            mc.put("passRate", testedCount > 0 ? Math.round((passCount * 100.0f) / testedCount) : 0);
            mc.put("items", mappedItems);
            completedChecklists.add(mc);
        }

        List<Map<String, Object>> rawFindings = jdbc.queryForList("select * from finding order by created_at desc, id desc");
        List<Map<String, Object>> findings = new ArrayList<>();
        int openFindings = 0, highOrCriticalFindings = 0;
        for (Map<String, Object> f : rawFindings) {
            String st = Objects.toString(f.get("status"), "OPEN").toUpperCase(Locale.ROOT);
            String sev = Objects.toString(f.get("severity"), "MEDIUM").toUpperCase(Locale.ROOT);
            if (!"CLOSED".equals(st) && !"VERIFIED".equals(st)) openFindings++;
            if ("CRITICAL".equals(sev) || "HIGH".equals(sev)) highOrCriticalFindings++;
            Map<String, Object> eng = f.get("engagement_id") instanceof Number n ? engById.get(n.longValue()) : null;

            Map<String, Object> mf = new LinkedHashMap<>();
            mf.put("id", f.get("id"));
            mf.put("findingCode", Objects.toString(f.get("finding_code"), "FND-" + f.get("id")));
            mf.put("title", Objects.toString(f.get("title"), ""));
            mf.put("description", Objects.toString(f.get("description"), ""));
            mf.put("severity", sev);
            mf.put("rootCause", Objects.toString(f.get("root_cause"), ""));
            mf.put("recommendation", Objects.toString(f.get("recommendation"), ""));
            mf.put("criteria", Objects.toString(f.get("criteria"), ""));
            mf.put("threat", Objects.toString(f.get("threat"), ""));
            mf.put("vulnerability", Objects.toString(f.get("vulnerability"), ""));
            mf.put("impact", Objects.toString(f.get("impact"), ""));
            mf.put("engagementCode", eng != null ? Objects.toString(eng.get("audit_code"), "GENERAL") : "GENERAL");
            mf.put("status", st);
            mf.put("owner", Objects.toString(f.get("owner"), "Unassigned"));
            mf.put("createdAt", isoString(f.get("created_at"), Instant.now().toString()));
            findings.add(mf);
        }

        List<Map<String, Object>> rawFollowUps = jdbc.queryForList("select * from audit_follow_up order by due_date nulls last, created_at desc");
        List<Map<String, Object>> followUps = new ArrayList<>();
        for (Map<String, Object> u : rawFollowUps) {
            Map<String, Object> fu = new LinkedHashMap<>();
            fu.put("id", u.get("id"));
            fu.put("actionCode", u.get("action_code"));
            fu.put("actionTitle", Objects.toString(u.get("action_title"), ""));
            fu.put("actionOwner", Objects.toString(u.get("action_owner"), ""));
            fu.put("dueDate", u.get("due_date") != null ? u.get("due_date").toString() : null);
            fu.put("status", Objects.toString(u.get("status"), "OPEN"));
            fu.put("verificationStatus", Objects.toString(u.get("verification_status"), "PENDING"));
            fu.put("managementResponse", u.get("management_response"));
            followUps.add(fu);
        }

        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("completedChecklists", completedChecklists.size());
        metrics.put("itemsTested", totalTested);
        metrics.put("itemsPassed", totalPassed);
        metrics.put("itemsFailed", totalFailed);
        metrics.put("passRate", totalTested > 0 ? Math.round((totalPassed * 100.0f) / totalTested) : 0);
        metrics.put("totalFindings", findings.size());
        metrics.put("openFindings", openFindings);
        metrics.put("highOrCriticalFindings", highOrCriticalFindings);

        return Map.of(
            "generatedAt", Instant.now().toString(),
            "generatedBy", actor,
            "organization", "Hijra Bank · GRC Workspace",
            "metrics", metrics,
            "completedChecklists", completedChecklists,
            "findings", findings,
            "followUps", followUps
        );
    }

    // -------------------------------------------------------------------------
    // NBE Regulatory Audit Endpoints
    // -------------------------------------------------------------------------

    @GetMapping("/nbe/requirements")
    public Map<String, Object> getNbeWorkspace() {
        List<Map<String, Object>> requirements = jdbc.queryForList("select * from nbe_requirement order by updated_at desc, id desc");
        List<Map<String, Object>> examRequests = jdbc.queryForList("select * from nbe_exam_request order by updated_at desc, id desc");
        List<Map<String, Object>> submissions = jdbc.queryForList("select * from nbe_submission_pack order by updated_at desc, id desc");
        List<Map<String, Object>> batches = jdbc.queryForList(
            "select original_filename, imported_at from checklist_import_batch where status = 'NBE_IMPORTED' order by imported_at desc limit 1"
        );
        boolean imported = !requirements.isEmpty() || !batches.isEmpty();
        String filename = !batches.isEmpty() ? Objects.toString(batches.get(0).get("original_filename"), null) : (!requirements.isEmpty() ? "NBE Register" : null);
        String importedAt = !batches.isEmpty() ? isoString(batches.get(0).get("imported_at"), null) : null;

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("imported", imported);
        out.put("filename", filename);
        out.put("importedAt", importedAt);
        out.put("requirements", requirements);
        out.put("examRequests", examRequests);
        out.put("submissions", submissions);
        return out;
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/nbe/requirements")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createNbeRecord(@RequestBody Map<String, Object> body, Authentication auth) {
        String actor = auth != null ? auth.getName() : "auditor";
        String kind = Objects.toString(body.get("kind"), "requirement");

        if ("examRequest".equals(kind)) {
            String subject = stringOrNull(body.get("subject"));
            if (!StringUtils.hasText(subject)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request subject is required");
            }
            String reqCode = stringOrNull(body.get("requestCode"));
            if (!StringUtils.hasText(reqCode)) {
                reqCode = "NBE-EX-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);
            }
            Long id = jdbc.queryForObject(
                """
                insert into nbe_exam_request (request_code, subject, examiner_ref, requested_date, due_date, owner, status, response_summary, updated_at)
                values (?,?,?,?,?,?,?,?,now()) returning id
                """,
                Long.class,
                reqCode,
                subject,
                Objects.toString(body.get("examinerRef"), "NBE Supervision"),
                Objects.toString(body.get("requestedDate"), LocalDate.now().toString()),
                Objects.toString(body.get("dueDate"), ""),
                StringUtils.hasText(stringOrNull(body.get("owner"))) ? stringOrNull(body.get("owner")) : actor,
                Objects.toString(body.get("status"), "OPEN").toUpperCase(Locale.ROOT),
                Objects.toString(body.get("responseSummary"), "")
            );
            return jdbc.queryForMap("select * from nbe_exam_request where id = ?", id);
        }

        if ("submission".equals(kind)) {
            String title = stringOrNull(body.get("title"));
            if (!StringUtils.hasText(title)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Submission title is required");
            }
            String packCode = stringOrNull(body.get("packCode"));
            if (!StringUtils.hasText(packCode)) {
                packCode = "NBE-SUB-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);
            }
            String status = Objects.toString(body.get("status"), "DRAFT").toUpperCase(Locale.ROOT);
            Timestamp submittedAt = ("SUBMITTED".equals(status) || "ATTESTED".equals(status)) ? Timestamp.from(Instant.now()) : null;
            Long id = jdbc.queryForObject(
                """
                insert into nbe_submission_pack (pack_code, title, period, pack_type, status, submitted_by, submitted_at, notes, updated_at)
                values (?,?,?,?,?,?,?,?,now()) returning id
                """,
                Long.class,
                packCode,
                title,
                Objects.toString(body.get("period"), "Q4 2026"),
                Objects.toString(body.get("packType"), "SUBMISSION_PACK").toUpperCase(Locale.ROOT),
                status,
                actor,
                submittedAt,
                Objects.toString(body.get("notes"), "")
            );
            return jdbc.queryForMap("select * from nbe_submission_pack where id = ?", id);
        }

        String clauseRef = stringOrNull(body.get("clauseRef"));
        String requirementText = stringOrNull(body.get("requirementText"));
        if (!StringUtils.hasText(clauseRef) || !StringUtils.hasText(requirementText)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Clause reference and requirement text are required");
        }
        Long id = jdbc.queryForObject(
            """
            insert into nbe_requirement (
                clause_ref, directive_name, category, requirement_text, mapped_policy, mapped_control,
                applicability, compliance_status, gap_classification, management_response,
                evidence_version, exam_request_ref, attestation_status, updated_at
            ) values (?,?,?,?,?,?,'UNASSESSED','UNASSESSED','NONE','','v1.0',?,'PENDING',now())
            returning id
            """,
            Long.class,
            clauseRef,
            Objects.toString(body.get("directiveName"), "NBE Approved Checklist"),
            Objects.toString(body.get("category"), "Regulatory Compliance"),
            requirementText,
            Objects.toString(body.get("mappedPolicy"), ""),
            Objects.toString(body.get("mappedControl"), ""),
            Objects.toString(body.get("examRequestRef"), "")
        );
        return jdbc.queryForMap("select * from nbe_requirement where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/nbe/requirements/{id}")
    public Map<String, Object> updateNbeRecord(@PathVariable long id,
                                               @RequestBody Map<String, Object> body,
                                               Authentication auth) {
        String actor = auth != null ? auth.getName() : "auditor";
        String kind = Objects.toString(body.get("kind"), "requirement");

        if ("examRequest".equals(kind)) {
            requireExists("nbe_exam_request", id, "Exam request not found");
            String st = stringOrNull(body.get("status"));
            jdbc.update(
                "update nbe_exam_request set status = coalesce(?, status), response_summary = coalesce(?, response_summary), updated_at = now() where id = ?",
                st != null ? st.toUpperCase(Locale.ROOT) : null,
                body.get("responseSummary") instanceof String s ? s : null,
                id
            );
            return jdbc.queryForMap("select * from nbe_exam_request where id = ?", id);
        }

        if ("submission".equals(kind)) {
            requireExists("nbe_submission_pack", id, "Submission pack not found");
            String st = stringOrNull(body.get("status"));
            if (st != null) st = st.toUpperCase(Locale.ROOT);
            boolean markSubmitted = "SUBMITTED".equals(st) || "ATTESTED".equals(st);
            jdbc.update(
                """
                update nbe_submission_pack
                set status = coalesce(?, status),
                    notes = coalesce(?, notes),
                    submitted_at = case when ? then now() else submitted_at end,
                    submitted_by = case when ? then ? else submitted_by end,
                    updated_at = now()
                where id = ?
                """,
                st,
                body.get("notes") instanceof String s ? s : null,
                markSubmitted,
                markSubmitted,
                actor,
                id
            );
            return jdbc.queryForMap("select * from nbe_submission_pack where id = ?", id);
        }

        requireExists("nbe_requirement", id, "NBE requirement not found");
        jdbc.update(
            """
            update nbe_requirement
            set mapped_policy = coalesce(?, mapped_policy),
                mapped_control = coalesce(?, mapped_control),
                applicability = coalesce(?, applicability),
                compliance_status = coalesce(?, compliance_status),
                gap_classification = coalesce(?, gap_classification),
                management_response = coalesce(?, management_response),
                evidence_version = coalesce(?, evidence_version),
                exam_request_ref = coalesce(?, exam_request_ref),
                attestation_status = coalesce(?, attestation_status),
                updated_at = now()
            where id = ?
            """,
            body.get("mappedPolicy") instanceof String s ? s : null,
            body.get("mappedControl") instanceof String s ? s : null,
            stringOrNull(body.get("applicability")),
            stringOrNull(body.get("complianceStatus")),
            stringOrNull(body.get("gapClassification")),
            body.get("managementResponse") instanceof String s ? s : null,
            stringOrNull(body.get("evidenceVersion")),
            body.get("examRequestRef") instanceof String s ? s : null,
            stringOrNull(body.get("attestationStatus")),
            id
        );
        return jdbc.queryForMap("select * from nbe_requirement where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping(value = "/nbe/requirements/import", consumes = "multipart/form-data")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> importNbeRequirements(@RequestPart("file") MultipartFile file,
                                                     @RequestParam(defaultValue = "NBE Regulatory Audit Checklist") String directiveName,
                                                     Authentication auth) throws Exception {
        if (file.isEmpty() || file.getSize() > 10 * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Empty file or upload exceeds configured limit");
        }
        String original = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "nbe-checklist.xlsx"));
        String lower = original.toLowerCase(Locale.ROOT);
        if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only .xlsx or .csv NBE checklist files are accepted");
        }

        List<String[]> rows = lower.endsWith(".csv") ? parseCsv(file) : parseXlsx(file);
        if (rows.size() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Checklist file must include a header row and at least one requirement row");
        }

        int imported = 0;
        int rejected = 0;
        for (int i = 1; i < rows.size(); i++) {
            String[] cols = rows.get(i);
            String clauseRef = cols.length > 0 ? cols[0].trim() : "";
            String reqText = cols.length > 1 ? cols[1].trim() : "";
            if (!StringUtils.hasText(clauseRef) || !StringUtils.hasText(reqText)) {
                rejected++;
                continue;
            }
            String category = cols.length > 2 && StringUtils.hasText(cols[2]) ? cols[2].trim() : "Regulatory Supervision";
            String mappedPolicy = cols.length > 3 ? cols[3].trim() : "";
            String mappedControl = cols.length > 4 ? cols[4].trim() : "";
            String app = cols.length > 5 && Set.of("APPLICABLE", "PARTIAL", "NOT_APPLICABLE", "UNASSESSED").contains(cols[5].trim().toUpperCase(Locale.ROOT))
                ? cols[5].trim().toUpperCase(Locale.ROOT) : "UNASSESSED";
            String comp = cols.length > 6 && Set.of("COMPLIANT", "PARTIALLY_COMPLIANT", "NON_COMPLIANT", "UNASSESSED").contains(cols[6].trim().toUpperCase(Locale.ROOT))
                ? cols[6].trim().toUpperCase(Locale.ROOT) : "UNASSESSED";

            jdbc.update(
                """
                insert into nbe_requirement (
                    clause_ref, directive_name, category, requirement_text, mapped_policy, mapped_control,
                    applicability, compliance_status, gap_classification, management_response,
                    evidence_version, exam_request_ref, attestation_status, updated_at
                ) values (?,?,?,?,?,?,?,?,'NONE','','v1.0','','PENDING',now())
                """,
                clauseRef, directiveName.trim(), category, reqText, mappedPolicy, mappedControl, app, comp
            );
            imported++;
        }

        if (imported == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No valid requirement rows found (expected Clause Ref in col A and Requirement in col B)");
        }

        String actor = auth != null ? auth.getName() : "auditor";
        jdbc.update(
            "insert into checklist_import_batch (original_filename, imported_by, imported_rows, rejected_rows, status) values (?,?,?,?,'NBE_IMPORTED')",
            original, actor, imported, rejected
        );

        return Map.of(
            "importedRows", imported,
            "rejectedRows", rejected,
            "filename", original,
            "importedAt", Instant.now().toString()
        );
    }

    @GetMapping("/nbe/follow-ups")
    public List<Map<String, Object>> listNbeFollowUps() {
        return jdbc.queryForList("select * from nbe_follow_up order by created_at desc, id desc");
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/nbe/follow-ups")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createNbeFollowUp(@RequestBody Map<String, Object> body) {
        String title = stringOrNull(body.get("title"));
        String actionOwner = stringOrNull(body.get("actionOwner"));
        if (!StringUtils.hasText(title) || !StringUtils.hasText(actionOwner)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Observation title and action owner are required");
        }
        String obsRef = stringOrNull(body.get("observationRef"));
        if (!StringUtils.hasText(obsRef)) {
            obsRef = "NBE-OBS-2026-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);
        }
        boolean reminderEnabled = body.get("reminderEnabled") == null || Boolean.TRUE.equals(body.get("reminderEnabled"));
        Long id = jdbc.queryForObject(
            """
            insert into nbe_follow_up (
                observation_ref, requirement_ref, title, action_owner, due_date, milestones,
                management_response, reminder_schedule, reminder_enabled, status, created_at, updated_at
            ) values (?,?,?,?,?,?,?,?,?,'OPEN',now(),now())
            returning id
            """,
            Long.class,
            obsRef,
            Objects.toString(body.get("requirementRef"), "NBE Directive"),
            title,
            actionOwner,
            Objects.toString(body.get("dueDate"), ""),
            Objects.toString(body.get("milestones"), ""),
            Objects.toString(body.get("managementResponse"), ""),
            Objects.toString(body.get("reminderSchedule"), "Weekly"),
            reminderEnabled
        );
        return jdbc.queryForMap("select * from nbe_follow_up where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/nbe/follow-ups/{id}")
    public Map<String, Object> updateNbeFollowUp(@PathVariable long id,
                                                 @RequestBody Map<String, Object> body,
                                                 Authentication auth) {
        requireExists("nbe_follow_up", id, "NBE observation follow-up not found");
        String actor = auth != null ? auth.getName() : "auditor";
        String status = stringOrNull(body.get("status"));
        if (status != null) {
            status = status.toUpperCase(Locale.ROOT);
            if (!VALID_NBE_FOLLOWUP_STATUSES.contains(status)) {
                status = null;
            }
        }
        Boolean escalated = body.get("escalated") instanceof Boolean b ? b : null;
        Boolean reminderEnabled = body.get("reminderEnabled") instanceof Boolean b ? b : null;
        String verifiedBy = null;
        if ("VERIFIED".equals(status)) {
            verifiedBy = actor;
            escalated = false;
            reminderEnabled = false;
        } else if ("REOPENED".equals(status)) {
            reminderEnabled = true;
        }

        jdbc.update(
            """
            update nbe_follow_up
            set action_owner = coalesce(?, action_owner),
                due_date = coalesce(?, due_date),
                milestones = coalesce(?, milestones),
                management_response = coalesce(?, management_response),
                reminder_schedule = coalesce(?, reminder_schedule),
                reminder_enabled = coalesce(?, reminder_enabled),
                escalated = coalesce(?, escalated),
                escalation_note = coalesce(?, escalation_note),
                verification_notes = coalesce(?, verification_notes),
                reopen_reason = coalesce(?, reopen_reason),
                status = coalesce(?, status),
                verified_by = case when ? = 'REOPENED' then null else coalesce(?, verified_by) end,
                updated_at = now()
            where id = ?
            """,
            stringOrNull(body.get("actionOwner")),
            body.get("dueDate") instanceof String s ? s : null,
            body.get("milestones") instanceof String s ? s : null,
            body.get("managementResponse") instanceof String s ? s : null,
            stringOrNull(body.get("reminderSchedule")),
            reminderEnabled,
            escalated,
            body.get("escalationNote") instanceof String s ? s : null,
            body.get("verificationNotes") instanceof String s ? s : null,
            body.get("reopenReason") instanceof String s ? s : null,
            status,
            status,
            verifiedBy,
            id
        );
        return jdbc.queryForMap("select * from nbe_follow_up where id = ?", id);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private void requireExists(String table, long id, String message) {
        if (!ALLOWED_TABLES.contains(table)) {
            throw new IllegalArgumentException("Invalid table: " + table);
        }
        Integer n = jdbc.queryForObject("select count(*) from " + table + " where id = ?", Integer.class, id);
        if (n == null || n == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, message);
        }
    }

    private Map<String, Object> normalizeFinding(Map<String, Object> row) {
        Map<String, Object> m = new LinkedHashMap<>(row);
        for (String col : List.of("iso_42001_clauses", "nbe_requirements", "iso_27001_refs", "linked_control_refs")) {
            Object val = m.get(col);
            if (val instanceof String s && StringUtils.hasText(s)) {
                try {
                    m.put(col, mapper.readValue(s, List.class));
                } catch (Exception ignored) {
                    m.put(col, null);
                }
            } else if (!(val instanceof List)) {
                m.put(col, null);
            }
        }
        return m;
    }

    private Map<String, Object> defaultAiGovernanceState() {
        Map<String, Object> state = new LinkedHashMap<>();
        state.put("rules", List.of());
        state.put("platforms", List.of());
        state.put("attestations", List.of());
        state.put("oversightBodies", List.of());
        state.put("ethicalPrinciples", List.of());
        state.put("raciMatrix", List.of());
        state.put("approvalGates", List.of());
        state.put("updatedAt", Instant.now().toString());
        state.put("updatedBy", "IS Audit Default");
        return state;
    }

    private String toJsonOrNull(Object val) {
        if (val == null) return null;
        try {
            return mapper.writeValueAsString(val);
        } catch (Exception e) {
            return null;
        }
    }

    private static String stringOrNull(Object v) {
        if (v instanceof String s) {
            String trimmed = s.trim();
            return trimmed.isEmpty() ? null : trimmed;
        }
        return null;
    }

    private static Long longOrNull(Object v) {
        if (v instanceof Number n) return n.longValue();
        if (v instanceof String s && StringUtils.hasText(s)) {
            try {
                return Long.parseLong(s.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private static LocalDate parseDate(Object v) {
        if (v == null) return null;
        String s = v.toString().trim();
        if (s.isEmpty()) return null;
        try {
            return LocalDate.parse(s.substring(0, Math.min(10, s.length())));
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String isoString(Object obj, String fallback) {
        if (obj instanceof Timestamp ts) return ts.toInstant().toString();
        if (obj != null) return obj.toString();
        return fallback;
    }

    private static List<String[]> parseXlsx(MultipartFile file) throws Exception {
        List<String[]> rows = new ArrayList<>();
        try (InputStream in = file.getInputStream(); Workbook wb = WorkbookFactory.create(in)) {
            Sheet sheet = wb.getSheetAt(0);
            DataFormatter fmt = new DataFormatter();
            for (Row row : sheet) {
                String[] cols = new String[7];
                for (int c = 0; c < 7; c++) {
                    Cell cell = row.getCell(c, Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
                    cols[c] = cell == null ? "" : fmt.formatCellValue(cell).trim();
                }
                rows.add(cols);
            }
        }
        return rows;
    }

    private static List<String[]> parseCsv(MultipartFile file) throws Exception {
        List<String[]> rows = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                List<String> cells = new ArrayList<>();
                StringBuilder cur = new StringBuilder();
                boolean inQuotes = false;
                for (int i = 0; i < line.length(); i++) {
                    char ch = line.charAt(i);
                    if (inQuotes) {
                        if (ch == '"' && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                            cur.append('"');
                            i++;
                        } else if (ch == '"') {
                            inQuotes = false;
                        } else {
                            cur.append(ch);
                        }
                    } else if (ch == '"') {
                        inQuotes = true;
                    } else if (ch == ',') {
                        cells.add(cur.toString().trim());
                        cur.setLength(0);
                    } else {
                        cur.append(ch);
                    }
                }
                cells.add(cur.toString().trim());
                rows.add(cells.toArray(new String[0]));
            }
        }
        return rows;
    }
}
