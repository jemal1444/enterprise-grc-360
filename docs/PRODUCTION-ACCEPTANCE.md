# Production acceptance checklist

This source must pass all applicable gates before use with bank production data.

- [ ] TLS 1.2+ and security headers at Nginx; internal network segmentation.
- [ ] Replace all sample secrets; store secrets in Vault/KMS or approved secret manager.
- [ ] Enforce MFA (TOTP/WebAuthn or institutional IdP), lockout, throttling and password lifecycle.
- [ ] Review RBAC permissions, object-level authorization and segregation of duties.
- [ ] Add append-only audit retention and forward security events to SIEM.
- [ ] Evidence storage encryption, malware scanning, immutable backup, access logging and retention policy.
- [ ] PostgreSQL HA, encrypted backups, point-in-time recovery and tested restore.
- [ ] SMTP delivery, reminder scheduler, escalation matrix and notification monitoring.
- [ ] Load, concurrency, API contract, accessibility, SAST, dependency, DAST and penetration tests.
- [ ] Approve control catalogs, risk methodology, scoring bands, framework mappings and audit templates.
- [ ] Complete DR test with approved RTO/RPO and operational runbooks.
- [ ] Conduct privacy/data-protection review and obtain business, risk, audit and security sign-off.
