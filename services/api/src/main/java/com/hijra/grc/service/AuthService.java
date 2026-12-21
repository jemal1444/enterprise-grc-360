package com.hijra.grc.service;

import com.hijra.grc.domain.AppUser;
import com.hijra.grc.domain.RefreshSession;
import com.hijra.grc.repo.AppUserRepository;
import com.hijra.grc.repo.RefreshSessionRepository;
import com.hijra.grc.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String BAD_CREDENTIALS = "Invalid username or password";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AppUserRepository users;
    private final RefreshSessionRepository sessions;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final long refreshDays;

    public AuthService(AppUserRepository users,
                       RefreshSessionRepository sessions,
                       PasswordEncoder encoder,
                       JwtService jwt,
                       @Value("${app.jwt.refresh-days}") long refreshDays) {
        this.users = users;
        this.sessions = sessions;
        this.encoder = encoder;
        this.jwt = jwt;
        this.refreshDays = refreshDays;
    }

    @Transactional
    public TokenPair login(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.isEmpty()) {
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }

        String cleanUsername = username.trim();
        var user = users.findAllByUsernameNormalized(cleanUsername)
                .stream()
                .findFirst()
                .orElse(null);
        if (user == null) {
            log.warn("Login failed: user '{}' not found", cleanUsername);
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }
        if (!user.isEnabled()) {
            log.warn("Login failed: user '{}' is disabled", cleanUsername);
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }
        if (user.isLocked()) {
            log.warn("Login failed: user '{}' is locked", cleanUsername);
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }
        String storedHash = user.getPasswordHash() == null ? "" : user.getPasswordHash().trim();
        boolean validBcryptPrefix = storedHash.startsWith("$2a$")
                || storedHash.startsWith("$2b$")
                || storedHash.startsWith("$2y$");
        if (!validBcryptPrefix) {
            log.warn("Login failed: stored password_hash for '{}' is not a BCrypt hash (prefix: {}); re-seed via GRC_AUDITOR_PASSWORD/GRC_ADMIN_PASSWORD or reset password",
                    cleanUsername, prefix(storedHash));
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }
        if (!encoder.matches(password, storedHash)) {
            log.warn("Login failed: BCrypt password mismatch for '{}' (stored hash prefix: {})",
                    cleanUsername, prefix(storedHash));
            throw new IllegalArgumentException(BAD_CREDENTIALS);
        }
        List<String> roleCodes = users.findRoleCodesByUserId(user.getId());
        if (roleCodes == null || roleCodes.isEmpty()) {
            log.warn("User '{}' has no rows in user_role; defaulting to EXECUTIVE_VIEWER", cleanUsername);
        }
        return issue(user);
    }

    @Transactional
    public TokenPair refresh(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Invalid refresh token");
        }
        var old = sessions.findByTokenHash(sha(raw))
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));
        if (old.getRevokedAt() != null || old.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Expired refresh token");
        }
        old.revoke();
        return issue(old.getUser());
    }

    @Transactional
    public void logout(String raw) {
        if (raw == null || raw.isBlank()) return;
        sessions.findByTokenHash(sha(raw)).ifPresent(RefreshSession::revoke);
    }

    private TokenPair issue(AppUser u) {
        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.save(new RefreshSession(sha(refresh), u,
                Instant.now().plus(refreshDays, ChronoUnit.DAYS)));
        String role = resolveCanonicalRole(users.findRoleCodesByUserId(u.getId()));
        return new TokenPair(jwt.issue(u.getUsername()), refresh, u.getUsername(), role, permissionsFor(role));
    }

    public static String resolveCanonicalRole(java.util.List<String> codes) {
        if (codes != null) {
            for (String code : codes) {
                if (code != null && "GRC_ADMIN".equalsIgnoreCase(code.trim())) {
                    return "GRC_ADMIN";
                }
            }
            for (String code : codes) {
                if (code == null) continue;
                String c = code.trim().toUpperCase(java.util.Locale.ROOT);
                if ("INTERNAL_AUDITOR".equals(c) || "AUDITOR".equals(c) || "AUDIT_MANAGER".equals(c)) {
                    return "INTERNAL_AUDITOR";
                }
            }
        }
        return "EXECUTIVE_VIEWER";
    }

    public static java.util.Map<String, Object> permissionsFor(String role) {
        if ("GRC_ADMIN".equals(role)) {
            return java.util.Map.of(
                "canViewExecutiveDashboard", true,
                "canEditAudit", true,
                "canEditNonAuditGrc", true,
                "canManageUsersAndConfig", true,
                "editableWorkItemModules", "ALL"
            );
        }
        if ("INTERNAL_AUDITOR".equals(role)) {
            return java.util.Map.of(
                "canViewExecutiveDashboard", true,
                "canEditAudit", true,
                "canEditNonAuditGrc", false,
                "canManageUsersAndConfig", false,
                "editableWorkItemModules", java.util.List.of("Internal Audit", "NBE Audit")
            );
        }
        return java.util.Map.of(
            "canViewExecutiveDashboard", true,
            "canEditAudit", false,
            "canEditNonAuditGrc", false,
            "canManageUsersAndConfig", false,
            "editableWorkItemModules", java.util.List.of()
        );
    }

    private static String sha(String v) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(v.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String prefix(String hash) {
        return hash == null ? "null" : hash.substring(0, Math.min(7, hash.length())) + " (len " + hash.length() + ")";
    }

    public record TokenPair(
        String accessToken,
        String refreshToken,
        String username,
        String role,
        java.util.Map<String, Object> permissions
    ) {}
}