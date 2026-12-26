import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  authenticate,
  getStore,
  isAuditEvidenceEntity,
  nextId,
  requireRoles,
} from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const entityType = req.nextUrl.searchParams.get("entityType");
  const entityIdParam = req.nextUrl.searchParams.get("entityId");
  const hasEntityId = entityIdParam !== null && entityIdParam !== "";
  const entityId = hasEntityId ? Number(entityIdParam) : null;

  const rows = getStore().evidence
    .filter((e) => {
      if (entityType && e.entity_type !== entityType) return false;
      if (entityId !== null && e.entity_id !== entityId) return false;
      return true;
    })
    .map((e) => ({
      id: e.id,
      entity_type: e.entity_type,
      entity_id: e.entity_id,
      original_filename: e.original_filename,
      content_type: e.content_type,
      byte_size: e.byte_size,
      sha256: e.sha256,
      classification: e.classification,
      version_label: e.version_label || "v1.0",
      uploaded_by: e.uploaded_by,
      uploaded_at: e.uploaded_at,
    }));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Executive Viewers cannot upload evidence files."
  );
  if (session instanceof NextResponse) return session;
  const form = await req.formData();
  const file = form.get("file");
  const entityType = String(form.get("entityType") || "");
  if (session.role === "INTERNAL_AUDITOR" && !isAuditEvidenceEntity(entityType)) {
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Internal Auditors can only upload evidence for audit and NBE audit records.",
      },
      { status: 403 }
    );
  }
  const entityId = Number(form.get("entityId"));
  const classification = String(form.get("classification") || "INTERNAL");
  const versionLabel = String(form.get("versionLabel") || "v1.0");
  const uploadedBy = String(form.get("uploadedBy") || session.username || "system");

  if (!(file instanceof File) || file.size === 0 || file.size > 10485760) {
    return NextResponse.json(
      { error: "bad_request", message: "Empty file or upload exceeds configured limit" },
      { status: 400 }
    );
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const id = nextId();
  getStore().evidence.unshift({
    id,
    entity_type: entityType,
    entity_id: entityId,
    original_filename: file.name || "evidence.bin",
    content_type: file.type || "application/octet-stream",
    byte_size: file.size,
    sha256,
    classification,
    version_label: versionLabel,
    uploaded_by: uploadedBy,
    uploaded_at: new Date().toISOString(),
    data: buf,
  });
  return NextResponse.json(
    { id, filename: file.name, size: file.size, sha256, classification, versionLabel },
    { status: 201 }
  );
}
