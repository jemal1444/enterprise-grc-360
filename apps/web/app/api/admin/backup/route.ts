import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles, type GrcStore } from "@/lib/grc-store";

const SNAPSHOT_VERSION = 1;
const MAX_SNAPSHOT_BYTES = 15 * 1024 * 1024; // 15 MB safeguard

// Allowlisted JSON-serializable top-level store collections (never sessions/tokens/secrets)
const BACKUP_KEYS = [
  "nextId",
  "workItems",
  "followUps",
  "infraDomains",
  "checklistTemplates",
  "checklistItems",
  "risks",
  "riskAuditLogs",
  "controlDomains",
  "controls",
  "controlLinks",
  "controlAuditLogs",
  "approvalRequests",
  "grcFrameworks",
  "frameworkMappings",
  "findings",
  "engagements",
  "auditUniverse",
  "workingPapers",
  "nbeChecklistImported",
  "nbeChecklistFilename",
  "nbeChecklistImportedAt",
  "nbeRequirements",
  "nbeExamRequests",
  "nbeSubmissions",
  "nbeFollowUps",
  "obligations",
  "vendors",
  "policies",
  "shariahRulings",
  "ifbProducts",
  "purificationLedger",
  "governanceResolutions",
  "changeRequests",
  "incidents",
  "indicators",
  "privacyProcessing",
  "programInitiatives",
  "infraControls",
  "infraAssessments",
  "infraResponses",
  "workspaceConfig",
  "evidence",
  "aiGovernanceState",
  "itGrc",
  "cyberLandscape",
  "riskFrameworks",
  "integratedGrc",
  "kpiAlerts",
  "acknowledgedAlertIds",
] as const satisfies readonly (keyof GrcStore)[];

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function hasForbiddenKeys(value: unknown, depth = 0): boolean {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeys(obj[key], depth + 1)) return true;
  }
  return false;
}

function buildSnapshotCounts(store: GrcStore): Record<string, number> {
  return {
    workItems: store.workItems?.length ?? 0,
    risks: store.risks?.length ?? 0,
    controls: store.controls?.length ?? 0,
    findings: store.findings?.length ?? 0,
    engagements: store.engagements?.length ?? 0,
    nbeRequirements: store.nbeRequirements?.length ?? 0,
    nbeFollowUps: store.nbeFollowUps?.length ?? 0,
    indicators: store.indicators?.length ?? 0,
    obligations: store.obligations?.length ?? 0,
    policies: store.policies?.length ?? 0,
    vendors: store.vendors?.length ?? 0,
    incidents: store.incidents?.length ?? 0,
    regulatoryChanges: store.integratedGrc?.regulatoryChanges?.length ?? 0,
    speakUpCases: store.integratedGrc?.speakUpCases?.length ?? 0,
    assuranceMaps: store.integratedGrc?.assuranceMaps?.length ?? 0,
    raciDecisions: store.integratedGrc?.raciDecisions?.length ?? 0,
    evidence: store.evidence?.length ?? 0,
  };
}

function extractSerializableData(store: GrcStore): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const key of BACKUP_KEYS) {
    data[key] = store[key];
  }
  return data;
}

function encryptSnapshotPayload(plaintextJson: string, passphrase: string) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintextJson, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    format: "hijra-grc-snapshot-encrypted",
    version: SNAPSHOT_VERSION,
    cipher: "aes-256-gcm",
    kdf: "scrypt",
    exportedAt: new Date().toISOString(),
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

function decryptSnapshotPayload(envelope: Record<string, unknown>, passphrase: string): string {
  if (
    envelope.format !== "hijra-grc-snapshot-encrypted" ||
    envelope.cipher !== "aes-256-gcm" ||
    typeof envelope.salt !== "string" ||
    typeof envelope.iv !== "string" ||
    typeof envelope.authTag !== "string" ||
    typeof envelope.ciphertext !== "string"
  ) {
    throw new Error("Invalid encrypted snapshot envelope format.");
  }
  const salt = Buffer.from(envelope.salt, "base64");
  const iv = Buffer.from(envelope.iv, "base64");
  const authTag = Buffer.from(envelope.authTag, "base64");
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  const key = crypto.scryptSync(passphrase, salt, 32);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

export async function GET(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can inspect or export workspace backups."
  );
  if (session instanceof NextResponse) return session;

  const store = getStore();
  return NextResponse.json({
    version: SNAPSHOT_VERSION,
    organization: store.workspaceConfig.organization_name,
    counts: buildSnapshotCounts(store),
    asOf: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  // Check admin RBAC strictly before parsing body
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can export or restore workspace backups."
  );
  if (session instanceof NextResponse) return session;

  const rawText = await req.text();
  if (rawText.length > MAX_SNAPSHOT_BYTES) {
    return NextResponse.json(
      { message: "Snapshot payload exceeds 15 MB safety limit." },
      { status: 413 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const action = String(body.action || "").trim().toUpperCase();
  const store = getStore();

  if (action === "EXPORT") {
    const passphrase = typeof body.passphrase === "string" ? body.passphrase.trim() : "";
    if (passphrase.length > 0 && passphrase.length < 8) {
      return NextResponse.json(
        { message: "Encryption passphrase must be at least 8 characters." },
        { status: 400 }
      );
    }

    const exportedAt = new Date().toISOString();
    const counts = buildSnapshotCounts(store);
    const plainSnapshot = {
      format: "hijra-grc-snapshot",
      version: SNAPSHOT_VERSION,
      exportedAt,
      exportedBy: session.username,
      organization: store.workspaceConfig.organization_name,
      counts,
      data: extractSerializableData(store),
    };

    const jsonText = JSON.stringify(plainSnapshot);
    const dateStamp = exportedAt.slice(0, 10);

    if (passphrase) {
      const envelope = encryptSnapshotPayload(jsonText, passphrase);
      return NextResponse.json({
        encrypted: true,
        filename: `hijra-tech-grc-backup-${dateStamp}.enc.json`,
        counts,
        payload: envelope,
      });
    }

    return NextResponse.json({
      encrypted: false,
      filename: `hijra-tech-grc-backup-${dateStamp}.json`,
      counts,
      payload: plainSnapshot,
    });
  }

  if (action === "RESTORE") {
    const rawSnapshot = body.snapshot;
    if (!rawSnapshot || typeof rawSnapshot !== "object" || Array.isArray(rawSnapshot)) {
      return NextResponse.json(
        { message: "Missing snapshot JSON object." },
        { status: 400 }
      );
    }

    let snapshotObj = rawSnapshot as Record<string, unknown>;
    if (snapshotObj.format === "hijra-grc-snapshot-encrypted") {
      const passphrase = typeof body.passphrase === "string" ? body.passphrase : "";
      if (!passphrase) {
        return NextResponse.json(
          { message: "This backup is encrypted. Please provide its passphrase.", needsPassphrase: true },
          { status: 400 }
        );
      }
      try {
        const decryptedText = decryptSnapshotPayload(snapshotObj, passphrase);
        snapshotObj = JSON.parse(decryptedText) as Record<string, unknown>;
      } catch {
        return NextResponse.json(
          { message: "Unable to decrypt backup. Check your passphrase and file integrity." },
          { status: 400 }
        );
      }
    }

    if (snapshotObj.format !== "hijra-grc-snapshot") {
      return NextResponse.json(
        { message: "Unrecognized backup format. Expected a Hijra Bank Technology GRC snapshot file." },
        { status: 400 }
      );
    }

    const data = snapshotObj.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return NextResponse.json({ message: "Snapshot is missing its data payload." }, { status: 400 });
    }
    if (hasForbiddenKeys(data)) {
      return NextResponse.json(
        { message: "Snapshot contains disallowed object keys." },
        { status: 400 }
      );
    }

    const dataRecord = data as Record<string, unknown>;
    const restoredKeys: string[] = [];

    // Restore only allowlisted serializable sections; keep users, accessTokens & refreshSessions intact
    const writableStore = store as unknown as Record<string, unknown>;
    for (const key of BACKUP_KEYS) {
      if (!(key in dataRecord)) continue;
      const incoming = dataRecord[key];
      if (incoming === undefined) continue;

      if (key === "nextId") {
        const n = Number(incoming);
        if (Number.isFinite(n) && n >= store.nextId) {
          store.nextId = Math.floor(n);
          restoredKeys.push(key);
        }
        continue;
      }

      if (Array.isArray(store[key]) && !Array.isArray(incoming)) {
        continue;
      }
      writableStore[key] = structuredClone(incoming);
      restoredKeys.push(key);
    }

    return NextResponse.json({
      ok: true,
      restoredKeysCount: restoredKeys.length,
      counts: buildSnapshotCounts(store),
      restoredAt: new Date().toISOString(),
      note: "Active user accounts and live sessions were preserved.",
    });
  }

  return NextResponse.json(
    { message: "Unsupported action. Use EXPORT or RESTORE." },
    { status: 400 }
  );
}
