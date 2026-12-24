package com.hijra.grc.api;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/cyber-landscape")
public class CyberLandscapeController {
    private static final Set<String> VALID_PILLARS = Set.of(
        "GRC", "DEFENSE", "OFFENSE", "ARCHITECTURE", "RESILIENCE"
    );
    private static final Set<String> VALID_STATUSES = Set.of(
        "IMPLEMENTED", "IN_PROGRESS", "PLANNED", "AT_RISK", "NOT_STARTED"
    );
    private static final Set<String> VALID_PRIORITIES = Set.of(
        "CRITICAL", "HIGH", "MEDIUM", "LOW"
    );

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public CyberLandscapeController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public Map<String, Object> getLandscape() {
        List<Map<String, Object>> capabilities = new ArrayList<>();
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                "select id, code, pillar_id, subdomain, name, description, status, maturity_level, " +
                "coverage_pct, priority, owner, target_date, last_assessed, evidence_ref, frameworks, " +
                "linked_module, notes, is_custom, updated_by, updated_at " +
                "from cyber_landscape_capability order by pillar_id, code"
            );
            for (Map<String, Object> r : rows) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("id", r.get("id"));
                item.put("code", r.get("code"));
                item.put("pillarId", r.get("pillar_id"));
                item.put("subdomain", r.get("subdomain"));
                item.put("name", r.get("name"));
                item.put("description", r.getOrDefault("description", ""));
                item.put("status", r.get("status"));
                item.put("maturityLevel", r.get("maturity_level"));
                item.put("coveragePct", r.get("coverage_pct"));
                item.put("priority", r.get("priority"));
                item.put("owner", r.getOrDefault("owner", ""));
                item.put("targetDate", r.get("target_date") != null ? String.valueOf(r.get("target_date")) : "");
                item.put("lastAssessed", r.get("last_assessed") != null ? String.valueOf(r.get("last_assessed")) : "");
                item.put("evidenceRef", r.getOrDefault("evidence_ref", ""));
                item.put("linkedModule", r.get("linked_module"));
                item.put("notes", r.getOrDefault("notes", ""));
                item.put("isCustom", Boolean.TRUE.equals(r.get("is_custom")));
                try {
                    List<String> fws = objectMapper.readValue(
                        String.valueOf(r.get("frameworks")), new TypeReference<>() {}
                    );
                    item.put("frameworks", fws);
                } catch (Exception e) {
                    item.put("frameworks", List.of());
                }
                capabilities.add(item);
            }
        } catch (Exception ignored) {
        }

        int total = capabilities.size();
        int avgCov = total == 0 ? 0 : (int) Math.round(
            capabilities.stream().mapToInt(c -> ((Number) c.get("coveragePct")).intValue()).average().orElse(0)
        );
        double avgMat = total == 0 ? 0.0 : Math.round(
            capabilities.stream().mapToInt(c -> ((Number) c.get("maturityLevel")).intValue()).average().orElse(0) * 100.0
        ) / 100.0;

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalCapabilities", total);
        summary.put("overallCoveragePct", avgCov);
        summary.put("overallMaturity", avgMat);
        summary.put("implementedCount", capabilities.stream().filter(c -> "IMPLEMENTED".equals(c.get("status"))).count());
        summary.put("inProgressCount", capabilities.stream().filter(c -> "IN_PROGRESS".equals(c.get("status"))).count());
        summary.put("plannedCount", capabilities.stream().filter(c -> "PLANNED".equals(c.get("status"))).count());
        summary.put("atRiskCount", capabilities.stream().filter(c -> "AT_RISK".equals(c.get("status"))).count());
        summary.put("notStartedCount", capabilities.stream().filter(c -> "NOT_STARTED".equals(c.get("status"))).count());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("edition", "2027 EDITION");
        resp.put("summary", summary);
        resp.put("capabilities", capabilities);
        return resp;
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping
    public Map<String, Object> createCapability(@RequestBody Map<String, Object> body, Authentication auth) {
        String name = String.valueOf(body.getOrDefault("name", "")).trim();
        String pillarId = String.valueOf(body.getOrDefault("pillarId", "")).trim().toUpperCase();
        if (name.isEmpty() || !VALID_PILLARS.contains(pillarId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid name and pillarId are required");
        }
        String subdomain = String.valueOf(body.getOrDefault("subdomain", "General")).trim();
        String status = String.valueOf(body.getOrDefault("status", "PLANNED")).toUpperCase();
        if (!VALID_STATUSES.contains(status)) status = "PLANNED";
        String priority = String.valueOf(body.getOrDefault("priority", "MEDIUM")).toUpperCase();
        if (!VALID_PRIORITIES.contains(priority)) priority = "MEDIUM";
        int maturity = body.get("maturityLevel") instanceof Number n ? Math.max(1, Math.min(5, n.intValue())) : 2;
        int coverage = body.get("coveragePct") instanceof Number n ? Math.max(0, Math.min(100, n.intValue())) : 25;
        String code = String.valueOf(body.getOrDefault("code", "")).trim();
        if (code.isEmpty()) {
            code = "CYB-" + pillarId.substring(0, 3) + "-" + System.currentTimeMillis() % 10000;
        }
        try {
            String fwJson = objectMapper.writeValueAsString(
                body.get("frameworks") instanceof List<?> list ? list : List.of("NIST CSF 2.0")
            );
            String actor = auth != null ? auth.getName() : "admin";
            String today = LocalDate.now().toString();
            String targetDate = String.valueOf(body.getOrDefault("targetDate", "2027-09-30"));
            Long id = jdbc.queryForObject(
                "insert into cyber_landscape_capability " +
                "(code, pillar_id, subdomain, name, description, status, maturity_level, coverage_pct, priority, " +
                "owner, target_date, last_assessed, evidence_ref, frameworks, linked_module, notes, is_custom, updated_by) " +
                "values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, nullif(?, '')::date, ?::date, ?, ?::jsonb, ?, ?, true, ?) returning id",
                Long.class,
                code, pillarId, subdomain, name,
                String.valueOf(body.getOrDefault("description", "")),
                status, maturity, coverage, priority,
                String.valueOf(body.getOrDefault("owner", "Chief Information Security Officer")),
                targetDate, today,
                String.valueOf(body.getOrDefault("evidenceRef", "")),
                fwJson,
                body.get("linkedModule") != null ? String.valueOf(body.get("linkedModule")) : null,
                String.valueOf(body.getOrDefault("notes", "")),
                actor
            );
            return Map.of("item", Map.of("id", id, "code", code, "pillarId", pillarId, "name", name, "status", status));
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to persist capability");
        }
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/batch")
    public Map<String, Object> batchUpdate(@RequestBody Map<String, Object> body, Authentication auth) {
        if (!(body.get("ids") instanceof List<?> rawIds) || rawIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "At least one capability ID is required");
        }
        String status = body.get("status") != null ? String.valueOf(body.get("status")).toUpperCase() : null;
        String priority = body.get("priority") != null ? String.valueOf(body.get("priority")).toUpperCase() : null;
        if (status != null && !VALID_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (priority != null && !VALID_PRIORITIES.contains(priority)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid priority");
        }
        if (status == null && priority == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide status or priority to update");
        }
        String actor = auth != null ? auth.getName() : "admin";
        int updated = 0;
        for (Object rawId : rawIds) {
            if (!(rawId instanceof Number n)) continue;
            long id = n.longValue();
            if (status != null && priority != null) {
                updated += jdbc.update(
                    "update cyber_landscape_capability set status = ?, priority = ?, last_assessed = current_date, updated_by = ?, updated_at = now() where id = ?",
                    status, priority, actor, id
                );
            } else if (status != null) {
                updated += jdbc.update(
                    "update cyber_landscape_capability set status = ?, last_assessed = current_date, updated_by = ?, updated_at = now() where id = ?",
                    status, actor, id
                );
            } else {
                updated += jdbc.update(
                    "update cyber_landscape_capability set priority = ?, last_assessed = current_date, updated_by = ?, updated_at = now() where id = ?",
                    priority, actor, id
                );
            }
        }
        return Map.of("updatedCount", updated);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/{id}")
    public Map<String, Object> updateCapability(
        @PathVariable Long id,
        @RequestBody Map<String, Object> patch,
        Authentication auth
    ) {
        String actor = auth != null ? auth.getName() : "admin";
        String status = patch.get("status") != null ? String.valueOf(patch.get("status")).toUpperCase() : null;
        String priority = patch.get("priority") != null ? String.valueOf(patch.get("priority")).toUpperCase() : null;
        Integer maturity = patch.get("maturityLevel") instanceof Number n ? Math.max(1, Math.min(5, n.intValue())) : null;
        Integer coverage = patch.get("coveragePct") instanceof Number n ? Math.max(0, Math.min(100, n.intValue())) : null;
        if (status != null && !VALID_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (priority != null && !VALID_PRIORITIES.contains(priority)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid priority");
        }
        int updated = jdbc.update(
            "update cyber_landscape_capability set " +
            "status = coalesce(?, status), " +
            "priority = coalesce(?, priority), " +
            "maturity_level = coalesce(?, maturity_level), " +
            "coverage_pct = coalesce(?, coverage_pct), " +
            "owner = coalesce(?, owner), " +
            "evidence_ref = coalesce(?, evidence_ref), " +
            "notes = coalesce(?, notes), " +
            "last_assessed = current_date, updated_by = ?, updated_at = now() where id = ?",
            status, priority, maturity, coverage,
            patch.get("owner") != null ? String.valueOf(patch.get("owner")) : null,
            patch.get("evidenceRef") != null ? String.valueOf(patch.get("evidenceRef")) : null,
            patch.get("notes") != null ? String.valueOf(patch.get("notes")) : null,
            actor, id
        );
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Capability not found");
        }
        return Map.of("updated", true, "id", id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @DeleteMapping("/{id}")
    public Map<String, Object> deleteCapability(@PathVariable Long id) {
        int deleted = jdbc.update("delete from cyber_landscape_capability where id = ?", id);
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Capability not found");
        }
        return Map.of("deleted", true, "id", id);
    }
}
