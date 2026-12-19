import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getMetrics } from "@/lib/metrics";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { DateRangePicker } from "@/components/shared/date-range-picker";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ProfitWaterfall } from "@/components/dashboard/profit-waterfall";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { db } from "@/lib/db";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { range } = await searchParams;
  const days = Number(range) || 30;
  const to = new Date();
  const from = new Date(to.getTime() - days * 86400000);

  const [{ kpis, timeSeries }, tokens] = await Promise.all([
    getMetrics(userId, from, to),
    db.connectedAccountToken.findMany({
      where: { accountId: userId },
      select: { platform: true, updatedAt: true },
    }),
  ]);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });
  const sparkData = timeSeries.map((d) => d.netProfit);

  const platformMeta: Record<string, { letter: string; bg: string; color: string; name: string }> = {
    SHOPIFY: { letter: "S", bg: "#95BF47", color: "#fff", name: "Shopify" },
    META: { letter: "M", bg: "#0866FF", color: "#fff", name: "Meta Ads" },
    EVENTBRITE: { letter: "E", bg: "#EDEDEA", color: "#A1A1AA", name: "Eventbrite" },
  };
  const synced = new Map(tokens.map((t) => [t.platform, t]));

  return (
    <div className="max-w-[1280px] px-[34px] pb-12 pt-[26px]">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="text-[12.5px] font-semibold text-[#A1A1AA]">{today}</div>
          <h1 className="mt-[3px] text-[26px] font-bold tracking-tight">Overview</h1>
        </div>
        <div className="flex items-center gap-3">
          <DateRangePicker />
        </div>
      </header>

      {/* Hero */}
      <div className="mb-[18px] grid grid-cols-[1.45fr_1fr] overflow-hidden rounded-[18px] border" style={{ borderColor: "#E7E7E3", background: "#E7E7E3", gap: 1, boxShadow: "0 1px 2px rgba(24,24,27,.04), 0 14px 30px -22px rgba(24,24,27,.22)" }}>
        <div className="bg-white p-[26px_28px]">
          <div className="mb-[14px] flex items-center gap-[9px]">
            <span className="h-[7px] w-[7px] rounded-sm bg-[#059669]" />
            <span className="text-[12.5px] font-semibold text-[#71717A]">Net profit · last {days} days</span>
          </div>
          <div className="flex items-end gap-[14px]">
            <div className="font-mono text-[54px] font-semibold leading-[.95] tracking-tight">{formatCurrency(kpis.netProfit)}</div>
            {kpis.contributionMarginPct > 0 && (
              <div className="mb-[9px] flex items-center gap-[5px] rounded-lg bg-[#ECFDF5] px-[9px] py-1 text-[12.5px] font-semibold text-[#047857]">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
                {formatPercent(kpis.contributionMarginPct)}
              </div>
            )}
          </div>
          <div className="mt-[22px] flex gap-[26px] border-t pt-[18px]" style={{ borderColor: "#F0F0ED" }}>
            <div>
              <div className="mb-1 text-[11.5px] font-medium text-[#A1A1AA]">Net revenue</div>
              <div className="font-mono text-[17px] font-semibold tracking-tight">{formatCurrency(kpis.netRevenue)}</div>
            </div>
            <div>
              <div className="mb-1 text-[11.5px] font-medium text-[#A1A1AA]">Total costs</div>
              <div className="font-mono text-[17px] font-semibold tracking-tight">{formatCurrency(kpis.totalCosts)}</div>
            </div>
            <div>
              <div className="mb-1 text-[11.5px] font-medium text-[#A1A1AA]">Margin</div>
              <div className="font-mono text-[17px] font-semibold tracking-tight text-[#047857]">{formatPercent(kpis.contributionMarginPct)}</div>
            </div>
          </div>
        </div>
        <div className="flex flex-col bg-white p-[26px_28px]">
          <div className="mb-auto text-[12.5px] font-semibold text-[#71717A]">Daily net profit</div>
          <Sparkline data={sparkData} />
          <div className="mt-[9px] flex justify-between text-[11px] font-medium text-[#B4B4BB]">
            <span>{timeSeries[0]?.date ?? ""}</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-[18px] grid grid-cols-4 gap-[14px]">
        <KpiCard label="Revenue" value={formatCurrency(kpis.grossRevenue)} sub={`Gross · ${kpis.orderCount} orders`} delta="+8.2%" deltaColor="#059669" />
        <KpiCard label="Ad spend" value={formatCurrency(kpis.adSpend)} sub="Meta Ads" />
        <KpiCard label="ROAS" value={`${kpis.roas.toFixed(2)}×`} sub="Net revenue / spend" />
        <KpiCard label="Gross margin" value={formatPercent(kpis.grossMarginPct)} sub="After COGS" />
      </div>

      {/* Waterfall */}
      <div className="mb-[18px] rounded-[18px] border bg-white p-[22px_24px_14px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
        <div className="mb-[6px] flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold tracking-tight">Profit waterfall</h2>
            <p className="mt-1 text-[12.5px] text-[#A1A1AA]">How gross revenue flows through each cost layer to net profit.</p>
          </div>
          <div className="min-w-[200px] text-right">
            <div className="text-[11.5px] font-semibold text-[#71717A]">Gross → net</div>
            <div className="mt-[2px] font-mono text-xl font-semibold tracking-tight">{formatCurrency(kpis.grossRevenue)} → {formatCurrency(kpis.netProfit)}</div>
            <div className="mt-px text-[11.5px] text-[#A1A1AA]">{formatPercent(kpis.netRevenue > 0 ? (kpis.netProfit / kpis.netRevenue) * 100 : 0)} retained as profit</div>
          </div>
        </div>
        <ProfitWaterfall data={kpis} />
      </div>

      {/* Area Chart + Secondary */}
      <div className="grid grid-cols-[1.55fr_1fr] gap-[18px]">
        <div className="rounded-[18px] border bg-white p-[22px_24px_16px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
          <div className="mb-[14px] flex items-start justify-between gap-[14px]">
            <div>
              <h2 className="text-base font-bold tracking-tight">Revenue &amp; spend</h2>
              <p className="mt-1 text-[12.5px] text-[#A1A1AA]">Daily totals over the last {days} days</p>
            </div>
            <div className="flex shrink-0 gap-[14px]">
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-[#52525B]"><span className="inline-block h-[9px] w-[9px] rounded-full bg-[#059669]" />Revenue</span>
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-[#52525B]"><span className="inline-block h-[9px] w-[9px] rounded-full bg-[#E11D48]" />Ad spend</span>
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-[#52525B]"><span className="inline-block h-[9px] w-[9px] rounded-full bg-[#4F46E5]" />Profit</span>
            </div>
          </div>
          <RevenueChart data={timeSeries} />
        </div>

        <div className="flex flex-col gap-[18px]">
          {/* Unit Economics */}
          <div className="rounded-[18px] border bg-white p-[20px_22px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
            <h2 className="mb-1 text-base font-bold tracking-tight">Unit economics</h2>
            <div className="flex flex-col">
              {[
                { label: "Orders", value: kpis.orderCount.toLocaleString() },
                { label: "Cost per order", value: formatCurrency(kpis.costPerOrder) },
                { label: "Refund rate", value: formatPercent(kpis.grossRevenue > 0 ? (kpis.refundAmount / kpis.grossRevenue) * 100 : 0) },
                { label: "Break-even ROAS", value: kpis.netRevenue > 0 ? `${(kpis.totalCosts / kpis.netRevenue).toFixed(2)}×` : "—" },
              ].map((s) => (
                <div key={s.label} className="flex items-center justify-between border-b py-[13px]" style={{ borderColor: "#F2F2EF" }}>
                  <span className="text-[13px] text-[#52525B]">{s.label}</span>
                  <span className="font-mono text-[15px] font-semibold tracking-tight">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Connected Sources */}
          <div className="rounded-[18px] border bg-white p-[20px_22px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
            <div className="mb-[14px] flex items-center justify-between">
              <h2 className="text-base font-bold tracking-tight">Connected sources</h2>
              <a href="/settings" className="text-xs font-semibold" style={{ color: "#4F46E5" }}>Manage</a>
            </div>
            <div className="flex flex-col gap-[11px]">
              {(["SHOPIFY", "META", "EVENTBRITE"] as const).map((key) => {
                const meta = platformMeta[key]!;
                const token = synced.get(key);
                const connected = !!token;
                return (
                  <div key={key} className="flex items-center gap-[11px]">
                    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-[13px] font-bold" style={{ background: connected ? meta.bg : "#EDEDEA", color: connected ? meta.color : "#A1A1AA" }}>
                      {meta.letter}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold">{meta.name}</div>
                      <div className="text-[11px] text-[#A1A1AA]">{connected ? "Connected" : "Not connected"}</div>
                    </div>
                    <span className="rounded-full px-2 py-[3px] text-[10.5px] font-semibold" style={{ color: connected ? "#047857" : "#52525B", background: connected ? "#ECFDF5" : "#F4F4F2" }}>
                      {connected ? "Synced" : "Connect"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return <div className="h-24" />;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const n = data.length;
  const W = 200;
  const H = 56;
  const points = data.map((v, i) => {
    const x = (i / (n - 1)) * W;
    const y = H - 4 - ((v - min) / range) * (H - 8);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const line = points.map((p, i) => (i ? "L" : "M") + p).join(" ");
  const area = line + ` L ${W} ${H} L 0 ${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-[14px] block h-24 w-full">
      <defs>
        <linearGradient id="gSpark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity={0.22} />
          <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#gSpark)" />
      <path d={line} fill="none" stroke="#059669" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
