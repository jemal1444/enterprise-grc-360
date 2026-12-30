"use client";

import { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ["Ctrl / ⌘", "K"], description: "Open global command search across modules and records" },
  { keys: ["N"], description: "Quick-create a new GRC or audit work item from any view" },
  { keys: ["A"], description: "Open the Workspace Activity & Change Log drawer" },
  { keys: ["D"], description: "Toggle compact analyst density mode" },
  { keys: ["?"], description: "Show this keyboard shortcuts guide" },
  { keys: ["Esc"], description: "Close the active modal, drawer, or command palette" },
];

export default function KeyboardShortcutsModal({
  open,
  onClose,
}: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts Guide"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal ks-modal">
        <div className="modal-top">
          <div>
            <div className="eyebrow">
              <Keyboard size={12} /> ANALYST PRODUCTIVITY
            </div>
            <h2>Keyboard Shortcuts</h2>
            <p>Navigate and triage GRC work queues faster from anywhere in the workspace.</p>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close shortcuts guide">
            <X size={18} />
          </button>
        </div>

        <div className="ks-list">
          {SHORTCUTS.map((s) => (
            <div key={s.description} className="ks-row">
              <span className="ks-desc">{s.description}</span>
              <span className="ks-keys">
                {s.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </div>
          ))}
        </div>

        <div className="actions">
          <button type="button" className="primary" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
