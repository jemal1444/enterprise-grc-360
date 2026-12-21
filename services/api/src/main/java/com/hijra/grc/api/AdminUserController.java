package com.hijra.grc.api;

import com.hijra.grc.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/admin/users")
@PreAuthorize("hasRole('GRC_ADMIN')")
public class AdminUserController {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    public AdminUserController(JdbcTemplate jdbc, PasswordEncoder encoder) {
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    @GetMapping
    public Map<String, Object> listUsers() {
        List<Map<String, Object>> rows = jdbc.queryForList(
            "select id, username, enabled, locked, created_at from app_user order by id asc"
        );
        List<Map<String, Object>> users = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            users.add(toPublicUser(row));
        }
        return Map.of("users", users);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createUser(@RequestBody Map<String, Object> body) {
        String username = stringVal(body.get("username"));
        String password = body.get("password") instanceof String s ? s : "";
        String requestedRole = stringVal(body.get("role")).toUpperCase(Locale.ROOT);

        if (username.length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username must be at least 3 characters.");
        }
        if (password.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters.");
        }
        if (!Set.of("GRC_ADMIN", "INTERNAL_AUDITOR", "AUDITOR", "EXECUTIVE_VIEWER").contains(requestedRole)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be GRC_ADMIN, INTERNAL_AUDITOR, or EXECUTIVE_VIEWER.");
        }

        Integer existing = jdbc.queryForObject(
            "select count(*) from app_user where lower(trim(username)) = lower(trim(?))",
            Integer.class,
            username
        );
        if (existing != null && existing > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username \"" + username + "\" already exists.");
        }

        Long userId = jdbc.queryForObject(
            "insert into app_user(username, password_hash, enabled, locked) values (?, ?, true, false) returning id",
            Long.class,
            username,
            encoder.encode(password)
        );

        Long roleId = resolveRoleId(requestedRole);
        jdbc.update("insert into user_role(user_id, role_id) values (?, ?) on conflict do nothing", userId, roleId);

        Map<String, Object> created = jdbc.queryForMap(
            "select id, username, enabled, locked, created_at from app_user where id = ?",
            userId
        );
        return toPublicUser(created);
    }

    @PatchMapping("/{id}")
    @Transactional
    public Map<String, Object> updateUser(@PathVariable long id, @RequestBody Map<String, Object> body) {
        List<Map<String, Object>> found = jdbc.queryForList(
            "select id, username, enabled, locked, created_at from app_user where id = ?",
            id
        );
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        Map<String, Object> current = found.get(0);
        String currentRole = loadCanonicalRole(id);
        boolean currentEnabled = Boolean.TRUE.equals(current.get("enabled"));
        boolean currentLocked = Boolean.TRUE.equals(current.get("locked"));

        String nextRole = body.containsKey("role") && body.get("role") instanceof String r && StringUtils.hasText(r)
            ? normalizeCanonicalRole(r.trim().toUpperCase(Locale.ROOT))
            : currentRole;
        boolean nextEnabled = body.get("enabled") instanceof Boolean b ? b : currentEnabled;
        boolean nextLocked = body.get("locked") instanceof Boolean b ? b : currentLocked;

        boolean wasActiveAdmin = "GRC_ADMIN".equals(currentRole) && currentEnabled && !currentLocked;
        boolean staysActiveAdmin = "GRC_ADMIN".equals(nextRole) && nextEnabled && !nextLocked;
        if (wasActiveAdmin && !staysActiveAdmin) {
            Integer otherActiveAdmins = jdbc.queryForObject(
                "select count(distinct u.id) from app_user u " +
                    "join user_role ur on ur.user_id = u.id " +
                    "join app_role r on r.id = ur.role_id " +
                    "where u.id <> ? and u.enabled = true and u.locked = false and upper(r.code) = 'GRC_ADMIN'",
                Integer.class,
                id
            );
            if (otherActiveAdmins == null || otherActiveAdmins == 0) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot disable, lock, or demote the last active GRC Administrator."
                );
            }
        }

        if (body.get("newPassword") instanceof String np && !np.isEmpty()) {
            if (np.length() < 6) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset password must be at least 6 characters.");
            }
            jdbc.update("update app_user set password_hash = ? where id = ?", encoder.encode(np), id);
        }

        jdbc.update("update app_user set enabled = ?, locked = ? where id = ?", nextEnabled, nextLocked, id);

        if (!nextRole.equals(currentRole)) {
            Long roleId = resolveRoleId(nextRole);
            jdbc.update("delete from user_role where user_id = ?", id);
            jdbc.update("insert into user_role(user_id, role_id) values (?, ?) on conflict do nothing", id, roleId);
        }

        if (!nextRole.equals(currentRole) || nextEnabled != currentEnabled || nextLocked != currentLocked) {
            jdbc.update("update refresh_session set revoked_at = now() where user_id = ? and revoked_at is null", id);
        }

        Map<String, Object> updated = jdbc.queryForMap(
            "select id, username, enabled, locked, created_at from app_user where id = ?",
            id
        );
        return toPublicUser(updated);
    }

    private Map<String, Object> toPublicUser(Map<String, Object> row) {
        long id = ((Number) row.get("id")).longValue();
        String username = String.valueOf(row.get("username"));
        String role = loadCanonicalRole(id);
        Object createdObj = row.get("created_at");
        String createdAt = createdObj instanceof Timestamp ts
            ? ts.toInstant().toString()
            : createdObj != null ? createdObj.toString() : Instant.now().toString();

        String displayName = "GRC_ADMIN".equals(role)
            ? ("admin".equalsIgnoreCase(username) ? "GRC System Administrator" : username)
            : "INTERNAL_AUDITOR".equals(role)
            ? ("auditor".equalsIgnoreCase(username) ? "Internal Auditor" : username)
            : username;

        String department = "GRC_ADMIN".equals(role)
            ? "Enterprise GRC Administration"
            : "INTERNAL_AUDITOR".equals(role)
            ? "Internal Audit"
            : "Executive Leadership";

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", id);
        out.put("username", username);
        out.put("displayName", displayName);
        out.put("email", username.toLowerCase(Locale.ROOT) + "@hijrabank.et");
        out.put("department", department);
        out.put("role", role);
        out.put("enabled", Boolean.TRUE.equals(row.get("enabled")));
        out.put("locked", Boolean.TRUE.equals(row.get("locked")));
        out.put("createdAt", createdAt);
        out.put("lastLoginAt", null);
        return out;
    }

    private String loadCanonicalRole(long userId) {
        List<String> codes = jdbc.queryForList(
            "select r.code from app_role r join user_role ur on ur.role_id = r.id where ur.user_id = ?",
            String.class,
            userId
        );
        return AuthService.resolveCanonicalRole(codes);
    }

    private Long resolveRoleId(String requestedRole) {
        String canonical = normalizeCanonicalRole(requestedRole);
        List<Long> ids;
        if ("INTERNAL_AUDITOR".equals(canonical)) {
            ids = jdbc.queryForList(
                "select id from app_role where upper(code) in ('INTERNAL_AUDITOR', 'AUDITOR', 'AUDIT_MANAGER') " +
                    "order by case upper(code) when 'INTERNAL_AUDITOR' then 0 when 'AUDITOR' then 1 else 2 end limit 1",
                Long.class
            );
        } else {
            ids = jdbc.queryForList(
                "select id from app_role where upper(code) = ? limit 1",
                Long.class,
                canonical
            );
        }
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role not configured in app_role: " + canonical);
        }
        return ids.get(0);
    }

    private static String normalizeCanonicalRole(String role) {
        if ("GRC_ADMIN".equals(role) || "ADMIN".equals(role)) return "GRC_ADMIN";
        if ("INTERNAL_AUDITOR".equals(role) || "AUDITOR".equals(role) || "AUDIT_MANAGER".equals(role)) {
            return "INTERNAL_AUDITOR";
        }
        return "EXECUTIVE_VIEWER";
    }

    private static String stringVal(Object v) {
        return v instanceof String s ? s.trim() : "";
    }
}
