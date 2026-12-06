"use client";

import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const ALL_ZONES: string[] = (() => {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
  } catch {
    return ["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  }
})();

const DEFAULTS = ["America/Los_Angeles", "America/New_York", "Europe/London", "Asia/Kolkata", "Asia/Tokyo"];

/** Offset in minutes of `zone` at instant `d`. */
function offsetOf(zone: string, d: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(d).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return Math.round((asUtc - d.getTime()) / 60000);
}

/** Interpret a wall-clock date/time in `zone` and return the real instant. */
function zonedToInstant(date: string, time: string, zone: string) {
  const [y, mo, da] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, da, h, mi);
  const off = offsetOf(zone, new Date(guess));
  return new Date(guess - off * 60000);
}

/** Browsers may report legacy IANA aliases (e.g. Asia/Calcutta); normalize so the same zone never appears twice. */
const canonical = (z: string) => {
  try { return new Intl.DateTimeFormat("en-US", { timeZone: z }).resolvedOptions().timeZone; } catch { return z; }
};
const MODERN: Record<string, string> = { "Asia/Calcutta": "Kolkata", "Asia/Saigon": "Ho Chi Minh City", "Asia/Katmandu": "Kathmandu", "Asia/Rangoon": "Yangon", "Europe/Kiev": "Kyiv", "America/Buenos_Aires": "Buenos Aires" };

const fmtOffset = (m: number) => `UTC${m >= 0 ? "+" : "−"}${String(Math.floor(Math.abs(m) / 60)).padStart(2, "0")}:${String(Math.abs(m) % 60).padStart(2, "0")}`;
const city = (z: string) => MODERN[z] ?? z.split("/").pop()!.replace(/_/g, " ");

export default function TimeZoneConverter() {
  const local = canonical(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [zones, setZones] = useState<string[]>(() => [...new Set([local, ...DEFAULTS.map(canonical)])].slice(0, 6));
  const [base, setBase] = useState(local);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [adding, setAdding] = useState("");

  const instant = useMemo(() => zonedToInstant(date, time, base), [date, time, base]);
  const baseOff = offsetOf(base, instant);
  const matches = adding ? ALL_ZONES.filter((z) => `${z} ${city(z)}`.toLowerCase().replace(/_/g, " ").includes(adding.toLowerCase()) && !zones.includes(canonical(z))).slice(0, 8) : [];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <label><span className="label">Date</span><input type="date" className="input h-10" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label><span className="label">Time</span><input type="time" className="input h-10" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label><span className="label">In time zone</span><select className="input h-10 w-56" value={base} onChange={(e) => setBase(e.target.value)}>{zones.map((z) => <option key={z} value={z}>{city(z)}</option>)}</select></label>
        <button className="btn-ghost h-10" onClick={() => { const n = new Date(); setDate(n.toISOString().slice(0, 10)); setTime(n.toTimeString().slice(0, 5)); setBase(local); }}>Now</button>
      </div>

      <div className="space-y-2">
        {zones.map((z) => {
          const off = offsetOf(z, instant);
          const diff = (off - baseOff) / 60;
          const hour = +new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", hourCycle: "h23" }).format(instant);
          const night = hour < 7 || hour >= 22, work = hour >= 9 && hour < 18;
          return (
            <div key={z} className={cn("card flex flex-wrap items-center gap-4 px-4 py-3", z === base && "border-accent")}>
              <span className={cn("size-2.5 shrink-0 rounded-full", night ? "bg-indigo-400" : work ? "bg-emerald-500" : "bg-amber-400")} title={night ? "Night" : work ? "Working hours" : "Evening/morning"} />
              <div className="min-w-40 flex-1">
                <p className="font-medium">{city(z)}{z === local && <span className="chip ml-2">you</span>}</p>
                <p className="text-xs text-muted">{z} · {fmtOffset(off)}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl tabular-nums">{instant.toLocaleTimeString(undefined, { timeZone: z, hour: "2-digit", minute: "2-digit" })}</p>
                <p className="text-xs text-muted">{instant.toLocaleDateString(undefined, { timeZone: z, weekday: "short", month: "short", day: "numeric" })}{z !== base && ` · ${diff >= 0 ? "+" : ""}${diff}h`}</p>
              </div>
              <button className="btn-ghost size-8 px-0" aria-label="Remove" disabled={zones.length <= 1} onClick={() => { setZones(zones.filter((x) => x !== z)); if (base === z) setBase(zones.find((x) => x !== z)!); }}><X className="size-4" /></button>
            </div>
          );
        })}
      </div>

      <Panel title="Add a city or time zone">
        <div className="flex items-center gap-2"><Plus className="size-4 text-muted" /><input className="input" placeholder="e.g. Paris, Dubai, Sao Paulo" value={adding} onChange={(e) => setAdding(e.target.value)} /></div>
        {matches.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {matches.map((z) => <button key={z} className="rounded-full border border-border px-3 py-1 text-sm hover:border-accent" onClick={() => { setZones([...zones, canonical(z)]); setAdding(""); }}>{city(z)} <span className="text-xs text-muted">{z.split("/")[0]}</span></button>)}
          </div>
        )}
      </Panel>
      <p className="flex flex-wrap gap-4 text-xs text-muted">
        <span><span className="mr-1 inline-block size-2 rounded-full bg-emerald-500" />Working hours (9–18)</span>
        <span><span className="mr-1 inline-block size-2 rounded-full bg-amber-400" />Morning / evening</span>
        <span><span className="mr-1 inline-block size-2 rounded-full bg-indigo-400" />Night</span>
      </p>
    </div>
  );
}
