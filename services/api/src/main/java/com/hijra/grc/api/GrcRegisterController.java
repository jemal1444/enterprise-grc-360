package com.hijra.grc.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.*;

@RestController
public class GrcRegisterController {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    public GrcRegisterController(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @GetMapping("/risks")
    public List<Map<String, Object>> risks() {
        List<Map<String, Object>> rows = jdbc.queryForList("select * from risk order by created_at desc");
        Map<Long, List<Map<String, Object>>> linkedByRisk = new HashMap<>();
        try {
            List<Map<String, Object>> links = jdbc.queryForList(
                """
                select l.target_id, c.id as control_id, c.control_code, c.title,
                       coalesce(c.criticality, 'MEDIUM') as criticality,
                       coalesce(c.risk_weight,
                           case upper(coalesce(c.criticality, 'MEDIUM'))
                               when 'CRITICAL' then 9
                               when 'HIGH' then 7
                               when 'LOW' then 3
                               else 5
                           end
                       ) as risk_weight,
                       l.note
                from control_traceability_link l
                join control c on c.id = l.control_id
                where l.target_type = 'RISK' and coalesce(c.active, true) = true
                order by c.control_code asc
                """
            );
            for (Map<String, Object> lk : links) {
                Object tid = lk.get("target_id");
                if (tid instanceof Number n) {
                    linkedByRisk.computeIfAbsent(n.longValue(), k -> new ArrayList<>()).add(lk);
                }
            }
        } catch (Exception ignored) {
            // Gracefully skip if V14 migration has not run yet
        }

        List<Map<String, Object>> out = new ArrayList<>(rows.size());
        for (Map<String, Object> r : rows) {
            Map<String, Object> m = new LinkedHashMap<>(r);
            Object msObj = m.get("remediation_milestones");
            if (msObj instanceof String s && StringUtils.hasText(s)) {
                try {
                    m.put("remediation_milestones", mapper.readValue(s, List.class));
                } catch (Exception ignored) {
                    m.put("remediation_milestones", List.of());
                }
            } else if (!(msObj instanceof List)) {
                m.put("remediation_milestones", List.of());
            }
            Long rid = m.get("id") instanceof Number n ? n.longValue() : null;
            List<Map<String, Object>> linkedControls = rid != null ? linkedByRisk.getOrDefault(rid, List.of()) : List.of();
            int weightTotal = 0;
            for (Map<String, Object> lc : linkedControls) {
                if (lc.get("risk_weight") instanceof Number wn) weightTotal += wn.intValue();
            }
            m.put("linkedControls", linkedControls);
            m.put("linkedControlsCount", linkedControls.size());
            m.put("linkedControlWeightTotal", weightTotal);
            out.add(m);
        }
        return out;
    }

    @GetMapping("/risks/audit-log")
    public List<Map<String, Object>> riskAuditLog(@RequestParam(required = false) Long riskId,
                                                  @RequestParam(required = false) String eventType,
                                                  @RequestParam(required = false) String actorRole) {
        StringBuilder sql = new StringBuilder("select * from risk_audit_log where 1=1");
        List<Object> args = new ArrayList<>();
        if (riskId != null) {
            sql.append(" and risk_id = ?");
            args.add(riskId);
        }
        if (StringUtils.hasText(eventType) && !"ALL".equalsIgnoreCase(eventType)) {
            sql.append(" and upper(event_type) = upper(?)");
            args.add(eventType.trim());
        }
        if (StringUtils.hasText(actorRole) && !"ALL".equalsIgnoreCase(actorRole)) {
            sql.append(" and upper(actor_role) = upper(?)");
            args.add(actorRole.trim());
        }
        sql.append(" order by created_at desc, id desc");
        return jdbc.queryForList(sql.toString(), args.toArray());
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/risks") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createRisk(@RequestBody Map<String,Object> x, Authentication auth){
        required(x,"riskCode","title");
        Long id=jdbc.queryForObject(
            "insert into risk(risk_code,title,category,description,owner,inherent_likelihood,inherent_impact,residual_likelihood,residual_impact,treatment,status,remediation_owner,remediation_target_date) values (?,?,?,?,?,?,?,?,?,?,?,?,?) returning id",
            Long.class,
            x.get("riskCode"),x.get("title"),x.get("category"),x.get("description"),x.get("owner"),
            integer(x.get("inherentLikelihood")),integer(x.get("inherentImpact")),
            integer(x.get("residualLikelihood")),integer(x.get("residualImpact")),
            x.getOrDefault("treatment","MITIGATE"),x.getOrDefault("status","OPEN"),
            x.get("remediationOwner"), x.get("remediationTargetDate")
        );
        String actor = auth != null ? auth.getName() : "admin";
        jdbc.update(
            "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
            id, Objects.toString(x.get("riskCode"), ""), Objects.toString(x.get("title"), ""),
            "CREATED", "Enterprise Risk", null, "Registered", actor, "GRC_ADMIN", "New enterprise risk logged"
        );
        return jdbc.queryForMap("select * from risk where id=?",id);
    }

    private static final Set<String> ALLOWED_RISK_STATUSES = Set.of("OPEN", "MONITORING", "MITIGATED", "CLOSED");

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/risks/batch-status")
    public Map<String, Object> updateRiskBatchStatus(@RequestBody Map<String, Object> body, Authentication auth) {
        Object rawIds = body.get("ids");
        if (!(rawIds instanceof List<?> list) || list.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one valid risk ID to update.");
        }
        Set<Long> uniqueIds = new LinkedHashSet<>();
        for (Object item : list) {
            if (item == null) continue;
            try {
                long parsed = item instanceof Number n ? n.longValue() : Long.parseLong(item.toString().trim());
                if (parsed > 0) uniqueIds.add(parsed);
            } catch (NumberFormatException ignored) {}
        }
        if (uniqueIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one valid risk ID to update.");
        }

        String status = Objects.toString(body.get("status"), "").trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_RISK_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be one of OPEN, MONITORING, MITIGATED, or CLOSED.");
        }

        String rawReason = Objects.toString(body.get("changeReason"), "").trim();
        String reason = rawReason.isEmpty() ? "Batch review status update from Enterprise Risk Matrix" : rawReason;
        String actor = auth != null ? auth.getName() : "admin";

        int updatedCount = 0;
        int unchangedCount = 0;
        List<Long> updatedIds = new ArrayList<>();

        for (Long id : uniqueIds) {
            List<Map<String, Object>> rows = jdbc.queryForList("select id, risk_code, title, status from risk where id=?", id);
            if (rows.isEmpty()) continue;
            Map<String, Object> prev = rows.get(0);
            String prevStatus = Objects.toString(prev.get("status"), "OPEN").trim().toUpperCase(Locale.ROOT);
            if (prevStatus.equals(status)) {
                unchangedCount++;
                continue;
            }
            jdbc.update("update risk set status=? where id=?", status, id);
            jdbc.update(
                "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
                id,
                Objects.toString(prev.get("risk_code"), ""),
                Objects.toString(prev.get("title"), ""),
                "STATUS_CHANGE",
                "Mitigation Status",
                prevStatus,
                status,
                actor,
                "GRC_ADMIN",
                reason
            );
            updatedCount++;
            updatedIds.add(id);
        }

        if (updatedCount == 0 && unchangedCount == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No matching risk records found for the selected IDs.");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("updatedCount", updatedCount);
        result.put("unchangedCount", unchangedCount);
        result.put("status", status);
        result.put("updatedIds", updatedIds);
        return result;
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/risks/{id}") public Map<String,Object> updateRisk(@PathVariable long id,@RequestBody Map<String,Object>x, Authentication auth){
        exists("risk",id);
        Map<String, Object> prev = jdbc.queryForMap("select * from risk where id=?", id);
        String milestonesJson = null;
        if (x.get("remediationMilestones") != null) {
            try {
                milestonesJson = mapper.writeValueAsString(x.get("remediationMilestones"));
            } catch (Exception ignored) {}
        }
        jdbc.update(
            "update risk set title=coalesce(?,title),category=coalesce(?,category),description=coalesce(?,description),owner=coalesce(?,owner)," +
            "inherent_likelihood=coalesce(?,inherent_likelihood),inherent_impact=coalesce(?,inherent_impact)," +
            "residual_likelihood=coalesce(?,residual_likelihood),residual_impact=coalesce(?,residual_impact)," +
            "treatment=coalesce(?,treatment),status=coalesce(?,status)," +
            "remediation_owner=coalesce(?,remediation_owner),remediation_target_date=coalesce(?,remediation_target_date)," +
            "remediation_milestones=coalesce(?,remediation_milestones) where id=?",
            x.get("title"),x.get("category"),x.get("description"),x.get("owner"),
            integer(x.get("inherentLikelihood")),integer(x.get("inherentImpact")),
            integer(x.get("residualLikelihood")),integer(x.get("residualImpact")),
            x.get("treatment"),x.get("status"),
            x.get("remediationOwner"),x.get("remediationTargetDate"),milestonesJson,id
        );
        String actor = auth != null ? auth.getName() : "admin";
        String reason = Objects.toString(x.get("changeReason"), "Risk record updated");
        if (x.get("status") != null && !Objects.equals(prev.get("status"), x.get("status"))) {
            jdbc.update(
                "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
                id, Objects.toString(prev.get("risk_code"), ""), Objects.toString(prev.get("title"), ""),
                "STATUS_CHANGE", "Mitigation Status", Objects.toString(prev.get("status"), "OPEN"),
                Objects.toString(x.get("status"), "OPEN"), actor, "GRC_ADMIN", reason
            );
        }
        if (x.get("owner") != null && !Objects.equals(prev.get("owner"), x.get("owner"))) {
            jdbc.update(
                "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
                id, Objects.toString(prev.get("risk_code"), ""), Objects.toString(prev.get("title"), ""),
                "OWNER_CHANGE", "Risk Owner", Objects.toString(prev.get("owner"), "Unassigned"),
                Objects.toString(x.get("owner"), "Unassigned"), actor, "GRC_ADMIN", reason
            );
        }
        if (x.get("residualLikelihood") != null || x.get("residualImpact") != null || x.get("inherentLikelihood") != null || x.get("inherentImpact") != null) {
            jdbc.update(
                "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
                id, Objects.toString(prev.get("risk_code"), ""), Objects.toString(prev.get("title"), ""),
                "SCORE_CHANGE", "Risk Score", "Previous rating", "Recalibrated", actor, "GRC_ADMIN", reason
            );
        }
        if (x.get("remediationOwner") != null || x.get("remediationTargetDate") != null || milestonesJson != null) {
            jdbc.update(
                "insert into risk_audit_log(risk_id,risk_code,risk_title,event_type,field_label,old_value,new_value,changed_by,actor_role,reason) values (?,?,?,?,?,?,?,?,?,?)",
                id, Objects.toString(prev.get("risk_code"), ""), Objects.toString(prev.get("title"), ""),
                "REMEDIATION_UPDATE", "Remediation Plan", Objects.toString(prev.get("remediation_owner"), "Unassigned"),
                Objects.toString(x.get("remediationOwner"), Objects.toString(prev.get("remediation_owner"), "Updated")), actor, "GRC_ADMIN", reason
            );
        }
        Map<String, Object> updated = new LinkedHashMap<>(jdbc.queryForMap("select * from risk where id=?",id));
        Object msObj = updated.get("remediation_milestones");
        if (msObj instanceof String s && StringUtils.hasText(s)) {
            try {
                updated.put("remediation_milestones", mapper.readValue(s, List.class));
            } catch (Exception ignored) {
                updated.put("remediation_milestones", List.of());
            }
        } else if (!(msObj instanceof List)) {
            updated.put("remediation_milestones", List.of());
        }
        return updated;
    }

    @GetMapping("/controls")
    public List<Map<String,Object>> controls(@RequestParam(required=false) String domain,
                                             @RequestParam(required=false) String domainCode) {
        if (StringUtils.hasText(domainCode)) {
            return jdbc.queryForList("select * from control where coalesce(active, true) = true and domain_code = ? order by control_code", domainCode.trim().toUpperCase(Locale.ROOT));
        }
        return !StringUtils.hasText(domain)
            ? jdbc.queryForList("select * from control where coalesce(active, true) = true order by domain, control_code")
            : jdbc.queryForList("select * from control where coalesce(active, true) = true and (domain = ? or domain_code = ?) order by control_code", domain, domain);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/controls") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createControl(@RequestBody Map<String,Object> x) {
        required(x, "controlCode", "title");
        String domainInput = Objects.toString(x.get("domain"), "").trim();
        String domainCodeInput = Objects.toString(x.get("domainCode"), "").trim().toUpperCase(Locale.ROOT);
        if (!StringUtils.hasText(domainInput) && !StringUtils.hasText(domainCodeInput)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "domain or domainCode is required");
        }

        String controlCode = Objects.toString(x.get("controlCode"), "").trim().toUpperCase(Locale.ROOT);
        String title = Objects.toString(x.get("title"), "").trim();
        Integer duplicate = jdbc.queryForObject(
            "select count(*) from control where upper(trim(control_code)) = ?",
            Integer.class,
            controlCode
        );
        if (duplicate != null && duplicate > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Control code " + controlCode + " already exists");
        }

        List<Map<String, Object>> matchedDomains = StringUtils.hasText(domainCodeInput)
            ? jdbc.queryForList("select code, name, lead_role from grc_control_domain where upper(code) = ?", domainCodeInput)
            : jdbc.queryForList("select code, name, lead_role from grc_control_domain where lower(name) = lower(?)", domainInput);

        String resolvedDomainName = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("name"), domainInput)
            : (StringUtils.hasText(domainInput) ? domainInput : domainCodeInput);
        String resolvedDomainCode = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("code"), domainCodeInput)
            : (StringUtils.hasText(domainCodeInput) ? domainCodeInput : null);
        String defaultLeadRole = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("lead_role"), "Enterprise GRC Manager")
            : "Enterprise GRC Manager";

        String description = x.get("description") != null && StringUtils.hasText(x.get("description").toString())
            ? x.get("description").toString().trim()
            : (x.get("controlObjective") != null && StringUtils.hasText(x.get("controlObjective").toString())
                ? x.get("controlObjective").toString().trim()
                : null);
        String controlObjective = x.get("controlObjective") != null && StringUtils.hasText(x.get("controlObjective").toString())
            ? x.get("controlObjective").toString().trim()
            : (description != null ? description : title);
        String controlType = x.get("controlType") != null && StringUtils.hasText(x.get("controlType").toString())
            ? x.get("controlType").toString().trim()
            : "Preventive";
        String reviewFrequency = x.get("reviewFrequency") != null && StringUtils.hasText(x.get("reviewFrequency").toString())
            ? x.get("reviewFrequency").toString().trim()
            : "Quarterly";
        String evidenceExpectations = x.get("evidenceExpectations") != null && StringUtils.hasText(x.get("evidenceExpectations").toString())
            ? x.get("evidenceExpectations").toString().trim()
            : "Signed control execution log and periodic review evidence.";
        String owner = x.get("owner") != null && StringUtils.hasText(x.get("owner").toString())
            ? x.get("owner").toString().trim()
            : defaultLeadRole;
        String criticality = x.get("criticality") != null && StringUtils.hasText(x.get("criticality").toString())
            ? x.get("criticality").toString().trim().toUpperCase(Locale.ROOT)
            : "MEDIUM";
        int riskWeight = switch (criticality) {
            case "CRITICAL" -> 9;
            case "HIGH" -> 7;
            case "LOW" -> 3;
            default -> 5;
        };
        Object rawWeight = x.containsKey("riskWeight") ? x.get("riskWeight") : x.get("risk_weight");
        if (rawWeight != null && StringUtils.hasText(rawWeight.toString())) {
            try {
                double d = Double.parseDouble(rawWeight.toString().trim());
                if (!Double.isFinite(d) || Math.rint(d) != d || d < 1 || d > 10) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "riskWeight must be an integer between 1 and 10");
                }
                riskWeight = (int) d;
            } catch (NumberFormatException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "riskWeight must be an integer between 1 and 10");
            }
        }
        Object shariahVal = x.get("shariahRelevant");
        boolean shariahRelevant = shariahVal instanceof Boolean b
            ? b
            : (shariahVal != null && "true".equalsIgnoreCase(shariahVal.toString().trim()));

        Long id = jdbc.queryForObject(
            """
            insert into control (
                control_code, title, domain, domain_code, control_objective,
                control_type, review_frequency, evidence_expectations,
                shariah_relevant, description, owner, criticality, risk_weight, active
            )
            values (?,?,?,?,?,?,?,?,?,?,?,?,?,true)
            returning id
            """,
            Long.class,
            controlCode,
            title,
            resolvedDomainName,
            resolvedDomainCode,
            controlObjective,
            controlType,
            reviewFrequency,
            evidenceExpectations,
            shariahRelevant,
            description,
            owner,
            criticality,
            riskWeight
        );
        return jdbc.queryForMap("select * from control where id = ?", id);
    }

    @GetMapping("/findings")
    public List<Map<String,Object>> findings(@RequestParam(required=false) String status) {
        List<Map<String,Object>> rows = status == null
            ? jdbc.queryForList("select * from finding order by created_at desc")
            : jdbc.queryForList("select * from finding where status=? order by created_at desc", status);
        List<Map<String,Object>> out = new ArrayList<>(rows.size());
        for (Map<String,Object> r : rows) {
            out.add(normalizeFinding(r));
        }
        return out;
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/findings") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createFinding(@RequestBody Map<String,Object> x) {
        required(x,"findingCode","title","severity");
        Long id=jdbc.queryForObject(
            "insert into finding(finding_code,title,description,severity,root_cause,recommendation,engagement_id,status,owner,due_date,management_response,action_plan,criteria,threat,vulnerability,impact,iso_42001_clauses,nbe_requirements,iso_27001_refs,linked_control_refs) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) returning id",
            Long.class,
            x.get("findingCode"),x.get("title"),x.get("description"),
            Objects.toString(x.get("severity"),"MEDIUM").toUpperCase(Locale.ROOT),
            x.get("rootCause"),x.get("recommendation"),longValue(x.get("engagementId")),
            Objects.toString(x.getOrDefault("status","OPEN"),"OPEN").toUpperCase(Locale.ROOT),
            x.get("owner"),parseDateOrNull(x.get("dueDate")),
            x.get("managementResponse"),x.get("actionPlan"),
            x.get("criteria"),x.get("threat"),x.get("vulnerability"),x.get("impact"),
            toJsonOrNull(x.get("iso42001Clauses")),
            toJsonOrNull(x.get("nbeRequirements")),
            toJsonOrNull(x.get("iso27001Refs")),
            toJsonOrNull(x.get("linkedControlRefs"))
        );
        return normalizeFinding(jdbc.queryForMap("select * from finding where id=?", id));
    }

    @GetMapping("/audit/engagements") public List<Map<String,Object>> engagements(){return jdbc.queryForList("select * from audit_engagement order by start_date desc nulls last, id desc");}
    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/audit/engagements") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createEngagement(@RequestBody Map<String,Object>x){
        required(x,"auditCode","title");
        Long id=jdbc.queryForObject(
            "insert into audit_engagement(audit_code,title,audit_type,entity_name,risk_rating,scope,objectives,audit_program,lead_auditor,start_date,end_date,status,overall_rating) values (?,?,?,?,?,?,?,?,?,?,?,?,?) returning id",
            Long.class,
            x.get("auditCode"),x.get("title"),x.get("auditType"),x.get("entityName"),
            Objects.toString(x.getOrDefault("riskRating","MEDIUM"),"MEDIUM").toUpperCase(Locale.ROOT),
            x.get("scope"),x.get("objectives"),x.get("auditProgram"),
            x.get("leadAuditor"),parseDateOrNull(x.get("startDate")),parseDateOrNull(x.get("endDate")),
            Objects.toString(x.getOrDefault("status","PLANNED"),"PLANNED").toUpperCase(Locale.ROOT),
            Objects.toString(x.getOrDefault("overallRating","UNRATED"),"UNRATED").toUpperCase(Locale.ROOT)
        );
        return jdbc.queryForMap("select * from audit_engagement where id=?",id);
    }

    @GetMapping("/obligations")
    public List<Map<String,Object>> obligations() {
        return jdbc.queryForList("select * from obligation order by effective_date desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/obligations")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createObligation(@RequestBody Map<String,Object> x) {
        required(x, "title");
        String status = Objects.toString(x.getOrDefault("complianceStatus", x.getOrDefault("status", "NOT_ASSESSED")), "NOT_ASSESSED").toUpperCase(Locale.ROOT);
        Long id = jdbc.queryForObject(
            """
            insert into obligation(reference_code, title, source, framework_code, jurisdiction, effective_date, due_date, owner, status, compliance_status, linked_control_code, assessment_notes, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            x.get("referenceCode"),
            x.get("title"),
            x.get("source"),
            x.get("frameworkCode"),
            x.getOrDefault("jurisdiction", "Ethiopia — NBE"),
            parseDateOrNull(x.get("effectiveDate")),
            parseDateOrNull(x.get("dueDate")),
            x.get("owner"),
            status,
            status,
            x.get("linkedControlCode"),
            x.get("assessmentNotes")
        );
        return jdbc.queryForMap("select * from obligation where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/obligations/{id}")
    public Map<String,Object> updateObligation(@PathVariable long id, @RequestBody Map<String,Object> x) {
        exists("obligation", id);
        String nextStatus = x.get("complianceStatus") != null
            ? Objects.toString(x.get("complianceStatus")).toUpperCase(Locale.ROOT)
            : (x.get("status") != null ? Objects.toString(x.get("status")).toUpperCase(Locale.ROOT) : null);
        jdbc.update(
            """
            update obligation set
              reference_code = coalesce(?, reference_code),
              title = coalesce(?, title),
              source = coalesce(?, source),
              framework_code = coalesce(?, framework_code),
              jurisdiction = coalesce(?, jurisdiction),
              effective_date = coalesce(?, effective_date),
              due_date = coalesce(?, due_date),
              owner = coalesce(?, owner),
              status = coalesce(?, status),
              compliance_status = coalesce(?, compliance_status),
              linked_control_code = coalesce(?, linked_control_code),
              assessment_notes = coalesce(?, assessment_notes),
              updated_at = now()
            where id = ?
            """,
            x.get("referenceCode"),
            x.get("title"),
            x.get("source"),
            x.get("frameworkCode"),
            x.get("jurisdiction"),
            parseDateOrNull(x.get("effectiveDate")),
            parseDateOrNull(x.get("dueDate")),
            x.get("owner"),
            nextStatus,
            nextStatus,
            x.get("linkedControlCode"),
            x.get("assessmentNotes"),
            id
        );
        return jdbc.queryForMap("select * from obligation where id=?", id);
    }

    @GetMapping("/vendors")
    public List<Map<String,Object>> vendors() {
        return jdbc.queryForList("select * from vendor order by name asc, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/vendors")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createVendor(@RequestBody Map<String,Object> x) {
        required(x, "vendorCode", "name");
        String code = Objects.toString(x.get("vendorCode"), "").trim().toUpperCase(Locale.ROOT);
        Integer dup = jdbc.queryForObject("select count(*) from vendor where upper(vendor_code)=?", Integer.class, code);
        if (dup != null && dup > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vendor code " + code + " already exists");
        }
        Long id = jdbc.queryForObject(
            """
            insert into vendor(vendor_code, name, service_category, criticality, owner, status, api_integration, shariah_compliant, tls_cert_expiry, sla_status, last_assessment_date, next_review_date, risk_score, exit_plan_status, assessment_notes, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            x.get("name"),
            x.get("serviceCategory"),
            Objects.toString(x.getOrDefault("criticality", "HIGH"), "HIGH").toUpperCase(Locale.ROOT),
            x.get("owner"),
            Objects.toString(x.getOrDefault("status", "ACTIVE"), "ACTIVE").toUpperCase(Locale.ROOT),
            x.get("apiIntegration"),
            boolOrDefault(x.get("shariahCompliant"), true),
            parseDateOrNull(x.get("tlsCertExpiry")),
            Objects.toString(x.getOrDefault("slaStatus", "MEETING_SLA"), "MEETING_SLA").toUpperCase(Locale.ROOT),
            parseDateOrNull(x.get("lastAssessmentDate")),
            parseDateOrNull(x.get("nextReviewDate")),
            integerOrDefault(x.get("riskScore"), 8),
            Objects.toString(x.getOrDefault("exitPlanStatus", "DOCUMENTED"), "DOCUMENTED").toUpperCase(Locale.ROOT),
            x.get("assessmentNotes")
        );
        return jdbc.queryForMap("select * from vendor where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/vendors/{id}")
    public Map<String,Object> updateVendor(@PathVariable long id, @RequestBody Map<String,Object> x) {
        exists("vendor", id);
        jdbc.update(
            """
            update vendor set
              name = coalesce(?, name),
              service_category = coalesce(?, service_category),
              criticality = coalesce(?, criticality),
              owner = coalesce(?, owner),
              status = coalesce(?, status),
              api_integration = coalesce(?, api_integration),
              shariah_compliant = coalesce(?, shariah_compliant),
              tls_cert_expiry = coalesce(?, tls_cert_expiry),
              sla_status = coalesce(?, sla_status),
              last_assessment_date = coalesce(?, last_assessment_date),
              next_review_date = coalesce(?, next_review_date),
              risk_score = coalesce(?, risk_score),
              exit_plan_status = coalesce(?, exit_plan_status),
              assessment_notes = coalesce(?, assessment_notes),
              updated_at = now()
            where id = ?
            """,
            x.get("name"),
            x.get("serviceCategory"),
            x.get("criticality") != null ? Objects.toString(x.get("criticality")).toUpperCase(Locale.ROOT) : null,
            x.get("owner"),
            x.get("status") != null ? Objects.toString(x.get("status")).toUpperCase(Locale.ROOT) : null,
            x.get("apiIntegration"),
            x.get("shariahCompliant") instanceof Boolean b ? b : null,
            parseDateOrNull(x.get("tlsCertExpiry")),
            x.get("slaStatus") != null ? Objects.toString(x.get("slaStatus")).toUpperCase(Locale.ROOT) : null,
            parseDateOrNull(x.get("lastAssessmentDate")),
            parseDateOrNull(x.get("nextReviewDate")),
            integer(x.get("riskScore")),
            x.get("exitPlanStatus") != null ? Objects.toString(x.get("exitPlanStatus")).toUpperCase(Locale.ROOT) : null,
            x.get("assessmentNotes"),
            id
        );
        return jdbc.queryForMap("select * from vendor where id=?", id);
    }

    private static final Set<String> ALLOWED_TABLES = Set.of("risk","control","finding","audit_engagement","obligation","vendor");

    private void exists(String table,long id){
        if(!ALLOWED_TABLES.contains(table))throw new IllegalArgumentException("Invalid table");
        Integer n=jdbc.queryForObject("select count(*) from "+table+" where id=?",Integer.class,id);
        if(n==null||n==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    private Map<String,Object> normalizeFinding(Map<String,Object> row){
        Map<String,Object> m=new LinkedHashMap<>(row);
        for(String col:List.of("iso_42001_clauses","nbe_requirements","iso_27001_refs","linked_control_refs")){
            Object val=m.get(col);
            if(val instanceof String s && StringUtils.hasText(s)){
                try{
                    m.put(col,mapper.readValue(s,List.class));
                }catch(Exception ignored){
                    m.put(col,null);
                }
            }else if(!(val instanceof List)){
                m.put(col,null);
            }
        }
        return m;
    }
    private String toJsonOrNull(Object val){
        if(val==null)return null;
        try{return mapper.writeValueAsString(val);}catch(Exception e){return null;}
    }
    private static void required(Map<String,Object>x,String...keys){for(String k:keys)if(!StringUtils.hasText(Objects.toString(x.get(k),"")))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,k+" is required");}
    private static Integer integer(Object x){try{return x==null||x.toString().isBlank()?null:Integer.valueOf(x.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expected integer value");}}
    private static int integerOrDefault(Object x,int def){Integer v=integer(x);return v!=null?v:def;}
    private static boolean boolOrDefault(Object x,boolean def){if(x instanceof Boolean b)return b;if(x==null)return def;String s=x.toString().trim();return s.isEmpty()?def:"true".equalsIgnoreCase(s);}
    private static Long longValue(Object x){try{return x==null||x.toString().isBlank()?null:Long.valueOf(x.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expected numeric ID");}}
    private static LocalDate parseDateOrNull(Object x){try{if(x==null)return null;String s=x.toString().trim();return s.isEmpty()?null:LocalDate.parse(s.substring(0,Math.min(10,s.length())));}catch(Exception e){return null;}}
}
