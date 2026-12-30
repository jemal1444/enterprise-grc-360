"use client";

import Image from "next/image";
import {
  Bug,
  CircuitBoard,
  Cloud,
  FileSearch,
  Fingerprint,
  Flame,
  KeyRound,
  LockKeyhole,
  Radar,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const SECURITY_GLYPHS = [
  { Icon: CircuitBoard, label: "Cyber Architecture" },
  { Icon: ShieldCheck, label: "Security Shield" },
  { Icon: Radar, label: "Threat Detection" },
  { Icon: Cloud, label: "Cloud Security" },
  { Icon: Fingerprint, label: "Identity Assurance" },
  { Icon: Flame, label: "Firewall Protection" },
  { Icon: LockKeyhole, label: "Access Encryption" },
  { Icon: KeyRound, label: "Key Management" },
  { Icon: FileSearch, label: "Code & Log Audit" },
  { Icon: Terminal, label: "Cyber Operations" },
  { Icon: Server, label: "Infrastructure Risk" },
  { Icon: Bug, label: "Vulnerability Tracking" },
] as const;

interface LoginHeroPanelProps {
  headline?: string;
  subline?: string;
  bullets?: string[];
}

const DEFAULT_BULLETS = [
  "IT risk & regulatory compliance.",
  "Secure technology & digital operations.",
  "IT audit & cybersecurity assurance.",
];

export default function LoginHeroPanel({
  headline = "Govern with\nconfidence.",
  subline = "Unified governance, risk, and compliance for technology and digital operations.",
  bullets = DEFAULT_BULLETS,
}: LoginHeroPanelProps) {
  return (
    <aside className="hb-hero-panel" aria-label="Hijra Bank Technology GRC">
      <div className="hb-hero-inner">
        <div className="hb-hero-copy">
          <div className="hb-brand-lockup">
            <Image
              src="/assets/grc360/hijra-bank-emblem-v2.png"
              alt="Hijra Bank emblem"
              width={52}
              height={52}
              priority
              referrerPolicy="no-referrer"
              className="hb-brand-emblem"
            />
            <div className="hb-brand-text">
              <span className="hb-brand-am">ሂጅራ ባንክ</span>
              <span className="hb-brand-en">HIJRA BANK</span>
              <span className="hb-brand-ar" dir="rtl">
                بنك الهجرة
              </span>
            </div>
          </div>

          <h2 className="hb-hero-kicker">TECHNOLOGY GRC</h2>
          <p className="hb-hero-subline">{subline}</p>

          <h1 className="hb-hero-headline">
            {headline.split("\n").map((line, i) => (
              <span key={i} className="hb-hero-line">
                {line}
              </span>
            ))}
          </h1>

          <ul className="hb-hero-bullets">
            {bullets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="hb-hero-icons" aria-hidden="true">
          {SECURITY_GLYPHS.map(({ Icon, label }) => (
            <div key={label} className="hb-glyph-tile" title={label}>
              <Icon size={21} strokeWidth={1.65} />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
