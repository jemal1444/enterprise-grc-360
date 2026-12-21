package com.hijra.grc.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;

@Component
public class AppUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AppUserSeeder.class);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final Environment env;

    public AppUserSeeder(JdbcTemplate jdbc, PasswordEncoder encoder, Environment env) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.env = env;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String adminPass = resolvePassword("GRC_ADMIN_PASSWORD", "grc.admin.password");
        String auditorPass = resolvePassword("GRC_AUDITOR_PASSWORD", "grc.auditor.password");

        if (StringUtils.hasText(adminPass)) {
            syncSeededAccount("admin", adminPass, "GRC_ADMIN");
        }
        if (StringUtils.hasText(auditorPass)) {
            syncSeededAccount("auditor", auditorPass, "INTERNAL_AUDITOR");
        }
    }

    private String resolvePassword(String envKey, String propKey) {
        String val = env.getProperty(envKey);
        if (!StringUtils.hasText(val)) {
            val = env.getProperty(propKey);
        }
        return val == null ? "" : val.trim();
    }

    private void syncSeededAccount(String username, String rawPassword, String canonicalRole) {
        List<Map<String, Object>> existing = jdbc.queryForList(
            "select id, username, password_hash, enabled, locked from app_user " +
                "where lower(trim(username)) = lower(?) " +
                "order by case when username = ? then 0 else 1 end, id asc",
            username,
            username
        );

        Long userId;
        if (existing.isEmpty()) {
            userId = jdbc.queryForObject(
                "insert into app_user(username, password_hash, enabled, locked) values (?, ?, true, false) returning id",
                Long.class,
                username,
                encoder.encode(rawPassword)
            );
            log.info("Seeded {} account '{}' with BCrypt hash and {} role", canonicalRole, username, canonicalRole);
        } else {
            Map<String, Object> row = existing.get(0);
            userId = ((Number) row.get("id")).longValue();
            String currentUsername = row.get("username") == null ? "" : String.valueOf(row.get("username"));
            String currentHash = row.get("password_hash") == null ? "" : String.valueOf(row.get("password_hash")).trim();
            boolean enabled = Boolean.TRUE.equals(row.get("enabled"));
            boolean locked = Boolean.TRUE.equals(row.get("locked"));
            boolean hashValid = !currentHash.isEmpty()
                && (currentHash.startsWith("$2a$") || currentHash.startsWith("$2b$") || currentHash.startsWith("$2y$"))
                && encoder.matches(rawPassword, currentHash);

            if (!hashValid) {
                jdbc.update(
                    "update app_user set username = ?, password_hash = ?, enabled = true, locked = false where id = ?",
                    username,
                    encoder.encode(rawPassword),
                    userId
                );
                log.info("Synchronized BCrypt password hash for seeded account '{}'", username);
            } else if (!enabled || locked || !username.equals(currentUsername)) {
                jdbc.update(
                    "update app_user set username = ?, enabled = true, locked = false where id = ?",
                    username,
                    userId
                );
                log.info("Restored active state and normalized username for seeded account '{}'", username);
            }
        }

        Long roleId = resolveRoleId(canonicalRole);
        if (roleId != null && userId != null) {
            jdbc.update(
                "insert into user_role(user_id, role_id) values (?, ?) on conflict do nothing",
                userId,
                roleId
            );
        }
    }

    private Long resolveRoleId(String canonicalRole) {
        List<Long> ids;
        if ("INTERNAL_AUDITOR".equals(canonicalRole)) {
            ids = jdbc.queryForList(
                "select id from app_role where upper(code) in ('INTERNAL_AUDITOR', 'AUDITOR', 'AUDIT_MANAGER') " +
                    "order by case upper(code) when 'INTERNAL_AUDITOR' then 0 when 'AUDITOR' then 1 else 2 end limit 1",
                Long.class
            );
        } else {
            ids = jdbc.queryForList(
                "select id from app_role where upper(code) = ? limit 1",
                Long.class,
                canonicalRole
            );
        }
        return ids.isEmpty() ? null : ids.get(0);
    }
}
