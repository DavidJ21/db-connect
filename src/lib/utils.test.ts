import { describe, expect, it } from "vitest";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";

describe("cn (smoke test, also checks the @ alias)", () => {
  it("merges class names", () => {
    expect(cn("p-2", "p-4", false && "hidden")).toBe("p-4");
  });
});

describe("formatCurrency", () => {
  it("formats AUD with no decimals by default", () => {
    expect(formatCurrency(1234)).toBe(
      new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }).format(1234)
    );
    expect(formatCurrency(1234)).toContain("1,234");
    expect(formatCurrency(1234)).not.toContain(".");
  });

  it("rounds to whole units", () => {
    expect(formatCurrency(1234.56)).toContain("1,235");
  });

  it("changes the symbol or code for another currency code", () => {
    // en-AU shows non-AUD currencies by code (e.g. "EUR 1,000"), so only assert the code
    expect(formatCurrency(1000, "EUR")).toContain("EUR");
    expect(formatCurrency(1000, "EUR")).not.toBe(formatCurrency(1000, "AUD"));
  });

  it("handles zero and negative values", () => {
    expect(formatCurrency(0)).toContain("0");
    const negative = formatCurrency(-500);
    expect(negative).toContain("500");
    expect(negative).toMatch(/-|\u2212/);
  });
});

describe("formatPercent", () => {
  it("uses one decimal place by default", () => {
    expect(formatPercent(12.345)).toBe("12.3%");
  });

  it("accepts a decimals argument", () => {
    expect(formatPercent(12.345, 2)).toBe((12.345).toFixed(2) + "%");
    expect(formatPercent(12.5, 0)).toBe((12.5).toFixed(0) + "%");
  });

  it("handles zero and negative values", () => {
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(-3.25, 1)).toBe((-3.25).toFixed(1) + "%");
  });
});
