package com.hijra.grc.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
public class BoardPackAndDeadlinesController {
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public BoardPackAndDeadlinesController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/board-pack")
    public Map<String, Object> boardPack() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        List<Map<String, Object>> domains = safeQuery("select id, code, sort_order, name from grc_control_domain order by sort_order asc, id asc");
        List<Map<String, Object>> controls = safeQuery("select id, control_code, domain_code, domain, coalesce(criticality, 'MEDIUM') as criticality, risk_weight from control where coalesce(active, true) = true");
        List<Map<String, Object>> mappings = safeQuery("select control_id, mapping_status from framework_control_mapping");
        List<Map<String, Object>> links = safeQuery("select control_id, target_type, target_id from control_traceability_link");
        List<Map<String, Object>> risksRaw = safeQuery("select id, risk_code, title, category, owner, status, treatment, inherent_likelihood, inherent_impact, residual_likelihood, residual_impact, remediation_target_date from risk");
        List<Map<String, Object>> findingsRaw = safeQuery("select id, finding_code, title, severity, status, owner, due_date from finding");
        List<Map<String, Object>> nbeRaw = safeQuery("select clause_ref, directive_name, category, compliance_status, gap_classification, attestation_status from nbe_requirement");
        List<Map<String, Object>> shariahRaw = safeQuery("select ruling_code, title, contract_type, aaoifi_ref, status, effective_date from shariah_ruling");
        List<Map<String, Object>> purRaw = safeQuery("select amount_etb, disbursement_status from purification_ledger");
        List<Map<String, Object>> approvalsRaw = safeQuery("select entity_type, entity_code, entity_title, action_summary, maker_username, status, due_date from approval_request where status = 'PENDING'");
        List<Map<String, Object>> workItemsRaw = safeQuery("select status, due_date from work_item");
        List<Map<String, Object>> remRaw = safeQuery("select status, due_date from remediation_action");

        Set<Long> approvedControlIds = new HashSet<>();
        for (Map<String, Object> m : mappings) {
            if ("APPROVED".equalsIgnoreCase(str(m.get("mapping_status")))) {
                Long cid = toLong(m.get("control_id"));
                if (cid != null) approvedControlIds.add(cid);
            }
        }
        Map<Long, Map<String, Object>> controlsById = new HashMap<>();
        int totalRiskWeight = 0;
        int approvedRiskWeight = 0;
        for (Map<String, Object> c : controls) {
            Long cid = toLong(c.get("id"));
            int w = controlWeight(str(c.get("criticality")), c.get("risk_weight"));
            totalRiskWeight += w;
            if (cid != null) {
                controlsById.put(cid, c);
                if (approvedControlIds.contains(cid)) approvedRiskWeight += w;
            }
        }
        int weightedCoveragePct = totalRiskWeight > 0 ? Math.round((approvedRiskWeight * 100f) / totalRiskWeight) : 0;

        List<Map<String, Object>> domainScores = new ArrayList<>();
        for (Map<String, Object> d : domains) {
            String code = str(d.get("code"));
            String name = str(d.get("name"));
            int count = 0;
            int totalW = 0;
            int approvedW = 0;
            for (Map<String, Object> c : controls) {
                if (code.equalsIgnoreCase(str(c.get("domain_code"))) || name.equalsIgnoreCase(str(c.get("domain")))) {
                    count++;
                    int w = controlWeight(str(c.get("criticality")), c.get("risk_weight"));
                    totalW += w;
                    Long cid = toLong(c.get("id"));
                    if (cid != null && approvedControlIds.contains(cid)) approvedW += w;
                }
            }
            double avgW = count > 0 ? Math.round((totalW * 10.0) / count) / 10.0 : 0.0;
            int wCov = totalW > 0 ? Math.round((approvedW * 100f) / totalW) : 0;
            domainScores.add(mapOf(
                "code", code, "name", name, "controlCount", count,
                "totalRiskWeight", totalW, "approvedRiskWeight", approvedW,
                "avgRiskWeight", avgW, "weightedCoveragePct", wCov
            ));
        }

        List<Map<String, Object>> topRisks = new ArrayList<>();
        int critHighCount = 0;
        for (Map<String, Object> r : risksRaw) {
            Long rid = toLong(r.get("id"));
            int inhL = toInt(r.get("inherent_likelihood"), 3);
            int inhI = toInt(r.get("inherent_impact"), 3);
            int resL = toInt(r.get("residual_likelihood"), inhL);
            int resI = toInt(r.get("residual_impact"), inhI);
            int resScore = resL * resI;
            if (resScore >= 12) critHighCount++;

            int linkedCount = 0;
            int linkedWeight = 0;
            for (Map<String, Object> lk : links) {
                if ("RISK".equalsIgnoreCase(str(lk.get("target_type"))) && Objects.equals(rid, toLong(lk.get("target_id")))) {
                    Map<String, Object> ctrl = controlsById.get(toLong(lk.get("control_id")));
                    if (ctrl != null) {
                        linkedCount++;
                        linkedWeight += controlWeight(str(ctrl.get("criticality")), ctrl.get("risk_weight"));
                    }
                }
            }
            topRisks.add(mapOf(
                "risk_code", str(r.get("risk_code")),
                "title", str(r.get("title")),
                "category", strOr(r.get("category"), "Enterprise"),
                "owner", strOr(r.get("owner"), "Unassigned"),
                "status", strOr(r.get("status"), "OPEN"),
                "treatment", strOr(r.get("treatment"), "MITIGATE"),
                "inherentScore", inhL * inhI,
                "residualScore", resScore,
                "linkedControlsCount", linkedCount,
                "linkedControlWeightTotal", linkedWeight,
                "remediationTarget", strOr(r.get("remediation_target_date"), "—")
            ));
        }
        topRisks.sort((a, b) -> Integer.compare(toInt(b.get("residualScore"), 0), toInt(a.get("residualScore"), 0)));
        if (topRisks.size() > 15) topRisks = new ArrayList<>(topRisks.subList(0, 15));

        List<Map<String, Object>> openFindings = new ArrayList<>();
        for (Map<String, Object> f : findingsRaw) {
            String st = strOr(f.get("status"), "OPEN").toUpperCase(Locale.ROOT);
            if (!"VERIFIED".equals(st) && !"CLOSED".equals(st)) {
                openFindings.add(mapOf(
                    "finding_code", str(f.get("finding_code")),
                    "title", str(f.get("title")),
                    "severity", strOr(f.get("severity"), "MEDIUM"),
                    "status", st,
                    "owner", strOr(f.get("owner"), "Unassigned"),
                    "dueDate", formatDate(f.get("due_date"), "—")
                ));
            }
        }

        int nbeCompliant = 0;
        List<Map<String, Object>> nbeGaps = new ArrayList<>();
        for (Map<String, Object> n : nbeRaw) {
            String cs = strOr(n.get("compliance_status"), "UNASSESSED").toUpperCase(Locale.ROOT);
            if ("COMPLIANT".equals(cs)) nbeCompliant++;
            else if ("PARTIALLY_COMPLIANT".equals(cs) || "NON_COMPLIANT".equals(cs)) {
                nbeGaps.add(mapOf(
                    "clause_ref", str(n.get("clause_ref")),
                    "directive_name", str(n.get("directive_name")),
                    "category", str(n.get("category")),
                    "compliance_status", cs,
                    "gap_classification", strOr(n.get("gap_classification"), "MODERATE"),
                    "attestation_status", strOr(n.get("attestation_status"), "PENDING")
                ));
            }
        }
        int nbeReadinessPct = nbeRaw.isEmpty() ? 0 : Math.round((nbeCompliant * 100f) / nbeRaw.size());

        double purTotal = 0.0;
        double purPending = 0.0;
        for (Map<String, Object> p : purRaw) {
            double amt = p.get("amount_etb") instanceof Number num ? num.doubleValue() : 0.0;
            purTotal += amt;
            if (!"DISBURSED".equalsIgnoreCase(str(p.get("disbursement_status")))) purPending += amt;
        }

        int overdueSla = 0;
        for (Map<String, Object> rem : remRaw) {
            String st = strOr(rem.get("status"), "OPEN").toUpperCase(Locale.ROOT);
            LocalDate due = parseDate(rem.get("due_date"));
            if (due != null && due.isBefore(today) && !"VERIFIED".equals(st) && !"CLOSED".equals(st)) overdueSla++;
        }
        for (Map<String, Object> w : workItemsRaw) {
            String st = strOr(w.get("status"), "OPEN").toUpperCase(Locale.ROOT);
            LocalDate due = parseDate(w.get("due_date"));
            if (due != null && due.isBefore(today) && !"CLOSED".equals(st)) overdueSla++;
        }
        List<Map<String, Object>> pendingApprovals = new ArrayList<>();
        for (Map<String, Object> a : approvalsRaw) {
            LocalDate due = parseDate(a.get("due_date"));
            if (due != null && due.isBefore(today)) overdueSla++;
            pendingApprovals.add(mapOf(
                "entity_type", str(a.get("entity_type")),
                "entity_code", str(a.get("entity_code")),
                "entity_title", str(a.get("entity_title")),
                "action_summary", str(a.get("action_summary")),
                "maker_username", str(a.get("maker_username")),
                "due_date", formatDate(a.get("due_date"), "—")
            ));
        }

        List<Map<String, Object>> shariahSummary = new ArrayList<>();
        for (Map<String, Object> s : shariahRaw) {
            shariahSummary.add(mapOf(
                "ruling_code", str(s.get("ruling_code")),
                "title", str(s.get("title")),
                "contract_type", str(s.get("contract_type")),
                "aaoifi_ref", strOr(s.get("aaoifi_ref"), "—"),
                "status", strOr(s.get("status"), "ACTIVE"),
                "effective_date", formatDate(s.get("effective_date"), "—")
            ));
        }

        return mapOf(
            "generatedAt", Instant.now().toString(),
            "asOfDate", today.toString(),
            "summary", mapOf(
                "totalRisks", risksRaw.size(),
                "criticalHighRisks", critHighCount,
                "baselineControls", controls.size(),
                "totalRiskWeight", totalRiskWeight,
                "weightedCoveragePct", weightedCoveragePct,
                "traceabilityLinks", links.size(),
                "openFindings", openFindings.size(),
                "nbeReadinessPct", nbeReadinessPct,
                "nbeGapsCount", nbeGaps.size(),
                "shariahRulingsCount", shariahRaw.size(),
                "purificationPendingEtb", purPending,
                "purificationTotalEtb", purTotal,
                "pendingApprovals", pendingApprovals.size(),
                "overdueSlaCount", overdueSla
            ),
            "domainScores", domainScores,
            "topRisks", topRisks,
            "openFindings", openFindings,
            "nbeGaps", nbeGaps,
            "shariahSummary", shariahSummary,
            "pendingApprovals", pendingApprovals
        );
    }

    @GetMapping("/deadlines")
    public Map<String, Object> deadlines() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        List<Map<String, Object>> items = new ArrayList<>();

        for (Map<String, Object> r : safeQuery("select id, risk_code, title, owner, remediation_owner, remediation_target_date, status from risk")) {
            addDeadline(items, today, "risk-" + r.get("id"), "RISK", str(r.get("risk_code")),
                "Remediation: " + str(r.get("title")), strOr(r.get("remediation_owner"), str(r.get("owner"))),
                r.get("remediation_target_date"), strOr(r.get("status"), "OPEN"), "Enterprise Risk");
        }
        for (Map<String, Object> r : safeQuery("select id, risk_code, owner, remediation_owner, remediation_milestones from risk where remediation_milestones is not null")) {
            String rawMs = str(r.get("remediation_milestones"));
            if (!rawMs.isEmpty()) {
                try {
                    List<Map<String, Object>> msList = objectMapper.readValue(rawMs, new TypeReference<>() {});
                    int idx = 0;
                    for (Map<String, Object> m : msList) {
                        idx++;
                        String msId = strOr(m.get("id"), String.valueOf(idx));
                        String msTitle = strOr(m.get("title"), "Remediation milestone");
                        String msOwner = strOr(m.get("task_owner"), strOr(r.get("remediation_owner"), str(r.get("owner"))));
                        addDeadline(items, today, "ms-" + r.get("id") + "-" + msId, "MILESTONE", str(r.get("risk_code")),
                            "Milestone: " + msTitle, msOwner, m.get("target_date"), strOr(m.get("status"), "PENDING"), "Enterprise Risk");
                    }
                } catch (Exception ignored) {
                }
            }
        }
        for (Map<String, Object> f : safeQuery("select id, finding_code, title, owner, due_date, status from finding")) {
            addDeadline(items, today, "finding-" + f.get("id"), "FINDING", str(f.get("finding_code")),
                str(f.get("title")), str(f.get("owner")),
                f.get("due_date"), strOr(f.get("status"), "OPEN"), "Audit Findings");
        }
        for (Map<String, Object> fu : safeQuery("select id, action_title, action_owner, due_date, status from remediation_action")) {
            addDeadline(items, today, "fup-" + fu.get("id"), "FOLLOW_UP", "ACT-" + fu.get("id"),
                str(fu.get("action_title")), str(fu.get("action_owner")),
                fu.get("due_date"), strOr(fu.get("status"), "OPEN"), "Follow-ups");
        }
        for (Map<String, Object> w : safeQuery("select id, module, title, owner, due_date, status from work_item")) {
            String mod = strOr(w.get("module"), "Workflow Center");
            addDeadline(items, today, "wi-" + w.get("id"), "WORK_ITEM", "GRC-" + String.format("%03d", toInt(w.get("id"), 0)),
                str(w.get("title")), str(w.get("owner")),
                w.get("due_date"), strOr(w.get("status"), "OPEN"),
                "Internal Audit".equalsIgnoreCase(mod) ? "Audit Dashboard" : mod);
        }
        for (Map<String, Object> p : safeQuery("select id, policy_code, title, owner, review_date, status from policy")) {
            String ps = strOr(p.get("status"), "ACTIVE");
            addDeadline(items, today, "pol-" + p.get("id"), "POLICY", strOr(p.get("policy_code"), "POL-" + p.get("id")),
                "Annual review: " + str(p.get("title")), str(p.get("owner")),
                p.get("review_date"), "RETIRED".equalsIgnoreCase(ps) ? "CLOSED" : "ACTIVE", "Policy Management");
        }
        for (Map<String, Object> a : safeQuery("select id, entity_code, action_summary, maker_username, due_date, status from approval_request")) {
            addDeadline(items, today, "app-" + a.get("id"), "APPROVAL", str(a.get("entity_code")),
                "Maker/Checker SLA: " + str(a.get("action_summary")), str(a.get("maker_username")),
                a.get("due_date"), strOr(a.get("status"), "PENDING"), "__APPROVALS__");
        }
        for (Map<String, Object> n : safeQuery("select id, request_code, subject, owner, due_date, status from nbe_exam_request")) {
            addDeadline(items, today, "nbe-" + n.get("id"), "NBE_EXAM", str(n.get("request_code")),
                str(n.get("subject")), str(n.get("owner")),
                n.get("due_date"), strOr(n.get("status"), "OPEN"), "NBE Audit Checklist");
        }
        for (Map<String, Object> c : safeQuery("select id, code, name, coverage_pct, owner, target_date, status from cyber_landscape_capability where status <> 'IMPLEMENTED'")) {
            addDeadline(items, today, "cyber-" + c.get("id"), "CYBER", str(c.get("code")),
                "Cyber 2027: " + str(c.get("name")) + " (" + c.get("coverage_pct") + "%)",
                str(c.get("owner")), c.get("target_date"),
                strOr(c.get("status"), "PLANNED"), "Cybersecurity Landscape 2027");
        }

        items.sort(Comparator.comparing(m -> str(m.get("dueDate"))));
        int overdue = 0;
        int dueSoon = 0;
        int due30 = 0;
        int upcoming = 0;
        for (Map<String, Object> it : items) {
            String sev = str(it.get("severity"));
            long delta = it.get("daysDelta") instanceof Number num ? num.longValue() : 0;
            if ("OVERDUE".equals(sev)) overdue++;
            else if ("DUE_SOON".equals(sev)) dueSoon++;
            else upcoming++;
            if (delta >= 0 && delta <= 30) due30++;
        }

        return mapOf(
            "asOfDate", today.toString(),
            "counts", mapOf("total", items.size(), "overdue", overdue, "dueSoon", dueSoon, "due30", due30, "upcoming", upcoming),
            "items", items
        );
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/remediation/escalate")
    public Map<String, Object> escalate(@RequestBody Map<String, Object> body, Authentication auth) {
        String sourceType = str(body.get("sourceType")).toUpperCase(Locale.ROOT);
        Long sourceId = toLong(body.get("sourceId"));
        if (sourceId == null || (!"NBE_GAP".equals(sourceType) && !"SHARIAH_RULING".equals(sourceType) && !"PURIFICATION".equals(sourceType))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid sourceType and sourceId are required");
        }

        String refCode;
        String title;
        String description;
        String severity = "HIGH";
        String owner = "Compliance & Risk Lead";
        String moduleLabel = "NBE Audit Checklist";

        if ("NBE_GAP".equals(sourceType)) {
            List<Map<String, Object>> rows = jdbc.queryForList("select * from nbe_requirement where id = ?", sourceId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "NBE requirement not found");
            Map<String, Object> r = rows.get(0);
            String clause = str(r.get("clause_ref"));
            refCode = ("FND-NBE-" + clause.replaceAll("[^A-Za-z0-9]", "")).substring(0, Math.min(28, 8 + clause.replaceAll("[^A-Za-z0-9]", "").length()));
            title = "NBE Gap: " + str(r.get("directive_name")) + " (" + clause + ")";
            description = strOr(r.get("management_response"), str(r.get("requirement_text")));
            String gap = str(r.get("gap_classification")).toUpperCase(Locale.ROOT);
            String cs = str(r.get("compliance_status")).toUpperCase(Locale.ROOT);
            severity = "CRITICAL".equals(gap) ? "CRITICAL" : ("NON_COMPLIANT".equals(cs) || "MAJOR".equals(gap)) ? "HIGH" : "MEDIUM";
            owner = "Regulatory Compliance Lead";
        } else if ("SHARIAH_RULING".equals(sourceType)) {
            List<Map<String, Object>> rows = jdbc.queryForList("select * from shariah_ruling where id = ?", sourceId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Shariah ruling not found");
            Map<String, Object> s = rows.get(0);
            String rc = str(s.get("ruling_code")).replaceAll("[^A-Za-z0-9]", "");
            refCode = ("FND-SH-" + rc).substring(0, Math.min(28, 7 + rc.length()));
            title = "Shariah Governance Action: " + str(s.get("title"));
            description = strOr(s.get("ruling_summary"), "Follow-up remediation required for " + str(s.get("ruling_code")));
            owner = strOr(s.get("ssb_scholar_chair"), "Shariah Compliance Officer");
            moduleLabel = "Policy Management";
        } else {
            List<Map<String, Object>> rows = jdbc.queryForList("select * from purification_ledger where id = ?", sourceId);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Purification entry not found");
            Map<String, Object> p = rows.get(0);
            String ec = str(p.get("entry_code")).replaceAll("[^A-Za-z0-9]", "");
            refCode = ("FND-PUR-" + ec).substring(0, Math.min(28, 8 + ec.length()));
            title = "Purification Disbursement Required (" + str(p.get("entry_code")) + ")";
            description = "Non-Shariah compliant income of " + strOr(p.get("currency"), "ETB") + " " + p.get("amount_etb") + " requires charity disbursement to " + str(p.get("charity_account"));
            owner = "IFB Finance & Shariah Committee";
            moduleLabel = "Policy Management";
        }

        List<Map<String, Object>> existing = jdbc.queryForList("select * from finding where finding_code = ?", refCode);
        if (!existing.isEmpty()) {
            return mapOf("alreadyExists", true, "finding", existing.get(0), "message", "Remediation finding " + refCode + " already exists.");
        }

        LocalDate dueDate = LocalDate.now(ZoneOffset.UTC).plusDays(30);
        Long findingId = jdbc.queryForObject(
            "insert into finding(finding_code,title,description,severity,root_cause,recommendation,status,owner) values (?,?,?,?,?,?, 'OPEN', ?) returning id",
            Long.class,
            refCode, title, description, severity,
            "NBE_GAP".equals(sourceType) ? "Regulatory compliance gap" : "Shariah governance review item",
            "Complete remediation evidence, owner sign-off, and independent audit verification.",
            owner
        );
        jdbc.update(
            "insert into work_item(module,title,description,status,priority,owner,due_date) values (?,?,?, 'OPEN', ?,?,?)",
            moduleLabel, "Remediate " + refCode + ": " + title, description, severity, owner, dueDate
        );
        String maker = auth != null ? auth.getName() : "admin";
        try {
            jdbc.update(
                "insert into approval_request(entity_type,entity_id,entity_code,entity_title,action_summary,proposed_change,maker_username,maker_role,status,due_date) values ('CONTROL',?,?,?,?,?,?, 'GRC_ADMIN', 'PENDING', ?)",
                findingId, refCode, title, "Review escalated " + sourceType.replace('_', ' ') + " remediation plan",
                "Escalated by " + maker + " into Audit Findings with due date " + dueDate, maker, dueDate
            );
        } catch (Exception ignored) {
        }

        return mapOf("alreadyExists", false, "finding", jdbc.queryForMap("select * from finding where id = ?", findingId), "dueDate", dueDate.toString());
    }

    private void addDeadline(
        List<Map<String, Object>> out,
        LocalDate today,
        String id,
        String source,
        String code,
        String title,
        String owner,
        Object dueObj,
        String status,
        String targetModule
    ) {
        LocalDate due = parseDate(dueObj);
        if (due == null) return;
        String st = status.toUpperCase(Locale.ROOT);
        if (Set.of("CLOSED", "VERIFIED", "APPROVED", "REJECTED", "SUBMITTED", "COMPLETED").contains(st)) return;
        long delta = ChronoUnit.DAYS.between(today, due);
        String severity = delta < 0 ? "OVERDUE" : delta <= 7 ? "DUE_SOON" : "UPCOMING";
        out.add(mapOf(
            "id", id,
            "source", source,
            "code", code,
            "title", title,
            "owner", StringUtils.hasText(owner) ? owner.trim() : "Unassigned",
            "dueDate", due.toString(),
            "status", st,
            "severity", severity,
            "daysDelta", delta,
            "targetModule", targetModule
        ));
    }

    private List<Map<String, Object>> safeQuery(String sql) {
        try {
            return jdbc.queryForList(sql);
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private static Map<String, Object> mapOf(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i + 1 < kv.length; i += 2) {
            m.put(String.valueOf(kv[i]), kv[i + 1]);
        }
        return m;
    }

    private static int controlWeight(String crit, Object rw) {
        if (rw instanceof Number n) {
            int val = n.intValue();
            if (val >= 1 && val <= 10) return val;
        }
        return switch (strOr(crit, "MEDIUM").toUpperCase(Locale.ROOT)) {
            case "CRITICAL" -> 9;
            case "HIGH" -> 7;
            case "LOW" -> 3;
            default -> 5;
        };
    }

    private static LocalDate parseDate(Object obj) {
        if (obj == null) return null;
        if (obj instanceof LocalDate ld) return ld;
        if (obj instanceof java.sql.Date sd) return sd.toLocalDate();
        if (obj instanceof java.sql.Timestamp ts) return ts.toInstant().atZone(ZoneOffset.UTC).toLocalDate();
        if (obj instanceof Instant inst) return inst.atZone(ZoneOffset.UTC).toLocalDate();
        String s = obj.toString().trim();
        if (s.length() >= 10) {
            try {
                return LocalDate.parse(s.substring(0, 10));
            } catch (Exception ignored) {
                return null;
            }
        }
        return null;
    }

    private static String formatDate(Object obj, String fallback) {
        LocalDate d = parseDate(obj);
        return d != null ? d.toString() : fallback;
    }

    private static String str(Object v) {
        return v == null ? "" : v.toString().trim();
    }

    private static String strOr(Object v, String fallback) {
        String s = str(v);
        return s.isEmpty() ? fallback : s;
    }

    private static int toInt(Object v, int fallback) {
        if (v instanceof Number n) return n.intValue();
        try {
            return v == null ? fallback : Integer.parseInt(v.toString().trim());
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private static Long toLong(Object v) {
        if (v instanceof Number n) return n.longValue();
        try {
            return v == null ? null : Long.parseLong(v.toString().trim());
        } catch (Exception ignored) {
            return null;
        }
    }
}
