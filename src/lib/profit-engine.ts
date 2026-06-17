export interface ProfitInputs {
  grossRevenue: number;
  refundAmount: number;
  platformFees: number;
  cogs: number;
  adSpend: number;
  orderCount: number;
  shippingPerOrder: number;
  paymentProcessorPct: number;
  paymentProcessorFixed: number;
  otherCostsPct: number;
}

export interface ProfitOutputs {
  grossRevenue: number;
  refundAmount: number;
  netRevenue: number;
  platformFees: number;
  cogs: number;
  shippingCost: number;
  paymentProcessingCost: number;
  otherCosts: number;
  adSpend: number;
  totalCosts: number;
  netProfit: number;
  roas: number;
  contributionMarginPct: number;
  grossMarginPct: number;
  costPerOrder: number;
  orderCount: number;
}

export function calculateProfit(inputs: ProfitInputs): ProfitOutputs {
  const {
    grossRevenue,
    refundAmount,
    platformFees,
    cogs,
    adSpend,
    orderCount,
    shippingPerOrder,
    paymentProcessorPct,
    paymentProcessorFixed,
    otherCostsPct,
  } = inputs;

  const netRevenue = grossRevenue - refundAmount;
  const shippingCost = shippingPerOrder * orderCount;
  const paymentProcessingCost =
    netRevenue * paymentProcessorPct + orderCount * paymentProcessorFixed;
  const otherCosts = netRevenue * otherCostsPct;
  const totalCosts =
    platformFees + cogs + shippingCost + paymentProcessingCost + otherCosts + adSpend;
  const netProfit = netRevenue - totalCosts;

  const roas = adSpend > 0 ? netRevenue / adSpend : 0;
  const contributionMarginPct = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;
  const grossMarginPct = netRevenue > 0 ? ((netRevenue - cogs) / netRevenue) * 100 : 0;
  const costPerOrder = orderCount > 0 ? totalCosts / orderCount : 0;

  return {
    grossRevenue,
    refundAmount,
    netRevenue,
    platformFees,
    cogs,
    shippingCost,
    paymentProcessingCost,
    otherCosts,
    adSpend,
    totalCosts,
    netProfit,
    roas,
    contributionMarginPct,
    grossMarginPct,
    costPerOrder,
    orderCount,
  };
}
