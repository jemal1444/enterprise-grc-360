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
@RequestMapping("/approvals")
public class ApprovalController {
    private static final Set<String> VALID_ENTITY_TYPES = Set.of(
        "CONTROL", "RISK", "POLICY", "MAPPING", "FINDING", "NBE_REQUIREMENT"
    );
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public ApprovalController(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(required = false, defaultValue = "ALL") String status) {
        List<Map<String, Object>> items;
        if ("ALL".equalsIgnoreCase(status) || !StringUtils.hasText(status)) {
            items = jdbc.queryForList("select * from approval_request order by created_at desc, id desc");
        } else {
            items = jdbc.queryForList(
                "select * from approval_request where upper(status) = upper(?) order by created_at desc, id desc",
                status.trim()
            );
        }
        Long pendingCount = jdbc.queryForObject(
            "select count(*) from approval_request where status = 'PENDING'",
            Long.class
        );
        return Map.of("items", items, "pendingCount", pendingCount == null ? 0L : pendingCount);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> submit(@RequestBody Map<String, Object> body, Authentication auth) {
        String entityType = Objects.toString(body.get("entityType"), "").trim().toUpperCase(Locale.ROOT);
        if (!VALID_ENTITY_TYPES.contains(entityType)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "entityType must be CONTROL, RISK, POLICY, MAPPING, FINDING, or NBE_REQUIREMENT"
            );
        }
        long entityId;
        Object eidObj = body.get("entityId");
        if (eidObj instanceof Number n) {
            entityId = n.longValue();
        } else {
            try {
                entityId = Long.parseLong(Objects.toString(eidObj, "").trim());
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "entityId must be a valid number");
            }
        }
        String entityTitle = Objects.toString(body.get("entityTitle"), "").trim();
        String actionSummary = Objects.toString(body.get("actionSummary"), "").trim();
        if (!StringUtils.hasText(entityTitle) || !StringUtils.hasText(actionSummary)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "entityTitle and actionSummary are required");
        }
        String entityCode = Objects.toString(body.get("entityCode"), entityType + "-" + entityId).trim();
        String proposedChange = Objects.toString(body.get("proposedChange"), actionSummary).trim();
        String payloadJson = null;
        if (body.get("proposedPayload") instanceof Map<?, ?>) {
            try {
                payloadJson = mapper.writeValueAsString(body.get("proposedPayload"));
            } catch (Exception ignored) {
            }
        }
        String dueDateStr = Objects.toString(body.get("dueDate"), "").trim();
        LocalDate dueDate = StringUtils.hasText(dueDateStr) ? LocalDate.parse(dueDateStr) : null;

        String maker = auth != null ? auth.getName() : "system";
        String makerRole = resolveRole(auth);

        Long id = jdbc.queryForObject(
            """
            insert into approval_request
              (entity_type, entity_id, entity_code, entity_title, action_summary, proposed_change, proposed_payload, maker_username, maker_role, status, due_date)
            values (?,?,?,?,?,?,?::jsonb,?,?, 'PENDING', ?)
            returning id
            """,
            Long.class,
            entityType, entityId, entityCode, entityTitle, actionSummary, proposedChange, payloadJson, maker, makerRole, dueDate
        );
        return jdbc.queryForMap("select * from approval_request where id = ?", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/{id}/decision")
    public Map<String, Object> decide(
        @PathVariable long id,
        @RequestBody Map<String, Object> body,
        Authentication auth
    ) {
        List<Map<String, Object>> found = jdbc.queryForList("select * from approval_request where id = ?", id);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Approval request not found");
        }
        Map<String, Object> item = found.get(0);
        String currentStatus = Objects.toString(item.get("status"), "");
        if (!"PENDING".equalsIgnoreCase(currentStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Request already decided (" + currentStatus + ")");
        }
        String checker = auth != null ? auth.getName() : "checker";
        String maker = Objects.toString(item.get("maker_username"), "");
        if (maker.equalsIgnoreCase(checker)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Maker cannot approve or reject their own request");
        }
        String decision = Objects.toString(body.get("decision"), "").trim().toUpperCase(Locale.ROOT);
        if (!"APPROVED".equals(decision) && !"REJECTED".equals(decision)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "decision must be APPROVED or REJECTED");
        }
        String comment = Objects.toString(body.get("comment"), "").trim();
        if ("REJECTED".equals(decision) && !StringUtils.hasText(comment)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reviewer comment is required when rejecting a request");
        }
        String finalComment = StringUtils.hasText(comment) ? comment : "Approved under Maker/Checker review.";
        String checkerRole = resolveRole(auth);

        jdbc.update(
            """
            update approval_request
               set status = ?, checker_username = ?, checker_role = ?, checker_comment = ?, decided_at = now()
             where id = ?
            """,
            decision, checker, checkerRole, finalComment, id
        );

        boolean synced = syncSourceRecord(item, decision, checker, finalComment);
        Map<String, Object> out = new LinkedHashMap<>(jdbc.queryForMap("select * from approval_request where id = ?", id));
        out.put("synced_to_source", synced);
        return out;
    }

    @SuppressWarnings("unchecked")
    private boolean syncSourceRecord(Map<String, Object> item, String decision, String checker, String comment) {
        String entityType = Objects.toString(item.get("entity_type"), "").toUpperCase(Locale.ROOT);
        long entityId = item.get("entity_id") instanceof Number n ? n.longValue() : -1;
        if (entityId < 0) return false;

        Map<String, Object> payload = null;
        Object rawPayload = item.get("proposed_payload");
        if (rawPayload instanceof Map<?, ?> m) {
            payload = (Map<String, Object>) m;
        } else if (rawPayload instanceof String s && StringUtils.hasText(s)) {
            try {
                payload = mapper.readValue(s, Map.class);
            } catch (Exception ignored) {
            }
        }

        try {
            if ("APPROVED".equals(decision) && payload != null) {
                if ("RISK".equals(entityType)) {
                    int updated = jdbc.update(
                        "update risk set status=coalesce(?,status), residual_likelihood=coalesce(?,residual_likelihood), residual_impact=coalesce(?,residual_impact), treatment=coalesce(?,treatment) where id=?",
                        strOrNull(payload.get("status")),
                        intOrNull(payload.get("residualLikelihood")),
                        intOrNull(payload.get("residualImpact")),
                        strOrNull(payload.get("treatment")),
                        entityId
                    );
                    return updated > 0;
                } else if ("CONTROL".equals(entityType)) {
                    int updated = jdbc.update(
                        "update control set risk_weight=coalesce(?,risk_weight), criticality=coalesce(?,criticality), owner=coalesce(?,owner) where id=?",
                        intOrNull(payload.get("riskWeight")),
                        strOrNull(payload.get("criticality")),
                        strOrNull(payload.get("owner")),
                        entityId
                    );
                    return updated > 0;
                } else if ("POLICY".equals(entityType)) {
                    int updated = jdbc.update(
                        "update policy set status=coalesce(?,status), version=coalesce(?,version), review_date=coalesce(?,review_date) where id=?",
                        strOrNull(payload.get("status")),
                        strOrNull(payload.get("version")),
                        dateOrNull(payload.get("reviewDate")),
                        entityId
                    );
                    return updated > 0;
                } else if ("FINDING".equals(entityType)) {
                    String verificationStatus = strOrNull(payload.get("verificationStatus"));
                    int updated = jdbc.update(
                        "update finding set status=coalesce(?,status), verification_status=coalesce(?,verification_status), verified_by=case when ? is not null then ? else verified_by end where id=?",
                        strOrNull(payload.get("status")),
                        verificationStatus,
                        verificationStatus,
                        checker,
                        entityId
                    );
                    return updated > 0;
                } else if ("NBE_REQUIREMENT".equals(entityType)) {
                    int updated = jdbc.update(
                        "update nbe_requirement set compliance_status=coalesce(?,compliance_status), attestation_status=coalesce(?,attestation_status) where id=?",
                        strOrNull(payload.get("complianceStatus")),
                        strOrNull(payload.get("attestationStatus")),
                        entityId
                    );
                    return updated > 0;
                }
            }
            if ("MAPPING".equals(entityType)) {
                int updated = jdbc.update(
                    "update framework_control_mapping set mapping_status=?, checker_username=?, checker_notes=?, checked_at=now() where id=? and mapping_status='PENDING_APPROVAL'",
                    decision, checker, comment, entityId
                );
                return updated > 0;
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    private static String strOrNull(Object v) {
        if (v == null) return null;
        String s = v.toString().trim();
        return s.isEmpty() ? null : s.toUpperCase(Locale.ROOT);
    }

    private static Integer intOrNull(Object v) {
        if (v instanceof Number n) return n.intValue();
        try {
            return v == null ? null : Integer.parseInt(v.toString().trim());
        } catch (Exception ignored) {
            return null;
        }
    }

    private static LocalDate dateOrNull(Object v) {
        if (v == null) return null;
        String s = v.toString().trim();
        if (s.length() < 10) return null;
        try {
            return LocalDate.parse(s.substring(0, 10));
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String resolveRole(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return "GRC_ADMIN";
        return auth.getAuthorities().stream()
            .map(a -> a.getAuthority().replace("ROLE_", ""))
            .findFirst()
            .orElse("GRC_ADMIN");
    }
}
