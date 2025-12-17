export const YEAR_TO_BATCHES: Record<number, string[]> = {
  1: ["1G", "1S"],
  2: ["2G", "2S"],
  3: ["3G", "3S"],
  4: ["4S"],
};

export function sanitizeYearBatch(year: number, batch: string) {
  const batches = YEAR_TO_BATCHES[year] ?? YEAR_TO_BATCHES[1];
  if (batches.includes(batch)) return { year, batch };
  return { year, batch: batches[0] };
}
