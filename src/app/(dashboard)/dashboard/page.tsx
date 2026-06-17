import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getMetrics } from "@/lib/metrics";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { DateRangePicker } from "@/components/shared/date-range-picker";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ProfitWaterfall } from "@/components/dashboard/profit-waterfall";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

  const { kpis, timeSeries } = await getMetrics(userId, from, to);

  const cards = [
    { label: "Revenue", value: formatCurrency(kpis.grossRevenue) },
    { label: "Net Revenue", value: formatCurrency(kpis.netRevenue) },
    { label: "Ad Spend", value: formatCurrency(kpis.adSpend), positive: false },
    { label: "COGS", value: formatCurrency(kpis.cogs), positive: false },
    { label: "Net Profit", value: formatCurrency(kpis.netProfit), positive: kpis.netProfit >= 0, subValue: `${formatPercent(kpis.contributionMarginPct)} margin` },
    { label: "ROAS", value: `${kpis.roas.toFixed(2)}x` },
    { label: "Gross Margin", value: formatPercent(kpis.grossMarginPct) },
    { label: "Cost / Order", value: formatCurrency(kpis.costPerOrder), subValue: `${kpis.orderCount} orders` },
  ];

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Dashboard"
        description={`Last ${days} days · ${kpis.orderCount} orders`}
        actions={<DateRangePicker />}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <KpiCard key={c.label} {...c} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Profit Waterfall</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfitWaterfall data={kpis} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Revenue & Spend Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={timeSeries} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
