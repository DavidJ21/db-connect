"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { DailyMetric } from "@/lib/metrics";

const fmt = (v: number) => `$${(v / 1000).toFixed(0)}k`;

function formatDate(d: string) {
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2.5 shadow-md" style={{ borderColor: "#E7E7E3" }}>
      <p className="mb-1.5 text-xs font-semibold">{formatDate(label)}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-[#52525B]">{entry.name}</span>
          </span>
          <span className="font-mono font-medium">${entry.value.toLocaleString("en-AU")}</span>
        </div>
      ))}
    </div>
  );
}

export function RevenueChart({ data }: { data: DailyMetric[] }) {
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity={0.16} />
              <stop offset="92%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gPft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F46E5" stopOpacity={0.14} />
              <stop offset="92%" stopColor="#4F46E5" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECECE9" />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: "#B4B4BB", fontWeight: 500 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: "#B4B4BB" }} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#C4C4CB", strokeDasharray: "3 3" }} />
          <Area type="monotone" dataKey="revenue" stroke="#059669" fill="url(#gRev)" strokeWidth={2.2} name="Revenue" />
          <Area type="monotone" dataKey="adSpend" stroke="#E11D48" fill="transparent" strokeWidth={2.2} name="Ad spend" />
          <Area type="monotone" dataKey="netProfit" stroke="#4F46E5" fill="url(#gPft)" strokeWidth={2.2} name="Profit" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
