export function tomorrowLocalDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d;
}

export function weekdayKey(d: Date): string {
  // Normalize to "Mon", "Tue", ...
  const map = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return map[d.getDay()];
}

export function normalizeDay(value: string): string {
  const v = value.toLowerCase().trim();
  if (v.startsWith("mon")) return "Mon";
  if (v.startsWith("tue")) return "Tue";
  if (v.startsWith("wed")) return "Wed";
  if (v.startsWith("thu")) return "Thu";
  if (v.startsWith("fri")) return "Fri";
  if (v.startsWith("sat")) return "Sat";
  if (v.startsWith("sun")) return "Sun";
  return value.trim();
}

export function timeToMinutes(t: string): number {
  // accepts "08:00" etc
  const [hh, mm] = t.split(":").map((x) => parseInt(x, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return 0;
  return hh * 60 + mm;
}
