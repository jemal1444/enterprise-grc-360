package com.hijra.grc.api;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/it-grc")
public class ItGrcController {
    private static final Set<String> VALID_COLLECTIONS = Set.of(
        "govDecisions", "itProjects", "itRcsa", "controlTests", "ismsSoa",
        "itFrameworks", "vulnerabilities", "socAlerts", "networkRules",
        "dcDbAssurance", "itAssets", "itServices", "digitalApis",
        "bcpDrPlans", "resilienceMetrics"
    );

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ItGrcController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public Map<String, Object> getSnapshot() {
        Map<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>();
        for (String col : VALID_COLLECTIONS) {
            grouped.put(col, new ArrayList<>());
        }
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                "select id, collection_key, payload from it_grc_record order by updated_at desc, id desc"
            );
            for (Map<String, Object> row : rows) {
                String col = String.valueOf(row.get("collection_key"));
                if (!grouped.containsKey(col)) continue;
                try {
                    Map<String, Object> item = objectMapper.readValue(
                        String.valueOf(row.get("payload")), new TypeReference<>() {}
                    );
                    item.put("id", row.get("id"));
                    grouped.get(col).add(item);
                } catch (Exception ignored) {
                }
            }
        } catch (Exception ignored) {
        }
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("itGrc", grouped);
        return resp;
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping
    public Map<String, Object> createRecord(@RequestBody Map<String, Object> body, Authentication auth) {
        String col = String.valueOf(body.getOrDefault("collection", ""));
        if (!VALID_COLLECTIONS.contains(col) || !(body.get("record") instanceof Map<?, ?> rec)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid collection and record are required");
        }
        try {
            String json = objectMapper.writeValueAsString(rec);
            String code = rec.get("code") != null ? String.valueOf(rec.get("code"))
                : rec.get("cveId") != null ? String.valueOf(rec.get("cveId"))
                : rec.get("ruleId") != null ? String.valueOf(rec.get("ruleId")) : "";
            String title = rec.get("title") != null ? String.valueOf(rec.get("title"))
                : rec.get("name") != null ? String.valueOf(rec.get("name")) : col;
            Long id = jdbc.queryForObject(
                "insert into it_grc_record(collection_key, record_code, title, payload, created_by) values (?, ?, ?, ?::jsonb, ?) returning id",
                Long.class, col, code, title, json, auth != null ? auth.getName() : "admin"
            );
            Map<String, Object> created = new LinkedHashMap<>();
            rec.forEach((k, v) -> created.put(String.valueOf(k), v));
            created.put("id", id);
            return Map.of("collection", col, "item", created);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to persist IT GRC record");
        }
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/{collection}/{id}")
    public Map<String, Object> updateRecord(
        @PathVariable String collection,
        @PathVariable Long id,
        @RequestBody Map<String, Object> patch
    ) {
        if (!VALID_COLLECTIONS.contains(collection)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid collection");
        }
        List<Map<String, Object>> rows = jdbc.queryForList(
            "select payload from it_grc_record where id = ? and collection_key = ?", id, collection
        );
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found");
        }
        try {
            Map<String, Object> existing = objectMapper.readValue(
                String.valueOf(rows.get(0).get("payload")), new TypeReference<>() {}
            );
            existing.putAll(patch);
            existing.put("id", id);
            String json = objectMapper.writeValueAsString(existing);
            jdbc.update(
                "update it_grc_record set payload = ?::jsonb, updated_at = now() where id = ? and collection_key = ?",
                json, id, collection
            );
            return Map.of("collection", collection, "item", existing);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to update IT GRC record");
        }
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @DeleteMapping("/{collection}/{id}")
    public Map<String, Object> deleteRecord(@PathVariable String collection, @PathVariable Long id) {
        if (!VALID_COLLECTIONS.contains(collection)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid collection");
        }
        int deleted = jdbc.update(
            "delete from it_grc_record where id = ? and collection_key = ?", id, collection
        );
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found");
        }
        return Map.of("deleted", true, "id", id);
    }
}
