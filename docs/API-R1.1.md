# R1.1 API contract notes

All routes are under the `/api` context path. Except `/health` and authentication bootstrap routes, requests require `Authorization: Bearer <access-token>`.

## Checklist import
`POST /checklists/import` (`multipart/form-data`)
- `file`: `.xlsx` workbook
- `name`: checklist template name
- `importedBy`: optional audit user identifier
- First worksheet, columns A-D: reference, question, expected evidence, control database ID. First row is treated as a header.
- Returns batch ID, template ID, imported and rejected row counts.

## Follow-ups
`GET /follow-ups?status=OPEN&overdue=true`
`POST /follow-ups` JSON: `findingId`, `actionCode`, `actionTitle`, `actionDescription`, `actionOwner`, `ownerEmail`, `dueDate` (ISO date), `status`, `managementResponse`, `reminderEnabled`.
`PATCH /follow-ups/{id}` supports `status`, `managementResponse`, `actionOwner`, `dueDate`, `verificationStatus`, `verifiedBy`.

## Evidence
`POST /evidence` multipart: `file`, `entityType`, `entityId`, `classification`, `uploadedBy`.
`GET /evidence?entityType=FINDING&entityId=123`
`GET /evidence/{id}/download`

The upload stores a UUID-generated object name and digest. The original filename is metadata only. Malware scanning and content disarm are not part of this release and are mandatory controls to add before production enablement.

## Register endpoints
- `GET/POST /risks`; `PATCH /risks/{id}` — enterprise risk register and residual treatment updates.
- `GET/POST /controls` — control inventory.
- `GET/POST /findings` — internal audit findings.
- `GET/POST /audit/engagements` — audit engagement register.
- `GET/POST /obligations` — compliance obligation register.
- `GET/POST /vendors` — third-party register.
