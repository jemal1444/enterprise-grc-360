import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import {
  CYBER_PILLARS,
  type CyberCapabilityRecord,
  type CyberCapabilityStatus,
  type CyberPillarId,
  type CyberPriority,
} from "@/lib/cyber-landscape-data";

const VALID_PILLARS = new Set<CyberPillarId>(["GRC", "DEFENSE", "OFFENSE", "ARCHITECTURE", "RESILIENCE"]);
const VALID_STATUSES = new Set<CyberCapabilityStatus>([
  "IMPLEMENTED",
  "IN_PROGRESS",
  "PLANNED",
  "AT_RISK",
  "NOT_STARTED",
]);
const VALID_PRIORITIES = new Set<CyberPriority>(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const state = store.cyberLandscape;
  const caps = state.capabilities;

  const pillarSummaries = CYBER_PILLARS.map((pillar) => {
    const items = caps.filter((c) => c.pillarId === pillar.id);
    const total = items.length;
    const avgCoveragePct = total
      ? Math.round(items.reduce((sum, c) => sum + c.coveragePct, 0) / total)
      : 0;
    const avgMaturity = total
      ? Number((items.reduce((sum, c) => sum + c.maturityLevel, 0) / total).toFixed(2))
      : 0;
    const implemented = items.filter((c) => c.status === "IMPLEMENTED").length;
    const inProgress = items.filter((c) => c.status === "IN_PROGRESS").length;
    const planned = items.filter((c) => c.status === "PLANNED").length;
    const atRisk = items.filter((c) => c.status === "AT_RISK").length;
    const notStarted = items.filter((c) => c.status === "NOT_STARTED").length;

    const subdomains = pillar.subdomains.map((sub) => {
      const subItems = items.filter((c) => c.subdomain === sub);
      const subAvgCov = subItems.length
        ? Math.round(subItems.reduce((s, c) => s + c.coveragePct, 0) / subItems.length)
        : 0;
      const subAvgMat = subItems.length
        ? Number((subItems.reduce((s, c) => s + c.maturityLevel, 0) / subItems.length).toFixed(1))
        : 0;
      return {
        name: sub,
        count: subItems.length,
        avgCoveragePct: subAvgCov,
        avgMaturity: subAvgMat,
        atRiskCount: subItems.filter((c) => c.status === "AT_RISK").length,
      };
    });

    return {
      id: pillar.id,
      name: pillar.name,
      shortName: pillar.shortName,
      accent: pillar.accent,
      count: total,
      avgCoveragePct,
      avgMaturity,
      implemented,
      inProgress,
      planned,
      atRisk,
      notStarted,
      subdomains,
    };
  });

  const totalCapabilities = caps.length;
  const overallCoveragePct = totalCapabilities
    ? Math.round(caps.reduce((sum, c) => sum + c.coveragePct, 0) / totalCapabilities)
    : 0;
  const overallMaturity = totalCapabilities
    ? Number((caps.reduce((sum, c) => sum + c.maturityLevel, 0) / totalCapabilities).toFixed(2))
    : 0;

  return NextResponse.json({
    edition: state.edition,
    updatedAt: state.updatedAt,
    updatedBy: state.updatedBy,
    summary: {
      totalCapabilities,
      overallCoveragePct,
      overallMaturity,
      implementedCount: caps.filter((c) => c.status === "IMPLEMENTED").length,
      inProgressCount: caps.filter((c) => c.status === "IN_PROGRESS").length,
      plannedCount: caps.filter((c) => c.status === "PLANNED").length,
      atRiskCount: caps.filter((c) => c.status === "AT_RISK").length,
      notStartedCount: caps.filter((c) => c.status === "NOT_STARTED").length,
      linkedRisksCount: store.risks.length,
      linkedFindingsOpen: store.findings.filter(
        (f) => !["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase())
      ).length,
      linkedIncidentsActive: store.incidents.filter(
        (i) => String(i.status || "").toUpperCase() !== "CLOSED"
      ).length,
      linkedControlsCount: store.controls.length,
    },
    pillarSummaries,
    capabilities: caps,
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"],
    "Only GRC Administrators, Internal Auditors, IS Security Officers, or IT Risk Managers can add Cybersecurity Landscape capabilities."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as Partial<CyberCapabilityRecord> | null;
  if (!body || !body.name?.trim() || !body.pillarId || !VALID_PILLARS.has(body.pillarId)) {
    return NextResponse.json(
      { message: "Valid capability name and pillarId are required." },
      { status: 400 }
    );
  }

  const pillar = CYBER_PILLARS.find((p) => p.id === body.pillarId)!;
  const subdomain =
    body.subdomain?.trim() && pillar.subdomains.includes(body.subdomain.trim())
      ? body.subdomain.trim()
      : pillar.subdomains[0];
  const status: CyberCapabilityStatus =
    body.status && VALID_STATUSES.has(body.status) ? body.status : "PLANNED";
  const priority: CyberPriority =
    body.priority && VALID_PRIORITIES.has(body.priority) ? body.priority : "MEDIUM";
  const maturityRaw = Number(body.maturityLevel);
  const maturityLevel = (
    Number.isInteger(maturityRaw) && maturityRaw >= 1 && maturityRaw <= 5 ? maturityRaw : 2
  ) as 1 | 2 | 3 | 4 | 5;
  const covRaw = Number(body.coveragePct);
  const coveragePct = Number.isFinite(covRaw)
    ? Math.max(0, Math.min(100, Math.round(covRaw)))
    : 25;

  const store = getStore();
  const pillarCount = store.cyberLandscape.capabilities.filter((c) => c.pillarId === body.pillarId).length;
  const prefix = body.pillarId.slice(0, 3);
  const today = new Date().toISOString().slice(0, 10);

  const created: CyberCapabilityRecord = {
    id: nextId(),
    code: body.code?.trim() || `CYB-${prefix}-${String(pillarCount + 1).padStart(2, "0")}`,
    pillarId: body.pillarId,
    subdomain,
    name: body.name.trim(),
    description: body.description?.trim() || "Custom cybersecurity capability tracked in the 2027 landscape.",
    status,
    maturityLevel,
    coveragePct,
    priority,
    owner: body.owner?.trim() || "Chief Information Security Officer",
    targetDate: body.targetDate?.trim() || "2027-09-30",
    lastAssessed: today,
    evidenceRef: body.evidenceRef?.trim() || "",
    frameworks: Array.isArray(body.frameworks)
      ? body.frameworks.map((f) => String(f).trim()).filter(Boolean)
      : ["NIST CSF 2.0"],
    linkedModule: body.linkedModule?.trim() || undefined,
    notes: body.notes?.trim() || "",
    isCustom: true,
  };

  store.cyberLandscape.capabilities.push(created);
  store.cyberLandscape.updatedAt = new Date().toISOString();
  store.cyberLandscape.updatedBy = session.displayName || session.username;

  return NextResponse.json({ item: created }, { status: 201 });
}
