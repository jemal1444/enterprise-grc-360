package com.hijra.grc.api;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/search")
public class SearchController {
    private final JdbcTemplate jdbc;

    public SearchController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public Map<String, Object> search(
        @RequestParam(required = false, defaultValue = "") String q,
        @RequestParam(required = false, defaultValue = "24") int limit
    ) {
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        int boundedLimit = Math.min(50, Math.max(5, limit));
        List<Map<String, Object>> results = new ArrayList<>();

        for (Map<String, Object> r : safeQuery("select id, risk_code, title, category, owner, description, coalesce(status, 'OPEN') as status from risk")) {
            if (matches(query, r.get("risk_code"), r.get("title"), r.get("category"), r.get("owner"), r.get("description"))) {
                results.add(item(
                    "risk-" + r.get("id"),
                    "RISK",
                    str(r.get("risk_code")),
                    str(r.get("title")),
                    strOr(r.get("category"), "Enterprise") + " · Owner: " + strOr(r.get("owner"), "Unassigned"),
                    strOr(r.get("status"), "OPEN"),
                    "Enterprise Risk",
                    null
                ));
            }
        }

        for (Map<String, Object> c : safeQuery("select id, control_code, title, domain, owner, control_objective, coalesce(criticality, 'MEDIUM') as criticality, risk_weight from control where coalesce(active, true) = true")) {
            if (matches(query, c.get("control_code"), c.get("title"), c.get("domain"), c.get("owner"), c.get("control_objective"))) {
                results.add(item(
                    "ctrl-" + c.get("id"),
                    "CONTROL",
                    str(c.get("control_code")),
                    str(c.get("title")),
                    strOr(c.get("domain"), "Control") + " · Weight " + strOr(c.get("risk_weight"), "5") + "/10 · " + strOr(c.get("owner"), "Unassigned"),
                    strOr(c.get("criticality"), "MEDIUM"),
                    "Control Management",
                    "/grc-catalog"
                ));
            }
        }

        for (Map<String, Object> f : safeQuery("select id, finding_code, title, severity, owner, description, coalesce(status, 'OPEN') as status from finding")) {
            if (matches(query, f.get("finding_code"), f.get("title"), f.get("owner"), f.get("severity"), f.get("description"))) {
                results.add(item(
                    "finding-" + f.get("id"),
                    "FINDING",
                    str(f.get("finding_code")),
                    str(f.get("title")),
                    strOr(f.get("severity"), "MEDIUM") + " severity · Owner: " + strOr(f.get("owner"), "Unassigned"),
                    strOr(f.get("status"), "OPEN"),
                    "Audit Findings",
                    null
                ));
            }
        }

        for (Map<String, Object> p : safeQuery("select id, policy_code, title, category, owner, coalesce(status, 'ACTIVE') as status from policy")) {
            if (matches(query, p.get("policy_code"), p.get("title"), p.get("category"), p.get("owner"), p.get("status"))) {
                results.add(item(
                    "policy-" + p.get("id"),
                    "POLICY",
                    strOr(p.get("policy_code"), "POL-" + p.get("id")),
                    str(p.get("title")),
                    strOr(p.get("category"), "Policy") + " · Owner: " + strOr(p.get("owner"), "Unassigned"),
                    strOr(p.get("status"), "ACTIVE"),
                    "Policy Management",
                    null
                ));
            }
        }

        for (Map<String, Object> o : safeQuery("select id, reference_code, title, source, owner, coalesce(status, 'NOT_ASSESSED') as status from obligation")) {
            if (matches(query, o.get("reference_code"), o.get("title"), o.get("source"), o.get("owner"))) {
                results.add(item(
                    "obl-" + o.get("id"),
                    "OBLIGATION",
                    strOr(o.get("reference_code"), "OBL-" + o.get("id")),
                    str(o.get("title")),
                    strOr(o.get("source"), "Regulatory") + " · Owner: " + strOr(o.get("owner"), "Unassigned"),
                    strOr(o.get("status"), "NOT_ASSESSED"),
                    "Compliance",
                    null
                ));
            }
        }

        for (Map<String, Object> a : safeQuery("select id, entity_type, entity_code, entity_title, action_summary, maker_username, coalesce(status, 'PENDING') as status from approval_request")) {
            if (matches(query, a.get("entity_code"), a.get("entity_title"), a.get("action_summary"), a.get("maker_username"))) {
                results.add(item(
                    "approval-" + a.get("id"),
                    "APPROVAL",
                    str(a.get("entity_code")),
                    str(a.get("action_summary")),
                    strOr(a.get("entity_type"), "ITEM") + " · Maker: " + strOr(a.get("maker_username"), "system"),
                    strOr(a.get("status"), "PENDING"),
                    "__APPROVALS__",
                    null
                ));
            }
        }

        if (StringUtils.hasText(query)) {
            results.sort((a, b) -> {
                int aCode = str(a.get("code")).toLowerCase(Locale.ROOT).startsWith(query) ? 0 : 1;
                int bCode = str(b.get("code")).toLowerCase(Locale.ROOT).startsWith(query) ? 0 : 1;
                if (aCode != bCode) return Integer.compare(aCode, bCode);
                int aTitle = str(a.get("title")).toLowerCase(Locale.ROOT).startsWith(query) ? 0 : 1;
                int bTitle = str(b.get("title")).toLowerCase(Locale.ROOT).startsWith(query) ? 0 : 1;
                return Integer.compare(aTitle, bTitle);
            });
        }

        List<Map<String, Object>> sliced = results.size() > boundedLimit
            ? new ArrayList<>(results.subList(0, boundedLimit))
            : results;

        return Map.of(
            "query", query,
            "total", results.size(),
            "items", sliced
        );
    }

    private List<Map<String, Object>> safeQuery(String sql) {
        try {
            return jdbc.queryForList(sql);
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private static Map<String, Object> item(
        String id,
        String entityType,
        String code,
        String title,
        String subtitle,
        String status,
        String targetModule,
        String href
    ) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("entityType", entityType);
        m.put("code", code);
        m.put("title", title);
        m.put("subtitle", subtitle);
        m.put("status", status);
        m.put("targetModule", targetModule);
        if (href != null) m.put("href", href);
        return m;
    }

    private static boolean matches(String query, Object... fields) {
        if (!StringUtils.hasText(query)) return true;
        for (Object f : fields) {
            if (f != null && f.toString().toLowerCase(Locale.ROOT).contains(query)) return true;
        }
        return false;
    }

    private static String str(Object v) {
        return v == null ? "" : v.toString().trim();
    }

    private static String strOr(Object v, String fallback) {
        String s = str(v);
        return s.isEmpty() ? fallback : s;
    }
}
