/**
 * Money helpers for commission quotes. All amounts are integer minor units
 * (e.g. paisa/cents) plus an ISO currency code — never floats (AGENTS.md §3).
 */

export type LineItem = { label: string; amountMinor: number };

export type Quote = {
  lines: LineItem[];
  totalMinor: number;
  depositMinor: number;
  balanceMinor: number;
  currency: string;
};

export const DEFAULT_DEPOSIT_PERCENT = 50;

/** Sum line items, rejecting anything that is not a non-negative integer. */
export function sumLines(lines: readonly LineItem[]): number {
  return lines.reduce((total, line) => {
    if (!Number.isInteger(line.amountMinor) || line.amountMinor < 0) {
      throw new RangeError(`Invalid line amount for "${line.label}": ${line.amountMinor}`);
    }
    return total + line.amountMinor;
  }, 0);
}

/** Deposit owed up front, rounded to the nearest minor unit. */
export function depositFor(totalMinor: number, percent = DEFAULT_DEPOSIT_PERCENT): number {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError(`Deposit percent must be between 0 and 100, got ${percent}`);
  }
  return Math.round((totalMinor * percent) / 100);
}

export function balanceFor(totalMinor: number, depositMinor: number): number {
  return Math.max(0, totalMinor - depositMinor);
}

export function buildQuote(
  lines: readonly LineItem[],
  currency: string,
  depositPercent = DEFAULT_DEPOSIT_PERCENT,
): Quote {
  const totalMinor = sumLines(lines);
  const depositMinor = depositFor(totalMinor, depositPercent);
  return {
    lines: [...lines],
    totalMinor,
    depositMinor,
    balanceMinor: balanceFor(totalMinor, depositMinor),
    currency,
  };
}

/** Format integer minor units for display without ever using floating point maths. */
export function formatMoney(amountMinor: number, currency: string, locale = "en-US"): string {
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: minorUnitDigits(currency),
  });
  return formatter.format(amountMinor / 10 ** minorUnitDigits(currency));
}

/**
 * Currencies that have no decimal minor unit. Everything else — including
 * BDT (paisa), USD, EUR and GBP — uses two.
 */
const ZERO_DECIMAL_CURRENCIES = ["JPY", "KRW", "VND", "CLP"];

function minorUnitDigits(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.includes(currency.toUpperCase()) ? 0 : 2;
}
