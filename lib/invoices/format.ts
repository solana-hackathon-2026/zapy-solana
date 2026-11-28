/** "2026-11-30" -> "30 Nov 2026". UTC on both sides, so the day never shifts. */
export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
