import { describe, expect, it } from "vitest";
import { calculateProfit, type ProfitInputs } from "@/lib/profit-engine";

const base: ProfitInputs = {
  grossRevenue: 10000,
  refundAmount: 500,
  platformFees: 300,
  cogs: 3000,
  adSpend: 1000,
  orderCount: 100,
  shippingPerOrder: 5,
  paymentProcessorPct: 0.029,
  paymentProcessorFixed: 0.3,
  otherCostsPct: 0.01,
};

describe("calculateProfit", () => {
  it("computes net revenue, total costs and net profit for a known input set", () => {
    const r = calculateProfit(base);
    // netRevenue = 10000 - 500
    expect(r.netRevenue).toBe(9500);
    expect(r.shippingCost).toBe(500);
    expect(r.paymentProcessingCost).toBeCloseTo(9500 * 0.029 + 100 * 0.3, 6); // 305.5
    expect(r.otherCosts).toBeCloseTo(95, 6);
    // 300 + 3000 + 500 + 305.5 + 95 + 1000
    expect(r.totalCosts).toBeCloseTo(5200.5, 6);
    expect(r.netProfit).toBeCloseTo(4299.5, 6);
    expect(r.roas).toBeCloseTo(9.5, 6);
    expect(r.grossMarginPct).toBeCloseTo(((9500 - 3000) / 9500) * 100, 6);
    expect(r.contributionMarginPct).toBeCloseTo((4299.5 / 9500) * 100, 6);
    expect(r.costPerOrder).toBeCloseTo(52.005, 6);
  });

  it("passes the raw inputs through to the outputs", () => {
    const r = calculateProfit(base);
    expect(r.grossRevenue).toBe(10000);
    expect(r.refundAmount).toBe(500);
    expect(r.platformFees).toBe(300);
    expect(r.cogs).toBe(3000);
    expect(r.adSpend).toBe(1000);
    expect(r.orderCount).toBe(100);
  });

  it("returns 0 for roas when adSpend is zero, with no NaN or Infinity", () => {
    const r = calculateProfit({ ...base, adSpend: 0 });
    expect(r.roas).toBe(0);
    for (const v of Object.values(r)) expect(Number.isFinite(v)).toBe(true);
  });

  it("returns 0 for costPerOrder when orderCount is zero, with no NaN or Infinity", () => {
    const r = calculateProfit({ ...base, orderCount: 0 });
    expect(r.costPerOrder).toBe(0);
    expect(r.shippingCost).toBe(0);
    for (const v of Object.values(r)) expect(Number.isFinite(v)).toBe(true);
  });

  it("returns 0 margins when net revenue is zero", () => {
    const r = calculateProfit({ ...base, grossRevenue: 500, refundAmount: 500 });
    expect(r.netRevenue).toBe(0);
    expect(r.contributionMarginPct).toBe(0);
    expect(r.grossMarginPct).toBe(0);
    for (const v of Object.values(r)) expect(Number.isFinite(v)).toBe(true);
  });

  it("keeps current behaviour when refunds exceed gross revenue", () => {
    const r = calculateProfit({ ...base, grossRevenue: 1000, refundAmount: 1500 });
    expect(r.netRevenue).toBe(-500);
    // margins are guarded to 0 when net revenue is not positive
    expect(r.contributionMarginPct).toBe(0);
    expect(r.grossMarginPct).toBe(0);
    // negative net revenue also makes percentage based costs negative (current behaviour)
    expect(r.paymentProcessingCost).toBeCloseTo(-500 * 0.029 + 100 * 0.3, 6);
    expect(r.otherCosts).toBeCloseTo(-5, 6);
    expect(r.netProfit).toBeLessThan(0);
    // roas is not guarded against negative net revenue
    expect(r.roas).toBeCloseTo(-0.5, 6);
  });
});
