// Turning numbers into text. "en-US" is fixed so the server and every browser
// produce the same output.

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const wholeNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** $12,345 for large amounts, $12.34 below $100, where the cents matter. */
export function formatMoney(amount: number): string {
  // Also catches tiny negatives, so we never print "-$0.00".
  if (Math.abs(amount) < 0.005) return "$0";
  return (Math.abs(amount) < 100 ? dollarsAndCents : wholeDollars).format(amount);
}

export function formatCount(n: number): string {
  return wholeNumber.format(n);
}

/** 0.256 -> "26%". A small non-zero share never shows as 0%. */
export function formatPercent(share: number): string {
  if (share > 0 && share < 0.01) return "<1%";
  return `${Math.round(share * 100)}%`;
}

const longDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** "2027-01-14" -> "14 January 2027" */
export function formatDate(isoDate: string): string {
  return longDate.format(new Date(isoDate));
}

/** How long until the migration has paid for itself. */
export function formatPayback(months: number): string {
  const days = Math.ceil(months * 30);
  if (days <= 1) return "1 day";
  if (months < 2) return `${days} days`;
  if (months < 24) return `${months.toFixed(1).replace(/\.0$/, "")} months`;
  return `${(months / 12).toFixed(1).replace(/\.0$/, "")} years`;
}
