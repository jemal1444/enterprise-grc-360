package com.hijra.grc.security;

import com.hijra.grc.repo.AppUserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);
    private static final String BEARER = "Bearer ";

    private final JwtService jwt;
    private final AppUserRepository users;

    public JwtAuthFilter(JwtService jwt, AppUserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    /** Paths are relative to the context path (/api), so login is "/auth/login". */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return path.equals("/auth/login") || path.equals("/auth/refresh") || path.equals("/auth/logout");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith(BEARER)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                String username = jwt.subject(header.substring(BEARER.length()).trim());

                // Re-check the account on every request so disabling/locking takes effect immediately
                var user = users.findAllByUsernameNormalized(username)
                        .stream()
                        .findFirst()
                        .orElse(null);
                if (user != null && user.isEnabled() && !user.isLocked()) {
                    List<String> roleCodes = users.findRoleCodesByUserId(user.getId());
                    List<SimpleGrantedAuthority> authorities = mapAuthorities(roleCodes);
                    var auth = new UsernamePasswordAuthenticationToken(
                            user.getUsername(), null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(auth);
                } else {
                    log.debug("Token rejected: user '{}' missing, disabled or locked", username);
                }
            } catch (Exception e) {
                log.debug("Invalid JWT: {}", e.getMessage());
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(req, res);
    }

    public static List<SimpleGrantedAuthority> mapAuthorities(List<String> roleCodes) {
        var out = new java.util.LinkedHashSet<SimpleGrantedAuthority>();
        boolean hasMappedRole = false;
        if (roleCodes != null) {
            for (String code : roleCodes) {
                if (code == null || code.isBlank()) continue;
                String normalized = code.trim().toUpperCase(java.util.Locale.ROOT);
                out.add(new SimpleGrantedAuthority("ROLE_" + normalized));
                if ("GRC_ADMIN".equals(normalized)) {
                    hasMappedRole = true;
                } else if ("INTERNAL_AUDITOR".equals(normalized)
                        || "AUDITOR".equals(normalized)
                        || "AUDIT_MANAGER".equals(normalized)) {
                    out.add(new SimpleGrantedAuthority("ROLE_INTERNAL_AUDITOR"));
                    hasMappedRole = true;
                } else if ("EXECUTIVE_VIEWER".equals(normalized) || "READ_ONLY".equals(normalized)) {
                    out.add(new SimpleGrantedAuthority("ROLE_EXECUTIVE_VIEWER"));
                    hasMappedRole = true;
                }
            }
        }
        if (!hasMappedRole) {
            out.add(new SimpleGrantedAuthority("ROLE_EXECUTIVE_VIEWER"));
        }
        return java.util.List.copyOf(out);
    }
}