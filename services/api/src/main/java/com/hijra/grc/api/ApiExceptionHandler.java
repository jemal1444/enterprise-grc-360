package com.hijra.grc.api;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handle(Exception e) throws Exception {
        // Let Spring Security produce 401/403 through its own handlers
        if (e instanceof AccessDeniedException || e instanceof AuthenticationException) {
            throw e;
        }
        // 404, 405, 415, malformed request, etc. keep their own status
        if (e instanceof ErrorResponse er) {
            HttpStatus status = HttpStatus.valueOf(er.getStatusCode().value());
            String detail = (er instanceof org.springframework.web.server.ResponseStatusException rse && rse.getReason() != null)
                ? rse.getReason()
                : status.getReasonPhrase();
            return ResponseEntity.status(status)
                .body(Map.of("error", status.name().toLowerCase(), "message", detail));
        }
        log.error("Unhandled error", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(Map.of("error", "internal_error", "message", "Unexpected server error"));
    }

    /** Login/refresh failures only: AuthService throws IllegalArgumentException for bad credentials/tokens. */
    @RestControllerAdvice(assignableTypes = AuthController.class)
    @Order(Ordered.HIGHEST_PRECEDENCE)
    public static class AuthErrors {

        @ExceptionHandler(IllegalArgumentException.class)
        public ResponseEntity<Map<String, String>> unauthorized(IllegalArgumentException e) {
            log.warn("Auth request rejected: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "unauthorized", "message", e.getMessage()));
        }
    }
}