"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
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

const axisFmt = (v: number) => `$${(v / 1000).toFixed(1)}k`;

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: WaterfallEntry }> }) {
  if (!active || !payload?.[1]) return null;
  const entry = payload[1].payload;
  const sign = entry.negative ? "−" : "+";
  const color = entry.negative ? "text-red-600" : "text-green-600";

  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-zinc-900">{entry.name}</p>
      <p className={`text-sm font-semibold ${color}`}>
        {sign} ${Math.abs(entry.amount).toLocaleString("en-AU", { maximumFractionDigits: 0 })}
      </p>
      {entry.name !== "Revenue" && entry.name !== "Net Profit" && (
        <p className="mt-0.5 text-[10px] text-zinc-400">
          Running total: ${entry.running.toLocaleString("en-AU", { maximumFractionDigits: 0 })}
        </p>
      )}
    </div>
  );
}

export function ProfitWaterfall({ data: outputs }: { data: ProfitOutputs }) {
  const data = buildData(outputs);

  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[11px] text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-green-500" /> Income / Profit
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-500" /> Deductions
        </span>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={axisFmt} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
            <Bar dataKey="base" stackId="w" fill="transparent" radius={0} />
            <Bar dataKey="value" stackId="w" radius={[4, 4, 0, 0]}>
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.negative ? "#ef4444" : "#22c55e"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[10px] text-zinc-400">
        Shows how gross revenue breaks down through each cost layer to arrive at net profit.
      </p>
    </div>
  );
}
