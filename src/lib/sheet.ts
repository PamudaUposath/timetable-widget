const SHEET_ID = "1yf0j1uscFgnFOSIZpwufYR2vAO6wwMLM";

/**
 * Assumption: each batch is a sheet tab named exactly "1G", "1S", ... "4S".
 * If your tabs are different, change getTabName().
 */
export function getTabName(batch: string) {
  return batch; // "1G" etc
}

function stripGvizWrapper(text: string) {
  // gviz returns: "/*O_o*/\ngoogle.visualization.Query.setResponse({...});"
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("Unexpected GViz response format");
  return JSON.parse(text.slice(start, end + 1));
}

export type Lecture = {
  day: string;        // "Mon", "Tuesday", etc
  start: string;      // "08:00"
  end: string;        // "10:00"
  module: string;     // "CS101"
  title: string;      // "Programming"
  type: string;       // "Lecture/Lab/Tutorial"
  venue: string;      // "LT-2"
  lecturer: string;   // "Dr. ..."
  batch?: string;     // optional
};

function cell(v: { v?: unknown } | null) {
  // gviz cells look like {v: "..."} or null
  return v?.v ?? "";
}

/**
 * IMPORTANT:
 * This mapper assumes your tab columns are in a stable order:
 * [Day, Start, End, Module, Title, Type, Venue, Lecturer]
 *
 * If your sheet uses different columns/order, update mapRowToLecture().
 */
function mapRowToLecture(row: { c: { v: unknown }[] }): Lecture {
  const c = row.c || [];
  return {
    day: String(cell(c[0])).trim(),
    start: String(cell(c[1])).trim(),
    end: String(cell(c[2])).trim(),
    module: String(cell(c[3])).trim(),
    title: String(cell(c[4])).trim(),
    type: String(cell(c[5])).trim(),
    venue: String(cell(c[6])).trim(),
    lecturer: String(cell(c[7])).trim(),
  };
}

export async function fetchLecturesForBatch(batch: string): Promise<Lecture[]> {
  const tab = encodeURIComponent(getTabName(batch));
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${tab}`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to fetch sheet (${res.status})`);

  const text = await res.text();
  const json = stripGvizWrapper(text);

  const rows = json?.table?.rows ?? [];
  const lectures = rows
    .map(mapRowToLecture)
    .filter((l: Lecture) => l.day || l.module || l.title);

  return lectures;
}
