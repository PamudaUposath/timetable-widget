import { useEffect, useMemo, useState } from "react";
import { fetchLecturesForBatch } from "./lib/sheet";
import type { Lecture } from "./lib/sheet";
import { normalizeDay, timeToMinutes, tomorrowLocalDate, weekdayKey } from "./lib/time";
import { YEAR_TO_BATCHES, sanitizeYearBatch } from "./lib/settingsRules";
import "./index.css";

type Settings = {
  year: number;
  batch: string;
  autoRefreshMinutes: number;
};

function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <div className="topbar">
      <div className="title">Timetable Widget</div>
      <div className="actions">
        <button className="iconBtn" onClick={() => window.timetable.minimize()} title="Minimize">—</button>
        <button className="iconBtn" onClick={onOpenSettings} title="Settings">⚙</button>
        <button className="iconBtn danger" onClick={() => window.timetable.close()} title="Close">✕</button>
      </div>
    </div>
  );
}

function LectureCard({ l }: { l: Lecture }) {
  return (
    <div className="card">
      <div className="time">{l.start}–{l.end}</div>
      <div className="main">
        <div className="module">{l.module || "—"} {l.type ? <span className="badge">{l.type}</span> : null}</div>
        <div className="sub">{l.title || ""}</div>
        <div className="meta">
          {l.venue ? <span>📍 {l.venue}</span> : null}
          {l.lecturer ? <span>👤 {l.lecturer}</span> : null}
        </div>
      </div>
    </div>
  );
}

function SettingsView({
  settings,
  onSave,
  onClose,
}: {
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
}) {
  const [year, setYearRaw] = useState(settings.year);
  const [batch, setBatch] = useState(settings.batch);
  const [autoRefreshMinutes, setAutoRefreshMinutes] = useState(settings.autoRefreshMinutes);

  const batches = YEAR_TO_BATCHES[year] ?? YEAR_TO_BATCHES[1];

  // When year changes, sanitize batch before setting
  const setYear = (newYear: number) => {
    setYearRaw(newYear);
    const fixed = sanitizeYearBatch(newYear, batch);
    if (fixed.batch !== batch) {
      setBatch(fixed.batch);
    }
  };

  return (
    <div className="settings">
      <h2>Settings</h2>

      <label>
        Year
        <select value={year} onChange={(e) => setYear(parseInt(e.target.value, 10))}>
          <option value={1}>Year 1</option>
          <option value={2}>Year 2</option>
          <option value={3}>Year 3</option>
          <option value={4}>Year 4</option>
        </select>
      </label>

      <label>
        Batch / Stream
        <select
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          disabled={batches.length === 1}
        >
          {batches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        {batches.length === 1 ? <div className="hint">Year 4 has only 4S.</div> : null}
      </label>

      <label>
        Auto refresh (minutes)
        <input
          type="number"
          min={2}
          max={120}
          value={autoRefreshMinutes}
          onChange={(e) => setAutoRefreshMinutes(parseInt(e.target.value, 10) || 15)}
        />
      </label>

      <div className="row">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button
          className="btn primary"
          onClick={() => onSave({
            year,
            batch: sanitizeYearBatch(year, batch).batch,
            autoRefreshMinutes,
          })}
        >
          Save
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const tomorrow = useMemo(() => tomorrowLocalDate(), []);
  const tomorrowKey = useMemo(() => weekdayKey(tomorrow), [tomorrow]);

  async function load() {
    if (!settings) return;
    setLoading(true);
    setError(null);
    try {
      const all = await fetchLecturesForBatch(settings.batch);

      const tomorrowLectures = all
        .map((l) => ({ ...l, day: normalizeDay(l.day) }))
        .filter((l) => l.day === tomorrowKey)
        .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

      setLectures(tomorrowLectures);
      setLastUpdated(new Date());
    } catch (e: unknown) {
      if (e && typeof e === "object" && "message" in e && typeof (e as { message?: unknown }).message === "string") {
        setError((e as { message: string }).message);
      } else {
        setError("Failed to load timetable");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      const s = await window.timetable.getSettings();
      const settingsObj = s as Settings;
      const fixed = sanitizeYearBatch(settingsObj.year, settingsObj.batch);
      const merged = { ...settingsObj, ...fixed };
      setSettings(merged);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!settings) return;
    load();

    const ms = Math.max(2, settings.autoRefreshMinutes) * 60_000;
    const t = setInterval(load, ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.year, settings?.batch, settings?.autoRefreshMinutes]);

  if (!settings) {
    return <div className="container"><div className="muted">Loading…</div></div>;
  }

  return (
    <div className="container">
      <TopBar onOpenSettings={() => setShowSettings(true)} />

      {showSettings ? (
        <SettingsView
          settings={settings}
          onClose={() => setShowSettings(false)}
          onSave={async (s) => {
            const saved = await window.timetable.setSettings(s);
            // Assert the type of saved
            const savedSettings = saved as Settings;
            const fixed = sanitizeYearBatch(savedSettings.year, savedSettings.batch);
            const merged = { ...savedSettings, ...fixed };
            setSettings(merged);
            setShowSettings(false);
          }}
        />
      ) : (
        <>
          <div className="header">
            <div className="h1">
              Tomorrow ({tomorrowKey}) — <span className="pill">{settings.batch}</span>
            </div>
            <div className="sub">
              {lastUpdated ? `Updated: ${lastUpdated.toLocaleTimeString()}` : "—"}
            </div>
          </div>

          {loading ? <div className="muted">Refreshing…</div> : null}
          {error ? <div className="error">{error}</div> : null}

          <div className="list">
            {!loading && !error && lectures.length === 0 ? (
              <div className="muted">No lectures found for tomorrow.</div>
            ) : (
              lectures.map((l, idx) => <LectureCard key={idx} l={l} />)
            )}
          </div>
        </>
      )}
    </div>
  );
}
