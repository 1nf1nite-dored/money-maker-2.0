// Local currency formatting — defaults to Zambian Kwacha (ZMW, symbol "K")
// per the spec. Swap CURRENCY_SYMBOL to retarget another market.
export const CURRENCY_SYMBOL = "K";

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${CURRENCY_SYMBOL}${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(isoString: string): string {
  const d = new Date(isoString.replace(" ", "T") + "Z");
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(isoString: string): string {
  const d = new Date(isoString.replace(" ", "T") + "Z");
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return "No activity yet";
  const d = new Date(isoString.replace(" ", "T") + "Z");
  const diffMs = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return `${months} month${months > 1 ? "s" : ""} ago`;
}
