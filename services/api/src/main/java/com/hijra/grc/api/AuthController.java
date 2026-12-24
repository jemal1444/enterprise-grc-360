package com.hijra.grc.api;

import com.hijra.grc.service.AuthService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService auth;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    public AuthController(AuthService auth, JdbcTemplate jdbc, PasswordEncoder encoder) {
        this.auth = auth;
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}
    public record RefreshRequest(@NotBlank String refreshToken) {}

    @GetMapping("/setup-status")
    public Map<String, Object> setupStatus() {
        Integer count = jdbc.queryForObject("select count(*) from app_user", Integer.class);
        return Map.of("setupRequired", count == null || count == 0);
    }

    @PostMapping("/bootstrap")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> bootstrap(@RequestBody Map<String, Object> body) {
        Integer count = jdbc.queryForObject("select count(*) from app_user", Integer.class);
        if (count != null && count > 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Workspace security is already initialized.");
        }

        String adminUsername = body.get("adminUsername") instanceof String s ? s.trim() : "";
        String adminPassword = body.get("adminPassword") instanceof String s ? s : "";
        String auditorUsername = body.get("auditorUsername") instanceof String s ? s.trim() : "";
        String auditorPassword = body.get("auditorPassword") instanceof String s ? s : "";

        if (adminUsername.length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin username must be at least 3 characters.");
        }
        if (adminPassword.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin password must be at least 6 characters.");
        }
        if (StringUtils.hasText(auditorUsername)) {
            if (auditorUsername.equalsIgnoreCase(adminUsername)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Internal Auditor username must differ from Admin username.");
            }
            if (auditorPassword.length() < 6) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Internal Auditor password must be at least 6 characters.");
            }
        }

        Long adminId = jdbc.queryForObject(
            "insert into app_user(username, password_hash, enabled, locked) values (?, ?, true, false) returning id",
            Long.class,
            adminUsername,
            encoder.encode(adminPassword)
        );
        Long adminRoleId = jdbc.queryForObject(
            "select id from app_role where upper(code) = 'GRC_ADMIN' limit 1",
            Long.class
        );
        jdbc.update("insert into user_role(user_id, role_id) values (?, ?) on conflict do nothing", adminId, adminRoleId);

        boolean auditorCreated = false;
        if (StringUtils.hasText(auditorUsername)) {
            Long auditorId = jdbc.queryForObject(
                "insert into app_user(username, password_hash, enabled, locked) values (?, ?, true, false) returning id",
                Long.class,
                auditorUsername,
                encoder.encode(auditorPassword)
            );
            List<Long> auditorRoleIds = jdbc.queryForList(
                "select id from app_role where upper(code) in ('INTERNAL_AUDITOR', 'AUDITOR', 'AUDIT_MANAGER') " +
                    "order by case upper(code) when 'INTERNAL_AUDITOR' then 0 when 'AUDITOR' then 1 else 2 end limit 1",
                Long.class
            );
            if (!auditorRoleIds.isEmpty()) {
                jdbc.update("insert into user_role(user_id, role_id) values (?, ?) on conflict do nothing", auditorId, auditorRoleIds.get(0));
            }
            auditorCreated = true;
        }

        AuthService.TokenPair tokens = auth.login(adminUsername, adminPassword);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("accessToken", tokens.accessToken());
        out.put("refreshToken", tokens.refreshToken());
        out.put("username", tokens.username());
        out.put("role", tokens.role());
        out.put("permissions", tokens.permissions());
        out.put("auditorCreated", auditorCreated);
        return out;
    }

    @PostMapping("/login")
    public AuthService.TokenPair login(@RequestBody LoginRequest r) {
        return auth.login(r.username(), r.password());
    }

    @PostMapping("/refresh")
    public AuthService.TokenPair refresh(@RequestBody RefreshRequest r) {
        return auth.refresh(r.refreshToken());
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@RequestBody RefreshRequest r) {
        auth.logout(r.refreshToken());
        return Map.of("status", "revoked");
    }

    @GetMapping("/me")
    public Map<String, Object> me(org.springframework.security.core.Authentication a) {
        List<String> authorities = a.getAuthorities().stream()
            .map(ga -> ga.getAuthority().replaceFirst("^ROLE_", ""))
            .toList();
        String role = AuthService.resolveCanonicalRole(authorities);
        String username = a.getName();
        String displayName = "GRC_ADMIN".equals(role)
            ? ("admin".equalsIgnoreCase(username) ? "GRC System Administrator" : username)
            : "INTERNAL_AUDITOR".equals(role)
            ? ("auditor".equalsIgnoreCase(username) ? "Internal Auditor" : username)
            : username;
        return Map.of(
            "username", username,
            "displayName", displayName,
            "role", role,
            "permissions", AuthService.permissionsFor(role)
        );
    }
}
