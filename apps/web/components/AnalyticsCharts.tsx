"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon, RotateCcw, Users } from "lucide-react";

export interface AnalyticsWorkItem {
  id: number;
  module: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  owner?: string;
  dueDate?: string;
}

export type AnalyticsFilter =
  | { type: "owner"; value: string }
  | { type: "priority"; value: string }
  | { type: "module"; value: string }
  | null;

interface AnalyticsChartsProps {
  items: AnalyticsWorkItem[];
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  activeFilter: AnalyticsFilter;
  onSelectFilter: (filter: AnalyticsFilter) => void;
  onNewWorkItem: () => void;
}

const PRIORITY_META: Array<{ key: string; label: string; color: string }> = [
  { key: "CRITICAL", label: "Critical", color: "#e35d68" },
  { key: "HIGH", label: "High", color: "#e27b36" },
  { key: "MEDIUM", label: "Medium", color: "#4385d5" },
  { key: "LOW", label: "Low", color: "#249d91" },
];

const STATUS_OPTIONS = [
  { key: "ALL", label: "All statuses" },
  { key: "OPEN", label: "Open" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "CLOSED", label: "Closed" },
];

const STATUS_COLORS = {
  open: "#7861cf",
  inProgress: "#4385d5",
  closed: "#249d91",
};

const emptySubscribe = () => () => {};

export default function AnalyticsCharts({
  items,
  statusFilter,
  onStatusFilterChange,
  activeFilter,
  onSelectFilter,
  onNewWorkItem,
}: AnalyticsChartsProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const scopedItems = useMemo(() => {
    if (statusFilter === "ALL") return items;
    return items.filter((item) => (item.status || "OPEN").toUpperCase() === statusFilter);
  }, [items, statusFilter]);

  const priorityData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of scopedItems) {
      const key = (item.priority || "MEDIUM").toUpperCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return PRIORITY_META.map((p) => {
      const count = counts.get(p.key) || 0;
      const pct = scopedItems.length ? Math.round((count / scopedItems.length) * 100) : 0;
      return { ...p, count, pct };
    }).filter((p) => p.count > 0);
  }, [scopedItems]);

  const ownerData = useMemo(() => {
    const grouped = new Map<
      string,
      { owner: string; open: number; inProgress: number; closed: number; total: number }
    >();
    for (const item of scopedItems) {
      const ownerName = item.owner?.trim() || "Unassigned";
      const current = grouped.get(ownerName) || {
        owner: ownerName,
        open: 0,
        inProgress: 0,
        closed: 0,
        total: 0,
      };
      const st = (item.status || "OPEN").toUpperCase();
      if (st === "CLOSED") current.closed += 1;
      else if (st === "IN_PROGRESS") current.inProgress += 1;
      else current.open += 1;
      current.total += 1;
      grouped.set(ownerName, current);
    }
    return Array.from(grouped.values())
      .sort((a, b) => b.total - a.total || a.owner.localeCompare(b.owner))
      .map((entry) => ({
        ...entry,
        shortOwner:
          entry.owner.length > 16 ? `${entry.owner.slice(0, 15)}…` : entry.owner,
      }));
  }, [scopedItems]);

  const moduleData = useMemo(() => {
    const grouped = new Map<
      string,
      { module: string; open: number; inProgress: number; closed: number; total: number }
    >();
    for (const item of scopedItems) {
      const moduleName = item.module?.trim() || "General";
      const current = grouped.get(moduleName) || {
        module: moduleName,
        open: 0,
        inProgress: 0,
        closed: 0,
        total: 0,
      };
      const st = (item.status || "OPEN").toUpperCase();
      if (st === "CLOSED") current.closed += 1;
      else if (st === "IN_PROGRESS") current.inProgress += 1;
      else current.open += 1;
      current.total += 1;
      grouped.set(moduleName, current);
    }
    return Array.from(grouped.values()).sort(
      (a, b) => b.total - a.total || a.module.localeCompare(b.module)
    );
  }, [scopedItems]);

  const toggleFilter = (type: "owner" | "priority" | "module", value: string) => {
    if (activeFilter && activeFilter.type === type && activeFilter.value === value) {
      onSelectFilter(null);
    } else {
      onSelectFilter({ type, value });
    }
  };

  return (
    <section className="analytics-section" aria-label="Work item analytics">
      <div className="analytics-toolbar">
        <div>
          <h2>Work item distribution analytics</h2>
          <p>
            Portfolio breakdown across owners, priority tiers, and GRC capability modules. Click any bar or slice to filter the queue below.
          </p>
        </div>
        <div className="analytics-controls">
          <div className="segmented-control" role="group" aria-label="Filter analytics by status">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={statusFilter === opt.key ? "seg-btn active" : "seg-btn"}
                onClick={() => onStatusFilterChange(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {activeFilter && (
            <button
              type="button"
              className="filter-btn"
              onClick={() => onSelectFilter(null)}
            >
              <RotateCcw size={13} />
              Clear {activeFilter.type}: {activeFilter.value}
            </button>
          )}
        </div>
      </div>

      {!scopedItems.length ? (
        <div className="panel analytics-empty">
          <BarChart3 size={24} />
          <b>No work items match the selected status filter</b>
          <small>
            {items.length === 0
              ? "Create your first work item to populate owner, priority, and module charts."
              : "Switch back to All statuses to view the full portfolio distribution."}
          </small>
          <div className="analytics-empty-actions">
            {items.length === 0 ? (
              <button type="button" className="primary" onClick={onNewWorkItem}>
                Create work item
              </button>
            ) : (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  onStatusFilterChange("ALL");
                  onSelectFilter(null);
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="analytics-grid">
            <div className="panel chart-panel">
              <div className="panel-head">
                <div>
                  <h3>Distribution by priority</h3>
                  <p>Share of {scopedItems.length} work items across severity tiers</p>
                </div>
                <span className="panel-icon orange">
                  <PieChartIcon size={17} />
                </span>
              </div>

              <div className="pie-layout">
                <div className="chart-box chart-pie">
                  {isClient ? (
                    <ResponsiveContainer width="100%" height={235}>
                      <PieChart>
                        <Pie
                          data={priorityData}
                          dataKey="count"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={3}
                          onClick={(entry) => {
                            if (entry && typeof entry.key === "string") {
                              toggleFilter("priority", entry.key);
                            }
                          }}
                          style={{ cursor: "pointer" }}
                        >
                          {priorityData.map((entry) => {
                            const dimmed =
                              activeFilter?.type === "priority" &&
                              activeFilter.value !== entry.key;
                            return (
                              <Cell
                                key={entry.key}
                                fill={entry.color}
                                opacity={dimmed ? 0.35 : 1}
                                stroke="#ffffff"
                                strokeWidth={2}
                              />
                            );
                          })}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [`${value ?? 0} items`, String(name ?? "")]}
                          contentStyle={{
                            borderRadius: 8,
                            border: "1px solid #e8edf3",
                            fontSize: 11,
                            boxShadow: "0 8px 20px rgba(24,36,58,0.08)",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="chart-skeleton" />
                  )}
                </div>

                <div className="pie-legend">
                  {priorityData.map((entry) => {
                    const selected =
                      activeFilter?.type === "priority" && activeFilter.value === entry.key;
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        className={selected ? "pie-legend-row selected" : "pie-legend-row"}
                        onClick={() => toggleFilter("priority", entry.key)}
                      >
                        <i style={{ background: entry.color }} />
                        <span>{entry.label}</span>
                        <b className="tabular-nums">
                          {entry.count} <small>({entry.pct}%)</small>
                        </b>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="panel chart-panel">
              <div className="panel-head">
                <div>
                  <h3>Distribution by owner</h3>
                  <p>Assigned workload segmented by remediation status</p>
                </div>
                <span className="panel-icon">
                  <Users size={17} />
                </span>
              </div>

              <div className="chart-box">
                {isClient ? (
                  <ResponsiveContainer width="100%" height={245}>
                    <BarChart
                      data={ownerData}
                      margin={{ top: 12, right: 12, left: -18, bottom: 8 }}
                      onClick={(state) => {
                        const label = state?.activeLabel;
                        if (typeof label === "string") {
                          const match = ownerData.find((d) => d.shortOwner === label);
                          if (match) toggleFilter("owner", match.owner);
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                      <XAxis
                        dataKey="shortOwner"
                        tick={{ fontSize: 10, fill: "#68788c" }}
                        axisLine={{ stroke: "#e8edf3" }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: "#8491a2" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        labelFormatter={(label) => {
                          const match = ownerData.find((d) => d.shortOwner === label);
                          return match ? match.owner : String(label);
                        }}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #e8edf3",
                          fontSize: 11,
                          boxShadow: "0 8px 20px rgba(24,36,58,0.08)",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                      <Bar
                        dataKey="open"
                        name="Open"
                        stackId="owner"
                        fill={STATUS_COLORS.open}
                        style={{ cursor: "pointer" }}
                      />
                      <Bar
                        dataKey="inProgress"
                        name="In progress"
                        stackId="owner"
                        fill={STATUS_COLORS.inProgress}
                        style={{ cursor: "pointer" }}
                      />
                      <Bar
                        dataKey="closed"
                        name="Closed"
                        stackId="owner"
                        fill={STATUS_COLORS.closed}
                        radius={[4, 4, 0, 0]}
                        style={{ cursor: "pointer" }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="chart-skeleton" />
                )}
              </div>
            </div>
          </div>

          <div className="panel chart-panel chart-panel-wide">
            <div className="panel-head">
              <div>
                <h3>Distribution by module</h3>
                <p>
                  Work item volume across {moduleData.length} active capability areas
                </p>
              </div>
              <span className="panel-icon teal">
                <BarChart3 size={17} />
              </span>
            </div>

            <div className="chart-box">
              {isClient ? (
                <ResponsiveContainer
                  width="100%"
                  height={Math.max(220, moduleData.length * 38 + 44)}
                >
                  <BarChart
                    layout="vertical"
                    data={moduleData}
                    margin={{ top: 8, right: 20, left: 8, bottom: 4 }}
                    onClick={(state) => {
                      const label = state?.activeLabel;
                      if (typeof label === "string") {
                        toggleFilter("module", label);
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f5" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: "#8491a2" }}
                      axisLine={{ stroke: "#e8edf3" }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="module"
                      width={168}
                      tick={{ fontSize: 10, fill: "#42566d" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #e8edf3",
                        fontSize: 11,
                        boxShadow: "0 8px 20px rgba(24,36,58,0.08)",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                    <Bar
                      dataKey="open"
                      name="Open"
                      stackId="module"
                      fill={STATUS_COLORS.open}
                      barSize={18}
                      style={{ cursor: "pointer" }}
                    />
                    <Bar
                      dataKey="inProgress"
                      name="In progress"
                      stackId="module"
                      fill={STATUS_COLORS.inProgress}
                      barSize={18}
                      style={{ cursor: "pointer" }}
                    />
                    <Bar
                      dataKey="closed"
                      name="Closed"
                      stackId="module"
                      fill={STATUS_COLORS.closed}
                      barSize={18}
                      radius={[0, 4, 4, 0]}
                      style={{ cursor: "pointer" }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" />
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
