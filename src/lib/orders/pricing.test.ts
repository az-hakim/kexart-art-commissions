import { describe, expect, it } from "vitest";
import { balanceFor, buildQuote, depositFor, formatMoney, sumLines } from "./pricing";

describe("sumLines", () => {
  it("adds integer minor units", () => {
    expect(
      sumLines([
        { label: "Base", amountMinor: 40_000_00 },
        { label: "Extra character", amountMinor: 5_000_00 },
      ]),
    ).toBe(45_000_00);
  });

  it("returns zero for an empty quote", () => {
    expect(sumLines([])).toBe(0);
  });

  it("rejects negative and fractional amounts", () => {
    expect(() => sumLines([{ label: "Bad", amountMinor: -1 }])).toThrow(RangeError);
    expect(() => sumLines([{ label: "Bad", amountMinor: 10.5 }])).toThrow(RangeError);
  });
});

describe("depositFor", () => {
  it("defaults to 50 percent", () => {
    expect(depositFor(45_000_00)).toBe(22_500_00);
  });

  it("rounds to the nearest minor unit", () => {
    expect(depositFor(100_01, 50)).toBe(5001);
  });

  it("supports full and zero deposits", () => {
    expect(depositFor(10_000, 100)).toBe(10_000);
    expect(depositFor(10_000, 0)).toBe(0);
  });

  it("rejects out-of-range percentages", () => {
    expect(() => depositFor(10_000, -5)).toThrow(RangeError);
    expect(() => depositFor(10_000, 101)).toThrow(RangeError);
    expect(() => depositFor(10_000, Number.NaN)).toThrow(RangeError);
  });
});

describe("balanceFor", () => {
  it("subtracts the deposit", () => {
    expect(balanceFor(45_000_00, 22_500_00)).toBe(22_500_00);
  });

  it("never goes below zero when a payment overshoots", () => {
    expect(balanceFor(10_000, 12_000)).toBe(0);
  });
});

describe("buildQuote", () => {
  it("builds a consistent quote", () => {
    const quote = buildQuote(
      [
        { label: "Portrait base", amountMinor: 40_000_00 },
        { label: "Rush", amountMinor: 10_000_00 },
      ],
      "BDT",
      50,
    );
    expect(quote.totalMinor).toBe(50_000_00);
    expect(quote.depositMinor).toBe(25_000_00);
    expect(quote.balanceMinor).toBe(25_000_00);
    expect(quote.currency).toBe("BDT");
    expect(quote.lines).toHaveLength(2);
  });
});

describe("formatMoney", () => {
  it("formats two-decimal currencies", () => {
    expect(formatMoney(45_000_00, "BDT")).toContain("45,000.00");
    expect(formatMoney(40_000, "USD")).toContain("400.00");
  });

  it("formats zero-decimal currencies without decimals", () => {
    expect(formatMoney(1_500, "JPY")).toContain("1,500");
    expect(formatMoney(1_500, "JPY")).not.toContain(".00");
  });
});
