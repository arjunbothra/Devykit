"use client";

import { useMemo, useState } from "react";
import cronstrue from "cronstrue";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const FIELDS = [
  { name: "Minute", min: 0, max: 59 },
  { name: "Hour", min: 0, max: 23 },
  { name: "Day of month", min: 1, max: 31 },
  { name: "Month", min: 1, max: 12, names: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] },
  { name: "Day of week", min: 0, max: 6, names: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] },
];

const PRESETS = [
  ["*/5 * * * *", "Every 5 minutes"],
  ["0 * * * *", "Hourly"],
  ["0 9 * * 1-5", "Weekdays at 9"],
  ["0 0 * * *", "Daily at midnight"],
  ["0 0 * * 0", "Weekly on Sunday"],
  ["0 0 1 * *", "Monthly"],
  ["30 2 1 1 *", "Yearly"],
];

const MACROS: Record<string, string> = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };

/** Expand one cron field into the set of values it matches. */
function expand(field: string, f: (typeof FIELDS)[number]): Set<number> {
  const out = new Set<number>();
  let src = field.toUpperCase();
  f.names?.forEach((n, i) => (src = src.replaceAll(n, String(i + f.min))));
  for (const part of src.split(",")) {
    const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
    if (!m) throw new Error(`“${part}” isn’t valid in ${f.name.toLowerCase()}`);
    const step = m[3] ? +m[3] : 1;
    let lo = m[1] === "*" ? f.min : +m[1];
    let hi = m[2] ? +m[2] : m[1] === "*" || m[3] ? f.max : lo;
    if (f.name === "Day of week") { if (lo === 7) lo = 0; if (hi === 7) hi = 6; }
    if (lo < f.min || hi > f.max || lo > hi || step < 1) throw new Error(`“${part}” is out of range for ${f.name.toLowerCase()} (${f.min}–${f.max})`);
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return out;
}

function nextRuns(expr: string, count: number) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error("A cron expression has 5 fields: minute hour day month weekday.");
  const [mi, ho, dom, mo, dow] = parts.map((p, i) => expand(p, FIELDS[i]));
  const domStar = parts[2] === "*", dowStar = parts[4] === "*";
  const runs: Date[] = [];
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  const limit = Date.now() + 366 * 4 * 86400000;
  while (runs.length < count && d.getTime() < limit) {
    if (!mo.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0); continue; }
    // Standard cron: if both day fields are restricted, either may match.
    const dayOk = domStar && dowStar ? true : domStar ? dow.has(d.getDay()) : dowStar ? dom.has(d.getDate()) : dom.has(d.getDate()) || dow.has(d.getDay());
    if (!dayOk) { d.setDate(d.getDate() + 1); d.setHours(0, 0); continue; }
    if (!ho.has(d.getHours())) { d.setHours(d.getHours() + 1, 0); continue; }
    if (!mi.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1); continue; }
    runs.push(new Date(d));
    d.setMinutes(d.getMinutes() + 1);
  }
  return runs;
}

export default function CronParser() {
  const [expr, setExpr] = useState("0 9 * * 1-5");

  const res = useMemo(() => {
    const e = MACROS[expr.trim().toLowerCase()] ?? expr;
    try {
      const human = cronstrue.toString(e, { use24HourTimeFormat: false, verbose: true });
      return { human, runs: nextRuns(e, 8), parts: e.trim().split(/\s+/) };
    } catch (err) {
      return { error: typeof err === "string" ? err.replace(/^Error: /, "") : (err as Error).message };
    }
  }, [expr]);

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <input className="input h-14 text-center font-mono text-2xl tracking-wider" value={expr} onChange={(e) => setExpr(e.target.value)} spellCheck={false} />
        <div className="mt-3 grid grid-cols-5 gap-2 text-center">
          {FIELDS.map((f, i) => (
            <div key={f.name} className="rounded-lg bg-surface-2/60 px-1 py-1.5">
              <p className="font-mono text-sm">{res.parts?.[i] ?? "·"}</p>
              <p className="text-[10px] text-muted">{f.name}</p>
            </div>
          ))}
        </div>
        <p className={cn("mt-4 text-center text-lg font-medium", res.error && "text-danger")}>{res.error ?? `“${res.human}”`}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map(([e, label]) => (
          <button key={e} onClick={() => setExpr(e)} className={cn("rounded-full border px-3 py-1 text-sm transition", expr === e ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}>{label}</button>
        ))}
      </div>
      {res.runs && (
        <Panel title="Next runs (your local time)">
          <ol className="divide-y divide-border">
            {res.runs.map((r, i) => (
              <li key={i} className="flex justify-between py-2 text-sm">
                <span className="font-mono">{r.toLocaleString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                <span className="text-xs text-muted">{i === 0 ? "next" : ""}</span>
              </li>
            ))}
            {!res.runs.length && <li className="py-2 text-sm text-muted">No runs in the next 4 years (e.g. February 30th never happens).</li>}
          </ol>
        </Panel>
      )}
      <Panel title="Syntax">
        <div className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
          {[["*", "any value"], [",", "list: 1,15,30"], ["-", "range: 1-5"], ["/", "step: */10"], ["MON–SUN", "weekday names"], ["JAN–DEC", "month names"], ["@daily", "macros like @hourly, @weekly"]].map(([k, v]) => (
            <p key={k}><code className="font-mono text-accent">{k}</code> <span className="text-muted">{v}</span></p>
          ))}
        </div>
      </Panel>
    </div>
  );
}
