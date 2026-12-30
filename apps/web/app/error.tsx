"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, ShieldCheck } from "lucide-react";
import { clearClientSession } from "@/lib/client-session";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Hijra Bank Technology GRC client error:", error);
  }, [error]);

  function handleResetSession() {
    clearClientSession();
    reset();
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#f5f7fb",
        color: "#18243a",
      }}
    >
      <div
        className="panel"
        style={{
          width: "min(520px, 100%)",
          padding: 28,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "#fff1f2",
              color: "#dc2626",
              display: "grid",
              placeItems: "center",
            }}
          >
            <AlertTriangle size={20} />
          </span>
          <div>
            <div className="eyebrow" style={{ marginBottom: 2 }}>
              HIJRA BANK · TECHNOLOGY GRC
            </div>
            <h2 style={{ margin: 0, fontSize: 18, color: "#182e4b" }}>
              Workspace view could not be rendered
            </h2>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 12, color: "#53667d", lineHeight: 1.55 }}>
          {error?.message ||
            "A client-side data mismatch occurred while loading the workspace."}
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="primary" onClick={handleResetSession}>
            <RefreshCw size={15} /> Reset session &amp; retry
          </button>
          <button type="button" className="secondary" onClick={() => reset()}>
            <ShieldCheck size={15} /> Reload view
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.assign("/?view=Overview");
              }
            }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    </main>
  );
}
