"use client";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export interface CategoryStat {
  category: string;
  label: string;
  icon: string;
  count: number;
  open: number;
}

export interface DayStat {
  date: string;   // "Mon 16"
  reports: number;
}

interface Props {
  categoryStats: CategoryStat[];
  dailyStats: DayStat[];
}

const BAR_COLORS = [
  "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899",
  "#f59e0b", "#10b981", "#14b8a6", "#f97316",
];

function CategoryTooltip({ active, payload }: { active?: boolean; payload?: { payload: CategoryStat }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-900">{d.icon} {d.label}</p>
      <p className="text-gray-500 mt-1">{d.count} total report{d.count !== 1 ? "s" : ""}</p>
      <p className="text-blue-600">{d.open} still open</p>
    </div>
  );
}

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700">{label}</p>
      <p className="text-blue-600 mt-0.5">{payload[0].value} report{payload[0].value !== 1 ? "s" : ""}</p>
    </div>
  );
}

export function AnalyticsCharts({ categoryStats, dailyStats }: Props) {
  const maxCount = Math.max(...categoryStats.map((c) => c.count), 1);
  const totalDays = dailyStats.reduce((s, d) => s + d.reports, 0);
  const peakDay = dailyStats.reduce((best, d) => (d.reports > best.reports ? d : best), dailyStats[0] ?? { reports: 0, date: "" });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

      {/* Category breakdown */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-gray-900 text-sm">Issues by category</h2>
          <span className="text-xs text-gray-400">{categoryStats.length} categories</span>
        </div>
        <p className="text-xs text-gray-500 mb-5">Most frequently reported problem types</p>

        {categoryStats.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No reports yet</div>
        ) : (
          <div className="space-y-3">
            {categoryStats.map((cat, i) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-gray-700 flex items-center gap-1.5">
                    <span>{cat.icon}</span>
                    {cat.label}
                  </span>
                  <span className="text-gray-500 font-semibold">{cat.count}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${(cat.count / maxCount) * 100}%`,
                      backgroundColor: BAR_COLORS[i % BAR_COLORS.length],
                    }}
                  />
                </div>
                {cat.open > 0 && (
                  <p className="text-[10px] text-gray-400 mt-0.5">{cat.open} still open</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 14-day trend */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-gray-900 text-sm">Submission trend</h2>
          <span className="text-xs text-gray-400">Last 14 days</span>
        </div>
        <div className="flex items-center gap-4 mb-5">
          <div>
            <p className="text-2xl font-extrabold text-blue-600">{totalDays}</p>
            <p className="text-xs text-gray-400">reports this period</p>
          </div>
          {peakDay.reports > 0 && (
            <div className="border-l border-gray-100 pl-4">
              <p className="text-2xl font-extrabold text-gray-800">{peakDay.reports}</p>
              <p className="text-xs text-gray-400">peak ({peakDay.date})</p>
            </div>
          )}
        </div>

        {dailyStats.every((d) => d.reports === 0) ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No reports in this period</div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={dailyStats} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                interval={1}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<TrendTooltip />} />
              <Area
                type="monotone"
                dataKey="reports"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#blueGrad)"
                dot={false}
                activeDot={{ r: 4, fill: "#3b82f6", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Recharts bar chart for category (secondary, compact) */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 xl:col-span-2">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-gray-900 text-sm">Report volume by category</h2>
          <span className="text-xs text-gray-400">All time — open vs total</span>
        </div>
        <p className="text-xs text-gray-500 mb-4">Tap a bar to view filtered reports</p>

        {categoryStats.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-gray-400 text-sm">No data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={categoryStats}
              margin={{ top: 4, right: 8, left: -20, bottom: 30 }}
              barSize={28}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CategoryTooltip />} cursor={{ fill: "#f1f5f9" }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {categoryStats.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

    </div>
  );
}
