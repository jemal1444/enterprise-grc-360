# Native identity and access management

No Keycloak is required. The application owns local identities and RBAC.

## First administrator
Use a controlled database bootstrap procedure:
1. Generate a one-time password using an approved password manager.
2. Hash it with BCrypt using the application password encoder (never store plaintext).
3. Insert the user and GRC_ADMIN role through a restricted DBA-controlled bootstrap script or secured admin CLI.
4. Force password change at first login and enroll MFA before granting production administration.
5. Disable bootstrap capability and retain the approval/audit record.

## Roles
GRC_ADMIN, RISK_MANAGER, COMPLIANCE_OFFICER, AUDIT_MANAGER, AUDITOR, CONTROL_OWNER, ACTION_OWNER, PRIVACY_OFFICER, THIRD_PARTY_MANAGER, EXECUTIVE_VIEWER, READ_ONLY.

## Required controls
MFA, password policy, lockout/rate limits, refresh-token rotation, session revocation, access recertification, SoD rules, privileged account monitoring and periodic role review. Native username/password authentication does not replace AD/LDAP integration if institutional policy requires centralized identities.
