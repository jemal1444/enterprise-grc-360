import crypto from "node:crypto";
import zlib from "node:zlib";
import { NextRequest, NextResponse } from "next/server";

export interface WorkItem {
  id: number;
  module: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  owner?: string;
  dueDate?: string;
  createdAt: string;
}

export interface FollowUp {
  id: number;
  findingId: number | null;
  actionCode: string | null;
  actionTitle: string;
  actionDescription: string | null;
  actionOwner: string;
  ownerEmail: string | null;
  dueDate: string | null;
  status: string;
  managementResponse: string | null;
  verificationStatus: string;
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InfraDomain {
  id: number;
  code: string;
  name: string;
  description: string;
  control_count: number;
}

export interface ChecklistTemplate {
  id: number;
  name: string;
  source_filename: string;
  created_by: string;
  created_at: string;
  item_count: number;
}

export interface RiskRecord {
  id: number;
  risk_code: string;
  title: string;
  category: string | null;
  description: string | null;
  owner: string | null;
  inherent_likelihood: number | null;
  inherent_impact: number | null;
  residual_likelihood: number | null;
  residual_impact: number | null;
  treatment: string;
  status: string;
  created_at: string;
}

export interface ControlRecord {
  id: number;
  control_code: string;
  title: string;
  domain: string;
  description: string | null;
  owner: string | null;
  criticality: string;
  active: boolean;
}

export interface FindingRecord {
  id: number;
  finding_code: string;
  title: string;
  description: string | null;
  severity: string;
  root_cause: string | null;
  recommendation: string | null;
  engagement_id: number | null;
  status: string;
  owner: string | null;
  created_at: string;
}

export interface AuditEngagementRecord {
  id: number;
  audit_code: string;
  title: string;
  audit_type: string | null;
  scope: string | null;
  lead_auditor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
}

export interface ObligationRecord {
  id: number;
  reference_code: string | null;
  title: string;
  source: string | null;
  effective_date: string | null;
  owner: string | null;
  status: string;
}

export interface VendorRecord {
  id: number;
  vendor_code: string;
  name: string;
  service_category: string | null;
  criticality: string | null;
  owner: string | null;
  status: string;
}

export interface EvidenceRecord {
  id: number;
  entity_type: string;
  entity_id: number;
  original_filename: string;
  content_type: string;
  byte_size: number;
  sha256: string;
  classification: string;
  uploaded_by: string;
  uploaded_at: string;
  data: Buffer;
}

interface GrcStore {
  nextId: number;
  accessTokens: Map<string, { username: string; expiresAt: number }>;
  refreshSessions: Map<string, { username: string; expiresAt: number; revoked: boolean }>;
  workItems: WorkItem[];
  followUps: FollowUp[];
  infraDomains: InfraDomain[];
  checklistTemplates: ChecklistTemplate[];
  risks: RiskRecord[];
  controls: ControlRecord[];
  findings: FindingRecord[];
  engagements: AuditEngagementRecord[];
  obligations: ObligationRecord[];
  vendors: VendorRecord[];
  evidence: EvidenceRecord[];
}

function createInitialStore(): GrcStore {
  const now = new Date().toISOString();
  return {
    nextId: 100,
    accessTokens: new Map(),
    refreshSessions: new Map(),
    workItems: [
      {
        id: 1,
        module: "Internal Audit",
        title: "Q4 Core Banking Access Review",
        description: "Validate privileged user access recertification across core banking systems.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        owner: "Internal Audit Team",
        dueDate: "2026-12-30",
        createdAt: now,
      },
      {
        id: 2,
        module: "IT Infrastructure Assessment",
        title: "Import Bank-Approved 371-Control Catalogue",
        description: "Import and map approved infrastructure controls across the six assessment domains.",
        status: "OPEN",
        priority: "CRITICAL",
        owner: "IT Assurance Lead",
        dueDate: "2026-12-22",
        createdAt: now,
      },
      {
        id: 3,
        module: "Enterprise Risk",
        title: "Update Cyber Resilience Residual Risk Scores",
        description: "Review inherent and residual risk ratings following DR failover drill.",
        status: "OPEN",
        priority: "HIGH",
        owner: "Enterprise Risk Manager",
        dueDate: "2027-01-10",
        createdAt: now,
      },
      {
        id: 4,
        module: "Compliance",
        title: "Regulatory Reporting Attestation",
        description: "Confirm Q4 regulatory reporting deadlines and supporting evidence.",
        status: "CLOSED",
        priority: "MEDIUM",
        owner: "Compliance Officer",
        dueDate: "2026-12-05",
        createdAt: now,
      },
      {
        id: 5,
        module: "Control Management",
        title: "MFA Enforcement Control Testing",
        description: "Sample test administrative accounts for hardware-backed MFA enforcement.",
        status: "CLOSED",
        priority: "MEDIUM",
        owner: "Identity Governance",
        dueDate: "2026-12-01",
        createdAt: now,
      },
      {
        id: 6,
        module: "Third-Party Risk",
        title: "Payment Switch Vendor Annual Due Diligence",
        description: "Collect SOC 2 Type II report and business continuity test evidence.",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        owner: "Vendor Risk Team",
        dueDate: "2027-01-15",
        createdAt: now,
      },
    ],
    followUps: [
      {
        id: 1,
        findingId: 1,
        actionCode: "FUP-2026-001",
        actionTitle: "Automate dormant account disablement after 30 days",
        actionDescription: "Implement scheduled IAM deprovisioning job for inactive privileged accounts.",
        actionOwner: "IAM Operations",
        ownerEmail: null,
        dueDate: "2026-12-28",
        status: "OPEN",
        managementResponse: "Script under UAT validation.",
        verificationStatus: "PENDING",
        reminderEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        findingId: 1,
        actionCode: "FUP-2026-002",
        actionTitle: "Document DR call tree validation evidence",
        actionDescription: "Retain sign-off records for quarterly disaster recovery communication tests.",
        actionOwner: "IT Operations",
        ownerEmail: null,
        dueDate: "2026-12-10",
        status: "VERIFIED",
        managementResponse: "Signed test log uploaded.",
        verificationStatus: "VERIFIED",
        reminderEnabled: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    infraDomains: [
      {
        id: 1,
        code: "NETWORK",
        name: "Data Network",
        description: "Routers, switches, LAN, WAN/MPLS, wireless, voice and load balancing",
        control_count: 0,
      },
      {
        id: 2,
        code: "DR",
        name: "IT Disaster Recovery",
        description: "DR/NDR sites, replication, failover, call trees and recovery procedures",
        control_count: 0,
      },
      {
        id: 3,
        code: "FACILITIES",
        name: "Data Centre Facilities",
        description: "Facility design, power, cooling, fire protection, IBMS and physical security",
        control_count: 0,
      },
      {
        id: 4,
        code: "OPERATIONS",
        name: "Technology Operations",
        description: "Data centre operations, runbooks, change, incident and service reliability",
        control_count: 0,
      },
      {
        id: 5,
        code: "STORAGE",
        name: "Storage & Backup",
        description: "Storage arrays, SAN, backup platforms, capacity and storage recovery",
        control_count: 0,
      },
      {
        id: 6,
        code: "VIRTUALIZATION",
        name: "Virtualization",
        description: "Hypervisor configuration, capacity, connectivity, resilience and tooling",
        control_count: 0,
      },
    ],
    checklistTemplates: [],
    risks: [
      {
        id: 1,
        risk_code: "RSK-001",
        title: "Unauthorized Privileged Access",
        category: "Cybersecurity",
        description: "Risk of misuse or compromise of privileged administrative credentials.",
        owner: "CISO",
        inherent_likelihood: 4,
        inherent_impact: 5,
        residual_likelihood: 2,
        residual_impact: 4,
        treatment: "MITIGATE",
        status: "OPEN",
        created_at: now,
      },
      {
        id: 2,
        risk_code: "RSK-002",
        title: "Core Banking Failover Delay",
        category: "Operational Resilience",
        description: "Risk of exceeding RTO during regional data centre disruption.",
        owner: "Head of IT Infrastructure",
        inherent_likelihood: 3,
        inherent_impact: 5,
        residual_likelihood: 2,
        residual_impact: 4,
        treatment: "MITIGATE",
        status: "OPEN",
        created_at: now,
      },
    ],
    controls: [
      {
        id: 1,
        control_code: "CTL-IAM-01",
        title: "Quarterly Privileged Access Recertification",
        domain: "Access Control",
        description: "Managers review and certify all privileged entitlements quarterly.",
        owner: "IAM Team",
        criticality: "HIGH",
        active: true,
      },
    ],
    findings: [
      {
        id: 1,
        finding_code: "FND-2026-01",
        title: "Delayed deprovisioning of dormant service accounts",
        description: "Three non-interactive accounts remained active beyond 30 days.",
        severity: "HIGH",
        root_cause: "Manual offboarding handoff",
        recommendation: "Enforce automated 30-day inactivity lock.",
        engagement_id: 1,
        status: "OPEN",
        owner: "IAM Operations",
        created_at: now,
      },
    ],
    engagements: [
      {
        id: 1,
        audit_code: "AUD-2026-Q4",
        title: "Core Banking & IT General Controls Audit",
        audit_type: "IT Audit",
        scope: "Access management, change control, and backup operations",
        lead_auditor: "Chief Audit Executive",
        start_date: "2026-10-01",
        end_date: "2026-12-31",
        status: "IN_PROGRESS",
      },
    ],
    obligations: [
      {
        id: 1,
        reference_code: "NBE-RISK-01",
        title: "Annual IT Risk & Business Continuity Review",
        source: "Banking Supervision Directive",
        effective_date: "2026-01-01",
        owner: "Compliance Officer",
        status: "COMPLIANT",
      },
    ],
    vendors: [
      {
        id: 1,
        vendor_code: "VND-001",
        name: "National Payment Switch Provider",
        service_category: "Payment Infrastructure",
        criticality: "CRITICAL",
        owner: "Vendor Risk Manager",
        status: "ACTIVE",
      },
    ],
    evidence: [],
  };
}

const globalForStore = globalThis as unknown as { __grcStore?: GrcStore };

export function getStore(): GrcStore {
  if (!globalForStore.__grcStore) {
    globalForStore.__grcStore = createInitialStore();
  }
  return globalForStore.__grcStore;
}

export function issueTokens(username: string) {
  const store = getStore();
  const accessToken = crypto.randomBytes(32).toString("base64url");
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const now = Date.now();
  store.accessTokens.set(accessToken, {
    username,
    expiresAt: now + 60 * 60 * 1000,
  });
  store.refreshSessions.set(refreshToken, {
    username,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    revoked: false,
  });
  return { accessToken, refreshToken, username };
}

export function authenticate(req: NextRequest): string | NextResponse {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "unauthorized", message: "Authentication required" },
      { status: 401 }
    );
  }
  const token = header.slice(7).trim();
  const session = getStore().accessTokens.get(token);
  if (!session || session.expiresAt < Date.now()) {
    return NextResponse.json(
      { error: "unauthorized", message: "Invalid or expired token" },
      { status: 401 }
    );
  }
  return session.username;
}

export function nextId(): number {
  const store = getStore();
  store.nextId += 1;
  return store.nextId;
}

export function parseXlsxChecklist(buffer: Buffer): {
  rows: Array<{ ref: string | null; question: string; expectedEvidence: string | null; controlId: number | null }>;
  rejected: number;
} {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = buffer.subarray(nameStart, nameStart + nameLen).toString("utf8");
    const compressed = buffer.subarray(dataStart, dataStart + compSize);
    let content: Buffer | null = null;
    try {
      if (method === 0) content = compressed;
      else if (method === 8) content = zlib.inflateRawSync(compressed);
    } catch {
      content = null;
    }
    if (content) entries.set(fileName, content);
    offset = dataStart + compSize;
  }

  const sharedStrings: string[] = [];
  const sstBuf = entries.get("xl/sharedStrings.xml");
  if (sstBuf) {
    const sstXml = sstBuf.toString("utf8");
    const siMatches = sstXml.match(/<si>[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
      const text = tMatches
        .map((t) => t.replace(/<[^>]+>/g, ""))
        .join("")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      sharedStrings.push(text);
    }
  }

  const sheetBuf =
    entries.get("xl/worksheets/sheet1.xml") ||
    Array.from(entries.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet"))?.[1];
  if (!sheetBuf) {
    return { rows: [], rejected: 0 };
  }

  const sheetXml = sheetBuf.toString("utf8");
  const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) || [];
  const store = getStore();
  const parsedRows: Array<{
    ref: string | null;
    question: string;
    expectedEvidence: string | null;
    controlId: number | null;
  }> = [];
  let rejected = 0;

  rowMatches.forEach((rowXml, idx) => {
    if (idx === 0) return; // header row
    const cols: string[] = ["", "", "", ""];
    const cellMatches = rowXml.match(/<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
    for (const cellXml of cellMatches) {
      const refMatch = cellXml.match(/\br="([A-Z]+)\d+"/);
      const colLetters = refMatch?.[1] || "";
      const colIdx =
        colLetters === "A" ? 0 : colLetters === "B" ? 1 : colLetters === "C" ? 2 : colLetters === "D" ? 3 : -1;
      if (colIdx < 0) continue;
      const typeMatch = cellXml.match(/\bt="([^"]+)"/);
      const cellType = typeMatch?.[1] || "";
      const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
      const isMatch = cellXml.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>[\s\S]*?<\/is>/);
      let val = "";
      if (cellType === "s" && vMatch) {
        val = sharedStrings[Number(vMatch[1])] ?? "";
      } else if (isMatch) {
        val = isMatch[1];
      } else if (vMatch) {
        val = vMatch[1];
      }
      cols[colIdx] = val.trim();
    }
    const [ref, question, expectedEvidence, control] = cols;
    if (!question) {
      if (ref || expectedEvidence) rejected += 1;
      return;
    }
    let controlId: number | null = null;
    if (control) {
      const candidate = Number(control);
      if (Number.isInteger(candidate) && store.controls.some((c) => c.id === candidate)) {
        controlId = candidate;
      } else {
        rejected += 1;
      }
    }
    parsedRows.push({
      ref: ref || null,
      question,
      expectedEvidence: expectedEvidence || null,
      controlId,
    });
  });

  return { rows: parsedRows, rejected };
}
