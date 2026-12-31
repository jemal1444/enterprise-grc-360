"use client";

import Image from "next/image";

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

        <div className="hb-hero-grc-wrap">
          <Image
            src="/assets/grc360/grc-circle-emblem.png"
            alt="GRC — Governance, Risk, and Compliance"
            width={240}
            height={240}
            priority
            referrerPolicy="no-referrer"
            className="hb-hero-grc-img"
          />
        </div>

        <div className="hb-hero-copy">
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
      </div>
    </aside>
  );
}
