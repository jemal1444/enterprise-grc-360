# Operations and go-live checklist

- [ ] Create dedicated PostgreSQL role/database; enable encrypted DB transport where supported.
- [ ] Set strong JWT secret, database secret, CORS allowlist and evidence path outside web root.
- [ ] Apply filesystem ACLs to evidence path; configure encrypted backups and restore drills.
- [ ] Configure TLS reverse proxy, HSTS, request limits, security headers and rate limiting.
- [ ] Implement bank-approved malware scanning/CDR before evidence objects are made available to auditors.
- [ ] Configure email/SMS gateway and scheduled reminder delivery; notification outbox schema is present but dispatch is not implemented in this release.
- [ ] Import and validate approved audit checklists and the bank's 371-control infrastructure assessment catalogue.
- [ ] Map controls to applicable NBE, INSA, SWIFT, ISO 27001, CIS and internal policy obligations as approved by Compliance.
- [ ] Configure user provisioning, role grants, maker-checker and independent auditor verification; conduct SoD tests.
- [ ] Complete API authorization tests, SAST, dependency scan, DAST, penetration test and audit-log review.
- [ ] Execute performance, failover, backup/restore and DR exercises.
- [ ] Obtain business owner, Internal Audit, IS Security, Infrastructure and Change Advisory approvals before go-live.
