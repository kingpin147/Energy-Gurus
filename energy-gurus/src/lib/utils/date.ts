/**
 * Formats a date using an abbreviated month name (e.g. "30 Nov 2026")
 * to prevent regional day/month confusion across the dashboard.
 */
export function formatShortDate(value: Date | string | number | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
