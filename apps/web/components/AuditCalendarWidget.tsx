"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
} from "lucide-react";

export interface CalendarEngagement {
  id: number;
  audit_code: string;
  title: string;
  entity_name: string | null;
  risk_rating: string;
  lead_auditor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
}

export interface CalendarFinding {
  id: number;
  finding_code: string;
  title: string;
  severity: string;
  owner: string | null;
  status: string;
  due_date: string | null;
}

export interface CalendarFollowUp {
  id: number;
  actionCode: string | null;
  actionTitle: string;
  actionOwner: string;
  dueDate: string | null;
  status: string;
}

interface Props {
  engagements: CalendarEngagement[];
  findings: CalendarFinding[];
  followUps: CalendarFollowUp[];
  onNavigate: (view: string) => void;
}

type FilterKind = "ALL" | "FIELDWORK" | "DEADLINE";
type EventTone = "fieldwork" | "planned" | "deadline" | "overdue" | "completed";

interface DayEvent {
  id: string;
  kind: "FIELDWORK" | "DEADLINE";
  tone: EventTone;
  shortLabel: string;
  title: string;
  refCode: string;
  owner: string;
  meta: string;
  statusLabel: string;
  targetView: string;
  sortRank: number;
}

interface MonthMilestone {
  date: string;
  event: DayEvent;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const emptySubscribe = () => () => {};

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const dt = new Date(year, monthZeroBased, day);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseYearMonth(ym: string): { year: number; month: number } {
  const [yStr, mStr] = ym.split("-");
  const year = Number(yStr) || 2026;
  const month = Math.min(12, Math.max(1, Number(mStr) || 12)) - 1;
  return { year, month };
}

function shiftYearMonth(ym: string, deltaMonths: number): string {
  const { year, month } = parseYearMonth(ym);
  const dt = new Date(year, month + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

function formatReadableDate(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, m, d] = parts;
  return `${MONTH_NAMES[m - 1] ?? ""} ${d}, ${y}`;
}

function formatLabel(val: string | null | undefined): string {
  if (!val) return "Open";
  return val.replaceAll("_", " ");
}

export default function AuditCalendarWidget({
  engagements,
  findings,
  followUps,
  onNavigate,
}: Props) {
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    () => getLocalTodayIso(),
    () => "2026-12-14"
  );

  const [userMonth, setUserMonth] = useState<string | null>(null);
  const [userSelectedDate, setUserSelectedDate] = useState<string | null>(null);
  const [filterKind, setFilterKind] = useState<FilterKind>("ALL");

  const activeMonth = userMonth ?? todayIso.slice(0, 7);
  const selectedDate =
    userSelectedDate ??
    (todayIso.startsWith(activeMonth) ? todayIso : `${activeMonth}-01`);

  const { year, month } = useMemo(() => parseYearMonth(activeMonth), [activeMonth]);
  const monthLabel = `${MONTH_NAMES[month]} ${year}`;

  const gridDays = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    const cells: Array<{ iso: string; dayNum: number; outside: boolean }> = [];
    for (let i = 0; i < totalCells; i++) {
      const offsetDay = i - firstWeekday + 1;
      const dt = new Date(year, month, offsetDay);
      const iso = toIsoDate(year, month, offsetDay);
      cells.push({
        iso,
        dayNum: dt.getDate(),
        outside: dt.getMonth() !== month,
      });
    }
    return cells;
  }, [year, month]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, DayEvent[]>();
    const pushEvent = (iso: string, ev: DayEvent) => {
      const list = map.get(iso);
      if (list) list.push(ev);
      else map.set(iso, [ev]);
    };

    const gridStart = gridDays[0]?.iso ?? `${activeMonth}-01`;
    const gridEnd = gridDays[gridDays.length - 1]?.iso ?? `${activeMonth}-31`;

    // 1. Audit engagements: start/end milestones and scheduled fieldwork windows
    for (const eng of engagements) {
      const start = eng.start_date;
      const end = eng.end_date || eng.start_date;
      if (!start || !end) continue;

      const statusUpper = eng.status.toUpperCase();
      const tone: EventTone =
        statusUpper === "COMPLETED"
          ? "completed"
          : statusUpper === "PLANNED"
            ? "planned"
            : "fieldwork";

      const targetView =
        statusUpper === "PLANNED" ? "Audit Plan & Universe" : "Fieldwork & Checklists";

      for (const cell of gridDays) {
        if (cell.iso < start || cell.iso > end) continue;
        const isStart = cell.iso === start;
        const isEnd = cell.iso === end && start !== end;
        const shortLabel = isStart
          ? `Start ${eng.audit_code}`
          : isEnd
            ? `Close ${eng.audit_code}`
            : `${eng.audit_code} ${statusUpper === "PLANNED" ? "Plan" : "Fieldwork"}`;

        pushEvent(cell.iso, {
          id: `eng-${eng.id}-${cell.iso}`,
          kind: "FIELDWORK",
          tone,
          shortLabel,
          title: eng.title,
          refCode: eng.audit_code,
          owner: eng.lead_auditor || "Internal Audit",
          meta: isStart
            ? `Scheduled kickoff (${start} → ${end})`
            : isEnd
              ? `Target fieldwork close (${start} → ${end})`
              : `Fieldwork window (${start} → ${end})`,
          statusLabel: formatLabel(eng.status),
          targetView,
          sortRank: isStart || isEnd ? 1 : 3,
        });
      }
    }

    // 2. Audit finding milestone deadlines
    for (const f of findings) {
      if (!f.due_date || f.due_date < gridStart || f.due_date > gridEnd) continue;
      const closed = ["VERIFIED", "CLOSED"].includes(f.status.toUpperCase());
      const isOverdue = !closed && f.due_date < todayIso;
      const tone: EventTone = closed ? "completed" : isOverdue ? "overdue" : "deadline";

      pushEvent(f.due_date, {
        id: `fnd-${f.id}`,
        kind: "DEADLINE",
        tone,
        shortLabel: `${f.finding_code} Due`,
        title: f.title,
        refCode: f.finding_code,
        owner: f.owner || "Unassigned",
        meta: `${f.severity} finding remediation deadline`,
        statusLabel: isOverdue ? "OVERDUE" : formatLabel(f.status),
        targetView: "Findings Register",
        sortRank: isOverdue ? 0 : 2,
      });
    }

    // 3. Remediation follow-up milestone deadlines
    for (const fu of followUps) {
      if (!fu.dueDate || fu.dueDate < gridStart || fu.dueDate > gridEnd) continue;
      const closed = ["VERIFIED", "CLOSED"].includes(fu.status.toUpperCase());
      const isOverdue = !closed && fu.dueDate < todayIso;
      const tone: EventTone = closed ? "completed" : isOverdue ? "overdue" : "deadline";
      const code = fu.actionCode || `FUP-${fu.id}`;

      pushEvent(fu.dueDate, {
        id: `fup-${fu.id}`,
        kind: "DEADLINE",
        tone,
        shortLabel: `${code} Due`,
        title: fu.actionTitle,
        refCode: code,
        owner: fu.actionOwner || "Action Owner",
        meta: "Remediation action milestone",
        statusLabel: isOverdue ? "OVERDUE" : formatLabel(fu.status),
        targetView: "Findings Register",
        sortRank: isOverdue ? 0 : 2,
      });
    }

    for (const [iso, list] of map.entries()) {
      list.sort((a, b) => a.sortRank - b.sortRank || a.refCode.localeCompare(b.refCode));
      map.set(iso, list);
    }

    return map;
  }, [engagements, findings, followUps, gridDays, activeMonth, todayIso]);

  const monthStats = useMemo(() => {
    const monthStart = `${activeMonth}-01`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const monthEnd = `${activeMonth}-${String(lastDay).padStart(2, "0")}`;

    let activeAudits = 0;
    for (const eng of engagements) {
      const start = eng.start_date;
      const end = eng.end_date || eng.start_date;
      if (start && end && start <= monthEnd && end >= monthStart) {
        activeAudits += 1;
      }
    }

    const deadlines: MonthMilestone[] = [];
    for (const [iso, list] of eventsByDate.entries()) {
      if (!iso.startsWith(activeMonth)) continue;
      for (const ev of list) {
        if (ev.kind === "DEADLINE" || ev.shortLabel.startsWith("Start ") || ev.shortLabel.startsWith("Close ")) {
          deadlines.push({ date: iso, event: ev });
        }
      }
    }
    deadlines.sort((a, b) => a.date.localeCompare(b.date) || a.event.sortRank - b.event.sortRank);

    const overdueCount = deadlines.filter((d) => d.event.tone === "overdue").length;

    return {
      activeAudits,
      milestoneCount: deadlines.length,
      overdueCount,
      milestones: deadlines,
    };
  }, [activeMonth, year, month, engagements, eventsByDate]);

  const selectedDayEvents = useMemo(() => {
    const all = eventsByDate.get(selectedDate) ?? [];
    if (filterKind === "ALL") return all;
    return all.filter((ev) => ev.kind === filterKind);
  }, [eventsByDate, selectedDate, filterKind]);

  function handleStepMonth(delta: number) {
    const nextMonth = shiftYearMonth(activeMonth, delta);
    setUserMonth(nextMonth);
    setUserSelectedDate(nextMonth === todayIso.slice(0, 7) ? todayIso : `${nextMonth}-01`);
  }

  function handleJumpToday() {
    setUserMonth(todayIso.slice(0, 7));
    setUserSelectedDate(todayIso);
  }

  return (
    <div className="panel ia-cal-panel">
      <div className="ia-cal-head">
        <div className="panel-head" style={{ gap: 10 }}>
          <span className="panel-icon teal">
            <CalendarDays size={16} />
          </span>
          <div>
            <h3>Fieldwork &amp; milestone calendar</h3>
            <p>Scheduled audit fieldwork windows, engagement cutoffs and remediation deadlines</p>
          </div>
        </div>

        <div className="ia-cal-controls">
          <div className="segmented-control" role="group" aria-label="Calendar event filter">
            {(
              [
                ["ALL", "All"],
                ["FIELDWORK", "Fieldwork"],
                ["DEADLINE", "Deadlines"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={filterKind === val ? "seg-btn active" : "seg-btn"}
                onClick={() => setFilterKind(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ia-cal-nav">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => handleStepMonth(-1)}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="ia-cal-month-lbl">{monthLabel}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => handleStepMonth(1)}
            >
              <ChevronRight size={14} />
            </button>
            <button type="button" onClick={handleJumpToday}>
              Today
            </button>
          </div>
        </div>
      </div>

      <div className="ia-cal-layout">
        <div>
          <div className="ia-cal-grid-wrap">
            <div className="ia-cal-weekdays">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="ia-cal-days">
              {gridDays.map((cell) => {
                const rawEvents = eventsByDate.get(cell.iso) ?? [];
                const visibleEvents =
                  filterKind === "ALL"
                    ? rawEvents
                    : rawEvents.filter((ev) => ev.kind === filterKind);
                const topEvents = visibleEvents.slice(0, 2);
                const extraCount = visibleEvents.length - topEvents.length;

                const cellClasses = [
                  "ia-cal-cell",
                  cell.outside ? "outside" : "",
                  cell.iso === todayIso ? "today" : "",
                  cell.iso === selectedDate ? "selected" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={cellClasses}
                    onClick={() => {
                      setUserSelectedDate(cell.iso);
                      if (cell.outside) {
                        setUserMonth(cell.iso.slice(0, 7));
                      }
                    }}
                  >
                    <div className="ia-cal-day-top">
                      <span className="ia-cal-day-num tabular-nums">{cell.dayNum}</span>
                      {visibleEvents.length > 0 && (
                        <span className="ia-cal-count-dot tabular-nums">
                          {visibleEvents.length}
                        </span>
                      )}
                    </div>
                    <div className="ia-cal-bars">
                      {topEvents.map((ev) => (
                        <span
                          key={ev.id}
                          className={`ia-cal-pill ${ev.tone}`}
                          title={`${ev.refCode}: ${ev.title}`}
                        >
                          {ev.shortLabel}
                        </span>
                      ))}
                      {extraCount > 0 && (
                        <span className="ia-cal-more tabular-nums">+{extraCount} more</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ia-cal-legend">
            <span>
              <i style={{ background: "#4b7ebc" }} /> Active fieldwork
            </span>
            <span>
              <i style={{ background: "#7861cf" }} /> Planned audit
            </span>
            <span>
              <i style={{ background: "#e27b36" }} /> Milestone due
            </span>
            <span>
              <i style={{ background: "#d34b59" }} /> Overdue deadline
            </span>
            <span>
              <i style={{ background: "#25a47e" }} /> Completed / Verified
            </span>
          </div>
        </div>

        <aside className="ia-cal-agenda">
          <div className="ia-cal-summary-strip">
            <div className="ia-cal-stat">
              <small>Scheduled audits ({MONTH_NAMES[month].slice(0, 3)})</small>
              <b className="tabular-nums">{monthStats.activeAudits}</b>
            </div>
            <div className="ia-cal-stat">
              <small>Key milestones</small>
              <b className="tabular-nums">
                {monthStats.milestoneCount}
                {monthStats.overdueCount > 0 && (
                  <span className="ia-overdue-flag">{monthStats.overdueCount} overdue</span>
                )}
              </b>
            </div>
          </div>

          <div className="ia-cal-agenda-head">
            <b>{formatReadableDate(selectedDate)}</b>
            <span className="tabular-nums">
              {selectedDayEvents.length} {selectedDayEvents.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="ia-cal-event-list">
            {selectedDayEvents.length > 0 ? (
              selectedDayEvents.map((ev) => (
                <div className="ia-cal-event-card" key={ev.id}>
                  <div className="ia-cal-event-top">
                    <span className={`ia-cal-pill ${ev.tone}`} style={{ width: "auto" }}>
                      {ev.refCode} · {ev.statusLabel}
                    </span>
                    <button
                      type="button"
                      className="ia-link-btn"
                      onClick={() => onNavigate(ev.targetView)}
                    >
                      Open <ArrowUpRight size={12} />
                    </button>
                  </div>
                  <div className="ia-cal-event-title">{ev.title}</div>
                  <div className="ia-cal-event-meta">
                    <span>
                      {ev.kind === "FIELDWORK" ? (
                        <ClipboardCheck size={11} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />
                      ) : ev.tone === "overdue" ? (
                        <AlertTriangle size={11} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />
                      ) : (
                        <Clock3 size={11} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />
                      )}
                      {ev.meta}
                    </span>
                    <span>{ev.owner}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="ia-cal-event-card">
                <div className="ia-cal-event-title">No scheduled items on this day</div>
                <div className="ia-cal-event-meta">
                  <span>Select a highlighted date or browse this month&apos;s key milestones below.</span>
                </div>
              </div>
            )}

            {monthStats.milestones.length > 0 && (
              <>
                <div className="ia-cal-agenda-head" style={{ marginTop: 4 }}>
                  <b>Month milestones</b>
                  <span>{MONTH_NAMES[month]}</span>
                </div>
                {monthStats.milestones.slice(0, 6).map((m) => (
                  <button
                    key={`${m.date}-${m.event.id}`}
                    type="button"
                    className="ia-cal-event-card"
                    style={{ textAlign: "left" }}
                    onClick={() => setUserSelectedDate(m.date)}
                  >
                    <div className="ia-cal-event-top">
                      <span className={`ia-cal-pill ${m.event.tone}`} style={{ width: "auto" }}>
                        {m.event.shortLabel}
                      </span>
                      <span className="mono-cell tabular-nums">{m.date}</span>
                    </div>
                    <div className="ia-cal-event-title">{m.event.title}</div>
                  </button>
                ))}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
