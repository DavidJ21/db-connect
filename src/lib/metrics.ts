import { db } from "@/lib/db";
import { calculateProfit, type ProfitOutputs } from "@/lib/profit-engine";

export interface DailyMetric {
  date: string;
  revenue: number;
  adSpend: number;
  netProfit: number;
}

export interface MetricsResult {
  kpis: ProfitOutputs;
  timeSeries: DailyMetric[];
}

export async function getMetrics(
  accountId: string,
  from: Date,
  to: Date
): Promise<MetricsResult> {
  const [revenueRecords, adSpendRecords, lineItems, costConfig] = await Promise.all([
    db.revenueRecord.findMany({
      where: { accountId, occurredAt: { gte: from, lte: to } },
      select: { occurredAt: true, grossRevenue: true, refundAmount: true, platformFees: true },
      orderBy: { occurredAt: "asc" },
    }),
    db.adSpendRecord.findMany({
      where: { accountId, date: { gte: from, lte: to } },
      select: { date: true, spend: true },
      orderBy: { date: "asc" },
    }),
    db.orderLineItem.findMany({
      where: { revenueRecord: { accountId, occurredAt: { gte: from, lte: to } } },
      select: { unitCogs: true, quantity: true },
    }),
    db.costConfig.findFirst({ where: { accountId } }),
  ]);

  const grossRevenue = revenueRecords.reduce((s, r) => s + Number(r.grossRevenue), 0);
  const refundAmount = revenueRecords.reduce((s, r) => s + Number(r.refundAmount), 0);
  const platformFees = revenueRecords.reduce((s, r) => s + Number(r.platformFees), 0);
  const orderCount = revenueRecords.length;
  const adSpend = adSpendRecords.reduce((s, r) => s + Number(r.spend), 0);
  const cogs = lineItems.reduce((s, li) => s + Number(li.unitCogs) * li.quantity, 0);

  const kpis = calculateProfit({
    grossRevenue,
    refundAmount,
    platformFees,
    cogs,
    adSpend,
    orderCount,
    shippingPerOrder: Number(costConfig?.shippingPerOrder ?? 0),
    paymentProcessorPct: Number(costConfig?.paymentProcessorPct ?? 0.029),
    paymentProcessorFixed: Number(costConfig?.paymentProcessorFixed ?? 0.3),
    otherCostsPct: Number(costConfig?.otherCostsPct ?? 0),
  });

  const dailyMap = new Map<string, { revenue: number; refunds: number; adSpend: number }>();

  for (const r of revenueRecords) {
    const key = r.occurredAt.toISOString().split("T")[0]!;
    const d = dailyMap.get(key) ?? { revenue: 0, refunds: 0, adSpend: 0 };
    d.revenue += Number(r.grossRevenue);
    d.refunds += Number(r.refundAmount);
    dailyMap.set(key, d);
  }

  for (const a of adSpendRecords) {
    const key = a.date.toISOString().split("T")[0]!;
    const d = dailyMap.get(key) ?? { revenue: 0, refunds: 0, adSpend: 0 };
    d.adSpend += Number(a.spend);
    dailyMap.set(key, d);
  }

  const timeSeries = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({
      date,
      revenue: Math.round(d.revenue),
      adSpend: Math.round(d.adSpend),
      netProfit: Math.round(d.revenue - d.refunds - d.adSpend),
    }));

  return { kpis, timeSeries };
}
