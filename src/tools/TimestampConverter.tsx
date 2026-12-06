"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

const ZONES = ["UTC", "America/Los_Angeles", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

function relative(ms: number) {
  const diff = (ms - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
  for (const [u, s] of units) if (Math.abs(diff) >= s || u === "second") return rtf.format(Math.round(diff / s), u);
  return "";
}

/** Accepts seconds, milliseconds, ISO strings or anything Date can parse. */
function parseInput(v: string): Date | null {
  const s = v.trim();
  if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return new Date(Math.abs(n) < 1e11 ? n * 1000 : Math.abs(n) < 1e14 ? n : n / 1000);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export default function TimestampConverter() {
  const [now, setNow] = useState(() => Date.now());
  const [input, setInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [unit, setUnit] = useState<"s" | "ms">("s");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const date = useMemo(() => parseInput(input), [input]);
  const live = unit === "s" ? String(Math.floor(now / 1000)) : String(now);

  const rows = date
    ? [
        ["Unix seconds", String(Math.floor(date.getTime() / 1000))],
        ["Unix milliseconds", String(date.getTime())],
        ["ISO 8601", date.toISOString()],
        ["RFC 2822", date.toUTCString()],
        ["Local", date.toLocaleString(undefined, { dateStyle: "full", timeStyle: "long" })],
        ["Relative", relative(date.getTime())],
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <div className="flex-1">
          <p className="label">Current Unix time</p>
          <p className="font-mono text-3xl font-medium tabular-nums">{live}</p>
        </div>
        <Segmented value={unit} onChange={setUnit} options={[{ value: "s", label: "Seconds" }, { value: "ms", label: "Millis" }]} />
        <CopyButton value={live} />
        <button className="btn-secondary" onClick={() => setInput(live)}>Use now</button>
      </div>
      <Panel title="Convert">
        <input className="input h-11 font-mono text-base" value={input} onChange={(e) => setInput(e.target.value)} placeholder="1700000000, 1700000000000 or 2026-01-31T12:00:00Z" />
        <p className="mt-1.5 text-xs text-muted">Seconds and milliseconds are detected automatically. Dates in any common format work too.</p>
        {!date && input.trim() && <p className="mt-3 text-sm text-danger">That doesn’t look like a date or timestamp.</p>}
        {date && (
          <dl className="mt-4 divide-y divide-border">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center gap-3 py-2">
                <dt className="w-40 shrink-0 text-sm text-muted">{k}</dt>
                <dd className="flex-1 break-all font-mono text-sm">{v}</dd>
                <CopyButton value={v} iconOnly />
              </div>
            ))}
          </dl>
        )}
      </Panel>
      {date && (
        <Panel title="Around the world">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ZONES.map((z) => (
              <div key={z} className="rounded-xl border border-border bg-surface-2/50 px-3 py-2">
                <p className="text-xs text-muted">{z.replace(/_/g, " ")}</p>
                <p className="font-mono text-sm">{date.toLocaleString(undefined, { timeZone: z, dateStyle: "medium", timeStyle: "medium" })}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
