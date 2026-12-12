package com.hijra.grc.security;

import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    private static final int MIN_SECRET_BYTES = 64; // HS512 needs a 512-bit key
    private static final long CLOCK_SKEW_SECONDS = 30;

    private final SecretKey key;
    private final JwtParser parser;
    private final long minutes;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.access-minutes}") long minutes) {
        if (secret == null || secret.isBlank()
                || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET must be set and contain at least " + MIN_SECRET_BYTES + " bytes");
        }
        if (minutes <= 0) {
            throw new IllegalStateException("JWT_ACCESS_MINUTES must be greater than 0");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.minutes = minutes;
        this.parser = Jwts.parser()
                .verifyWith(key)
                .clockSkewSeconds(CLOCK_SKEW_SECONDS)
                .build();
    }

    public String issue(String username) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(username)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(minutes * 60)))
                .signWith(key, Jwts.SIG.HS512)
                .compact();
    }

    /** Returns the subject, or throws io.jsonwebtoken.JwtException if the token is invalid or expired. */
    public String subject(String token) {
        return parser.parseSignedClaims(token).getPayload().getSubject();
    }
}