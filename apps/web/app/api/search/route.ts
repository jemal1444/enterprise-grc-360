import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export interface GlobalSearchResult {
  id: string;
  entityType: "CONTROL" | "RISK" | "FINDING" | "POLICY" | "OBLIGATION" | "APPROVAL" | "CYBER" | "IT_GRC";
  code: string;
  title: string;
  subtitle: string;
  status: string;
  targetModule: string;
  href?: string;
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || 24);
  const limit = Number.isFinite(limitParam) ? Math.min(50, Math.max(5, limitParam)) : 24;

  const store = getStore();
  const results: GlobalSearchResult[] = [];

  const matches = (parts: Array<string | null | undefined>) => {
    if (!q) return true;
    return parts.some((p) => String(p || "").toLowerCase().includes(q));
  };

  for (const r of store.risks) {
    if (matches([r.risk_code, r.title, r.category, r.owner, r.description])) {
      results.push({
        id: `risk-${r.id}`,
        entityType: "RISK",
        code: r.risk_code,
        title: r.title,
        subtitle: `${r.category || "Enterprise"} · Owner: ${r.owner || "Unassigned"}`,
        status: r.status || "OPEN",
        targetModule: "Enterprise Risk",
      });
    }
  }

  for (const c of store.controls.filter((x) => x.active !== false)) {
    if (matches([c.control_code, c.title, c.domain, c.owner, c.control_objective])) {
      results.push({
        id: `ctrl-${c.id}`,
        entityType: "CONTROL",
        code: c.control_code,
        title: c.title,
        subtitle: `${c.domain} · Weight ${c.risk_weight ?? 5}/10 · ${c.owner || "Unassigned"}`,
        status: c.criticality || "MEDIUM",
        targetModule: "Control Management",
        href: `/grc-catalog?q=${encodeURIComponent(c.control_code)}`,
      });
    }
  }

  for (const f of store.findings) {
    if (matches([f.finding_code, f.title, f.owner, f.severity, f.description])) {
      results.push({
        id: `finding-${f.id}`,
        entityType: "FINDING",
        code: f.finding_code,
        title: f.title,
        subtitle: `${f.severity} severity · Owner: ${f.owner || "Unassigned"}`,
        status: f.status || "OPEN",
        targetModule: "Audit Findings",
      });
    }
  }

  for (const p of store.policies || []) {
    if (matches([p.title, p.owner, p.category, p.status])) {
      results.push({
        id: `policy-${p.id}`,
        entityType: "POLICY",
        code: `POL-${p.id}`,
        title: p.title,
        subtitle: `${p.category || "Policy"} · Owner: ${p.owner || "Unassigned"}`,
        status: p.status || "ACTIVE",
        targetModule: "Policy Management",
      });
    }
  }

  for (const o of store.obligations || []) {
    if (matches([o.reference_code, o.title, o.source, o.owner])) {
      results.push({
        id: `obl-${o.id}`,
        entityType: "OBLIGATION",
        code: o.reference_code || `OBL-${o.id}`,
        title: o.title,
        subtitle: `${o.source || "Regulatory"} · Owner: ${o.owner || "Unassigned"}`,
        status: o.status || "NOT_ASSESSED",
        targetModule: "Compliance",
      });
    }
  }

  for (const a of store.approvalRequests || []) {
    if (matches([a.entity_code, a.entity_title, a.action_summary, a.maker_username])) {
      results.push({
        id: `approval-${a.id}`,
        entityType: "APPROVAL",
        code: a.entity_code,
        title: a.action_summary,
        subtitle: `${a.entity_type} · Maker: ${a.maker_username}`,
        status: a.status,
        targetModule: "__APPROVALS__",
      });
    }
  }

  for (const cap of store.cyberLandscape?.capabilities || []) {
    if (matches([cap.code, cap.name, cap.subdomain, cap.owner, cap.description, cap.frameworks.join(" ")])) {
      results.push({
        id: `cyber-${cap.id}`,
        entityType: "CYBER",
        code: cap.code,
        title: cap.name,
        subtitle: `Cyber Landscape 2027 · ${cap.subdomain} · ${cap.coveragePct}% cov.`,
        status: cap.status,
        targetModule: "Cybersecurity Landscape 2027",
      });
    }
  }

  for (const v of store.itGrc?.vulnerabilities || []) {
    if (matches([v.cveId, v.assetName, v.owner, v.severity, v.status])) {
      results.push({
        id: `itg-vuln-${v.id}`,
        entityType: "IT_GRC",
        code: v.cveId,
        title: `${v.assetName} vulnerability`,
        subtitle: `IT GRC 360 · ${v.severity} · Owner: ${v.owner}`,
        status: v.status,
        targetModule: "IT GRC Dashboard",
      });
    }
  }

  for (const fw of store.itGrc?.itFrameworks || []) {
    if (matches([fw.code, fw.name, fw.edition, fw.coverage, fw.owner])) {
      results.push({
        id: `itg-fw-${fw.id}`,
        entityType: "IT_GRC",
        code: fw.code,
        title: fw.name,
        subtitle: `IT GRC 360 · ${fw.edition} · ${fw.compliancePct}% compliant`,
        status: fw.legalStatus,
        targetModule: "IT GRC Dashboard",
      });
    }
  }

  // Prioritize exact code prefix matches when searching
  if (q) {
    results.sort((a, b) => {
      const aPrefix = a.code.toLowerCase().startsWith(q) ? 0 : 1;
      const bPrefix = b.code.toLowerCase().startsWith(q) ? 0 : 1;
      if (aPrefix !== bPrefix) return aPrefix - bPrefix;
      const aTitle = a.title.toLowerCase().startsWith(q) ? 0 : 1;
      const bTitle = b.title.toLowerCase().startsWith(q) ? 0 : 1;
      return aTitle - bTitle;
    });
  }

  return NextResponse.json({
    query: q,
    total: results.length,
    items: results.slice(0, limit),
  });
}
