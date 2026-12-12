# Enterprise GRC 360 — R1.1 Native Enterprise Release

A self-hosted Governance, Risk, Compliance, Internal Audit and IT Infrastructure Assessment platform foundation. This release extends the original native R1 package with a redesigned executive dashboard, checklist workbook import, audit follow-up tracking, evidence storage, infrastructure domain visibility, risk heatmap data and audit summary APIs.

## Technology
- Frontend: Next.js 16, React 19, TypeScript, lucide-react
- API: Java 25, Spring Boot 3.5, Spring Security, JWT, Spring Data JPA, JDBC
- Database: PostgreSQL with Flyway migrations
- Spreadsheet import: Apache POI (.xlsx)
- Deployment: native Windows/Linux services; no Docker; no Keycloak

## Implemented in R1.1
- Colorful responsive executive dashboard with portfolio KPIs, work item health, priority attention, module navigation and search.
- Existing authenticated work-item create/list workflow.
- Excel checklist import endpoint and UI. Expected columns: `Reference`, `Question`, `Expected Evidence`, `Control ID`.
- Audit follow-up create/list/update/verification workflow, overdue filtering and ownership/due dates.
- Evidence upload with size limit, generated storage names, SHA-256 digest, metadata and authenticated download.
- Audit dashboard summary and risk heatmap data endpoints.
- Six infrastructure assessment domain seed records and domain summary endpoint.
- Initial authenticated register APIs for risks, controls, findings, audit engagements, compliance obligations and vendors.
- PostgreSQL migration for follow-ups, evidence objects, checklist import batches, notification outbox and assessment settings.

## Important scope and production qualification
This is an expanded R1.1 application foundation, not a certified, fully finished banking GRC product. The 371 infrastructure controls are **not fabricated or pre-populated**: import the bank-approved control catalogue and map its approved control IDs before conducting an assessment. Email delivery, scheduled reminder dispatch, malware scanning, full CRUD for every GRC register, report generation, SSO/AD integration, penetration testing, DR testing and independent security acceptance remain deployment work. The UI's executive dashboard currently uses the authenticated work-item summary; domain-specific panels call the implemented APIs where available.

## Repository layout
```text
apps/web/                         Next.js dashboard
services/api/                     Spring Boot API
  src/main/resources/db/migration  Flyway schema
  src/main/java/com/hijra/grc     API, domain, security and services
database/                         DB bootstrap helper
deploy/env/                       environment examples
deploy/nginx/                     reverse proxy sample
deploy/systemd/                   Linux service units
deploy/scripts/                   native deployment scripts
docs/                             architecture, workflows, API and acceptance
```

## Prerequisites
- Java 25 JDK
- Maven 3.9+
- Node.js 22 LTS and npm
- PostgreSQL 15+
- Nginx or IIS reverse proxy for production TLS termination

## Database setup
Create a dedicated database and login. Example (run as a PostgreSQL administrator):
```sql
CREATE ROLE grc_app LOGIN PASSWORD 'REPLACE_WITH_A_LONG_RANDOM_SECRET';
CREATE DATABASE grc360 OWNER grc_app;
GRANT CONNECT ON DATABASE grc360 TO grc_app;
```
Flyway applies `V1`, `V2` and `V3` automatically on API startup. Do not use the example password in production.

## API configuration
Set environment variables before starting the API:
```powershell
$env:DB_URL='jdbc:postgresql://127.0.0.1:5432/grc360'
$env:DB_USERNAME='grc_app'
$env:DB_PASSWORD='REPLACE_ME'
$env:JWT_SECRET='GENERATE_AT_LEAST_32_RANDOM_BYTES_AND_STORE_SECURELY'
$env:CORS_ALLOWED_ORIGINS='https://grc.bank.example'
$env:EVIDENCE_STORAGE_PATH='D:\GRC360\evidence'
cd services/api
mvn clean verify
mvn spring-boot:run
```
Linux: export the same variables through a root-owned environment file referenced by the supplied systemd unit. Keep secrets out of source control and logs.

## Frontend
```powershell
cd apps/web
npm ci
$env:NEXT_PUBLIC_API_BASE_URL='https://grc.bank.example/api'
npm run build
npm run start
```
For local development, use `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api` and configure API CORS accordingly.

## API endpoints added in R1.1
All endpoints below require a valid bearer access token:

| Method | Path | Purpose |
|---|---|---|
| GET/POST | `/api/follow-ups` | List/create audit remediation follow-ups |
| GET | `/api/follow-ups?overdue=true` | List overdue follow-ups |
| PATCH | `/api/follow-ups/{id}` | Update status, owner, due date, management response or verification |
| POST | `/api/checklists/import` | Import an `.xlsx` checklist (`file`, `name`, optional `importedBy`) |
| GET | `/api/checklists/templates` | List imported checklist templates |
| POST | `/api/evidence` | Upload evidence (`file`, `entityType`, `entityId`) |
| GET | `/api/evidence?entityType=FINDING&entityId=1` | List evidence metadata |
| GET | `/api/evidence/{id}/download` | Download stored evidence |
| GET | `/api/audit/dashboard` | Audit engagement, finding and follow-up metrics |
| GET | `/api/risks/heatmap` | Inherent likelihood/impact aggregation |
| GET | `/api/infrastructure/domains` | Six infrastructure assessment domains and configured control counts |
| GET | `/api/infrastructure/assessments/{id}/summary` | Assessment completion and gap summary |
| GET/POST | `/api/risks` | Risk register; `PATCH /api/risks/{id}` updates residual treatment |
| GET/POST | `/api/controls` | Control inventory |
| GET/POST | `/api/findings` | Audit findings register |
| GET/POST | `/api/audit/engagements` | Audit engagement register |
| GET/POST | `/api/obligations` | Compliance obligations register |
| GET/POST | `/api/vendors` | Third-party register |

## Workbook import format
Use the first worksheet. Row 1 is the header. The importer reads columns A-D in this order:
1. Reference (optional)
2. Question (required)
3. Expected Evidence (optional)
4. Control ID (optional numeric database ID)

The importer stores checklist rows as a template. It does not silently map arbitrary control names to bank controls; validate the imported template and map approved controls before assigning it to an audit.

## Security and operational notes
- Use HTTPS, network segmentation, restricted DB permissions and a dedicated service identity.
- Place evidence storage outside the web root; restrict filesystem ACLs to the API service account; back it up and test restoration.
- Evidence upload has a configurable size limit and SHA-256 digest, but this release does not include antivirus/CDR scanning. Add a bank-approved malware scanning pipeline before enabling production evidence uploads.
- Configure reverse proxy request limits, security headers, TLS, HSTS and access logs.
- Rotate JWT signing keys through a controlled operational procedure; configure a strong secret outside the repository.
- Apply least-privilege application roles and independent maker-checker verification before production. The current JWT authentication foundation must be reviewed and hardened for bank identity policy.
- Run dependency, SAST, DAST, penetration, load, backup/restore and failover tests before go-live.

## Build validation
The source package is generated with the updated application and configuration files. Maven/Node build execution and live database migration tests must be performed in the target build environment with Java, Maven, Node dependencies and PostgreSQL available; do not treat archive creation as a successful production build or certification.
