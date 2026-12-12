# Architecture

Browser -> Nginx TLS -> Next.js UI -> Spring Boot API -> PostgreSQL
                                                |-> evidence storage adapter
                                                |-> SMTP notification adapter
                                                |-> LDAP/AD integration adapter
                                                |-> SIEM event export

## Security boundaries
- Authentication: native Spring Security username/password, BCrypt password hashes and signed short-lived JWT access tokens.
- Authorization: database-backed role and permission assignments; deny by default.
- Refresh tokens: random opaque tokens stored as SHA-256 hashes, rotated on refresh and revoked on logout.
- Audit: append-only business/security audit events with actor, timestamp, entity, action and correlation ID.
- Evidence: private storage outside web root; authorization checked on every read; malware scan and encryption required before production.
- Network: API and PostgreSQL should not be directly internet-facing; Nginx is the only public ingress.
