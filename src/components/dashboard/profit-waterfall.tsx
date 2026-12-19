"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { ProfitOutputs } from "@/lib/profit-engine";

interface WaterfallEntry {
  name: string;
  base: number;
  value: number;
  negative: boolean;
  amount: number;
  running: number;
}

function buildData(o: ProfitOutputs): WaterfallEntry[] {
  const steps = [
    { name: "Revenue", amount: o.grossRevenue },
    { name: "Refunds", amount: -o.refundAmount },
    { name: "Fees", amount: -o.platformFees },
    { name: "COGS", amount: -o.cogs },
    { name: "Shipping", amount: -o.shippingCost },
    { name: "Ad Spend", amount: -o.adSpend },
    { name: "Processing", amount: -o.paymentProcessingCost },
  ];

  let running = 0;
  const data: WaterfallEntry[] = steps.map((s) => {
    const base = s.amount >= 0 ? running : running + s.amount;
    const value = Math.abs(s.amount);
    running += s.amount;
    return { name: s.name, base, value, negative: s.amount < 0, amount: s.amount, running };
  });

  data.push({
    name: "Net Profit",
    base: 0,
    value: Math.abs(o.netProfit),
    negative: o.netProfit < 0,
    amount: o.netProfit,
    running: o.netProfit,
  });
  return data;
}

const fmt = (v: number) => `$${(v / 1000).toFixed(1)}k`;

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: WaterfallEntry }> }) {
  if (!active || !payload?.[1]) return null;
  const entry = payload[1].payload;
  const sign = entry.negative ? "−" : "+";
  const color = entry.negative ? "#BE123C" : "#047857";
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow-md" style={{ borderColor: "#E7E7E3" }}>
      <p className="text-xs font-semibold">{entry.name}</p>
      <p className="text-sm font-semibold" style={{ color }}>{sign} ${Math.abs(entry.amount).toLocaleString("en-AU", { maximumFractionDigits: 0 })}</p>
      {entry.name !== "Revenue" && entry.name !== "Net Profit" && (
        <p className="mt-0.5 text-[10px] text-[#A1A1AA]">Running: ${entry.running.toLocaleString("en-AU", { maximumFractionDigits: 0 })}</p>
      )}
    </div>
  );
}

export function ProfitWaterfall({ data: outputs }: { data: ProfitOutputs }) {
  const data = buildData(outputs);
  return (
    <div className="h-[270px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECECE9" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#71717A", fontWeight: 500 }} tickLine={false} axisLine={false} />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: "#B4B4BB" }} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
          <Bar dataKey="base" stackId="w" fill="transparent" radius={0} />
          <Bar dataKey="value" stackId="w" radius={[5, 5, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.name === "Net Profit" ? "#059669" : entry.negative ? "#F43F5E" : "#10B981"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
