"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { baseName, cn, downloadBlob } from "@/lib/utils";
import { parseCsv } from "./CsvJson";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

const SAMPLE = `name,team,score,joined
Asha,Design,92,2023-04-02
Ben,Engineering,78,2022-11-15
Chen,Engineering,85,2021-06-30
Dara,Marketing,64,2024-01-08
Eli,Design,88,2023-09-19
Fay,Engineering,,2020-03-11`;

const guessDelim = (t: string) => {
  const line = t.split(/\r?\n/)[0] ?? "";
  return [",", "\t", ";", "|"].reduce((a, d) => (line.split(d).length > line.split(a).length ? d : a), ",");
};

const toCsv = (rows: string[][], d = ",") => rows.map((r) => r.map((c) => (/["\n\r]/.test(c) || c.includes(d) ? `"${c.replace(/"/g, '""')}"` : c)).join(d)).join("\n");

/** Shared CSV input: paste or drop. Returns header + rows. */
function useCsv() {
  const [text, setText] = useState(SAMPLE);
  const [name, setName] = useState("data");
  const load = async (f: File) => { setText(await f.text()); setName(baseName(f.name)); };
  usePendingFile(load);
  const rows = useMemo(() => parseCsv(text, guessDelim(text)), [text]);
  const header = rows[0] ?? [];
  const body = rows.slice(1).map((r) => header.map((_, i) => r[i] ?? ""));
  const input = (
    <Panel title="CSV" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setText("")}>Clear</button>}>
      <div className="space-y-2">
        <FileDrop accept=".csv,.tsv,text/csv,text/plain" compact onFiles={(f) => load(f[0])} title="Drop a CSV file" />
        <textarea className="textarea h-48 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder="…or paste CSV here" spellCheck={false} />
      </div>
    </Panel>
  );
  return { header, body, name, input };
}

const num = (v: string) => (v.trim() !== "" && !isNaN(+v.replace(/,/g, "")) ? +v.replace(/,/g, "") : null);

// ---------------- Analyzer ----------------
export function CsvAnalyzer() {
  const { header, body, input } = useCsv();
  const cols = header.map((h, i) => {
    const vals = body.map((r) => r[i]);
    const filled = vals.filter((v) => v.trim() !== "");
    const nums = filled.map(num).filter((n): n is number => n !== null);
    const isNum = filled.length > 0 && nums.length / filled.length > 0.9;
    const isDate = !isNum && filled.length > 0 && filled.filter((v) => /\d/.test(v) && !isNaN(Date.parse(v))).length / filled.length > 0.9;
    const counts = new Map<string, number>();
    filled.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const sorted = [...nums].sort((a, b) => a - b);
    const mean = nums.reduce((s, n) => s + n, 0) / (nums.length || 1);
    return {
      name: h || `Column ${i + 1}`, type: isNum ? "number" : isDate ? "date" : "text",
      empty: vals.length - filled.length, unique: counts.size, top,
      min: sorted[0], max: sorted[sorted.length - 1], mean,
      median: sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : 0,
    };
  });
  const dupes = body.length - new Set(body.map((r) => r.join("\u0000"))).size;
  const f = (n: number) => (Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 }));

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      {input}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Rows" value={body.length.toLocaleString()} />
          <Stat label="Columns" value={header.length} />
          <Stat label="Empty cells" value={cols.reduce((s, c) => s + c.empty, 0)} tone={cols.some((c) => c.empty) ? "bad" : "good"} />
          <Stat label="Duplicate rows" value={dupes} tone={dupes ? "bad" : "good"} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {cols.map((c) => (
            <div key={c.name} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-medium">{c.name}</p>
                <span className="chip">{c.type}</span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-y-2 text-xs">
                <dt className="text-muted">Unique</dt><dd className="col-span-2 font-mono">{c.unique}</dd>
                <dt className="text-muted">Empty</dt><dd className={cn("col-span-2 font-mono", c.empty && "text-danger")}>{c.empty}</dd>
                {c.type === "number" ? (<>
                  <dt className="text-muted">Min · Max</dt><dd className="col-span-2 font-mono">{f(c.min)} · {f(c.max)}</dd>
                  <dt className="text-muted">Mean</dt><dd className="col-span-2 font-mono">{f(c.mean)}</dd>
                  <dt className="text-muted">Median</dt><dd className="col-span-2 font-mono">{f(c.median)}</dd>
                </>) : (<>
                  <dt className="text-muted">Most common</dt><dd className="col-span-2 truncate font-mono">{c.top.map(([v, n]) => `${v} (${n})`).join(", ") || "—"}</dd>
                </>)}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------- Cleaner ----------------
export function CsvCleaner() {
  const { header, body, name, input } = useCsv();
  const [o, setO] = useState({ trim: true, collapse: true, empty: true, dupes: true, headers: false });
  const set = (k: keyof typeof o) => (v: boolean) => setO({ ...o, [k]: v });

  let h = [...header];
  let rows = body.map((r) => r.map((c) => { let v = c; if (o.trim) v = v.trim(); if (o.collapse) v = v.replace(/\s+/g, " "); return v; }));
  if (o.headers) h = h.map((x) => x.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  const before = rows.length;
  if (o.empty) rows = rows.filter((r) => r.some((c) => c.trim() !== ""));
  const emptyRemoved = before - rows.length;
  let dupesRemoved = 0;
  if (o.dupes) { const seen = new Set<string>(); rows = rows.filter((r) => { const k = r.join("\u0000"); if (seen.has(k)) { dupesRemoved++; return false; } seen.add(k); return true; }); }
  const out = toCsv([h, ...rows]);

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        {input}
        <Panel title="Clean up">
          <div className="divide-y divide-border">
            <Toggle checked={o.trim} onChange={set("trim")} label="Trim spaces around values" />
            <Toggle checked={o.collapse} onChange={set("collapse")} label="Collapse repeated spaces" />
            <Toggle checked={o.empty} onChange={set("empty")} label="Remove empty rows" />
            <Toggle checked={o.dupes} onChange={set("dupes")} label="Remove duplicate rows" />
            <Toggle checked={o.headers} onChange={set("headers")} label="snake_case the headers" />
          </div>
        </Panel>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Rows kept" value={rows.length} />
          <Stat label="Empty removed" value={emptyRemoved} />
          <Stat label="Duplicates removed" value={dupesRemoved} />
        </div>
        <Panel title="Cleaned CSV" actions={<><CopyButton value={out} iconOnly /><button className="btn-ghost size-8 px-0" aria-label="Download CSV" onClick={() => downloadBlob(new Blob([out], { type: "text/csv" }), `${name}-clean.csv`)}><Download className="size-4" /></button></>}>
          <div className="max-h-[28rem] overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-2"><tr>{h.map((x, i) => <th key={i} className="px-3 py-2 font-medium">{x}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">{rows.slice(0, 200).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="whitespace-nowrap px-3 py-1.5 font-mono">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
          {rows.length > 200 && <p className="mt-2 text-xs text-muted">Showing the first 200 rows; the download has all {rows.length}.</p>}
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Chart ----------------
const PALETTE = ["#7c6cff", "#22c55e", "#f59e0b", "#06b6d4", "#ef4444", "#ec4899", "#84cc16", "#a855f7"];

export function CsvChart() {
  const { header, body, name, input } = useCsv();
  const numericCols = header.map((_, i) => i).filter((i) => body.length && body.filter((r) => num(r[i]) !== null).length / body.length > 0.6);
  const [kind, setKind] = useState<"bar" | "line" | "pie">("bar");
  const [xSel, setX] = useState(0);
  const [ySel, setY] = useState<number | null>(null);
  const x = Math.min(xSel, Math.max(0, header.length - 1));
  const y = ySel !== null && numericCols.includes(ySel) ? ySel : numericCols.find((i) => i !== x) ?? numericCols[0] ?? -1;

  // Aggregate (sum) by the label column so repeated labels combine.
  const agg = new Map<string, number>();
  if (y >= 0) body.forEach((r) => { const v = num(r[y]); if (v !== null) agg.set(r[x] || "(blank)", (agg.get(r[x] || "(blank)") ?? 0) + v); });
  const data = [...agg].slice(0, 40);
  const max = Math.max(1, ...data.map((d) => d[1]));
  const min = Math.min(0, ...data.map((d) => d[1]));
  const W = 640, H = 320, P = { l: 48, r: 12, t: 12, b: 56 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const sy = (v: number) => P.t + ih - ((v - min) / (max - min || 1)) * ih;
  const total = data.reduce((s, d) => s + Math.max(0, d[1]), 0) || 1;

  const svgId = "csv-chart-svg";
  const exportPng = () => {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const s = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
      const ctx = c.getContext("2d")!; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => b && downloadBlob(b, `${name}-chart.png`));
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  };

  const ticks = Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4);

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        {input}
        <Panel title="Chart">
          <div className="space-y-3">
            <Segmented value={kind} onChange={setKind} options={[{ value: "bar", label: "Bar" }, { value: "line", label: "Line" }, { value: "pie", label: "Pie" }]} />
            <label className="block"><span className="label">Labels</span><select className="input" value={x} onChange={(e) => setX(+e.target.value)}>{header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}</select></label>
            <label className="block"><span className="label">Values</span><select className="input" value={y} onChange={(e) => setY(+e.target.value)}>{numericCols.map((i) => <option key={i} value={i}>{header[i]}</option>)}</select></label>
            <p className="text-xs text-muted">Rows with the same label are added together.</p>
          </div>
        </Panel>
      </div>
      <Panel title={y >= 0 ? `${header[y]} by ${header[x]}` : "Chart"} actions={<button className="btn-ghost h-8 text-xs" disabled={!data.length} onClick={exportPng}><Download className="size-3.5" /> PNG</button>}>
        {!data.length ? <ErrorNote>Add a CSV with at least one numeric column to chart it.</ErrorNote> : (
          <div className="rounded-xl bg-white p-2">
            <svg id={svgId} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} className="w-full" fontFamily="system-ui, sans-serif">
              {kind === "pie" ? (() => {
                let a = -Math.PI / 2;
                const cx = 200, cy = H / 2, r = 130;
                return (<>
                  {data.map(([l, v], i) => {
                    const f = Math.max(0, v) / total, a2 = a + f * Math.PI * 2;
                    const large = f > 0.5 ? 1 : 0;
                    const d = f >= 0.9999 ? `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0` : `M${cx},${cy}L${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a2)},${cy + r * Math.sin(a2)}Z`;
                    a = a2;
                    return <path key={l} d={d} fill={PALETTE[i % PALETTE.length]} stroke="#fff" strokeWidth="2" />;
                  })}
                  {data.slice(0, 12).map(([l, v], i) => (
                    <g key={l} transform={`translate(380 ${30 + i * 22})`}>
                      <rect width="12" height="12" rx="3" fill={PALETTE[i % PALETTE.length]} />
                      <text x="20" y="10" fontSize="12" fill="#27272a">{l.slice(0, 22)} · {Math.round((Math.max(0, v) / total) * 100)}%</text>
                    </g>
                  ))}
                </>);
              })() : (<>
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={P.l} x2={W - P.r} y1={sy(t)} y2={sy(t)} stroke="#e4e4e7" />
                    <text x={P.l - 6} y={sy(t) + 4} fontSize="10" textAnchor="end" fill="#71717a">{+t.toFixed(2) >= 1000 ? `${+(t / 1000).toFixed(1)}k` : +t.toFixed(2)}</text>
                  </g>
                ))}
                {kind === "bar" ? data.map(([l, v], i) => {
                  const bw = iw / data.length;
                  return <rect key={l} x={P.l + i * bw + bw * 0.15} width={bw * 0.7} y={Math.min(sy(v), sy(0))} height={Math.abs(sy(v) - sy(0))} rx="3" fill={PALETTE[0]} />;
                }) : (<>
                  <polyline fill="none" stroke={PALETTE[0]} strokeWidth="2.5" strokeLinejoin="round" points={data.map(([, v], i) => `${P.l + (iw / data.length) * (i + 0.5)},${sy(v)}`).join(" ")} />
                  {data.map(([l, v], i) => <circle key={l} cx={P.l + (iw / data.length) * (i + 0.5)} cy={sy(v)} r="3.5" fill={PALETTE[0]} />)}
                </>)}
                {data.map(([l], i) => {
                  const cx = P.l + (iw / data.length) * (i + 0.5);
                  return <text key={l} x={cx} y={H - P.b + 14} fontSize="10" fill="#52525b" textAnchor="end" transform={`rotate(-35 ${cx} ${H - P.b + 14})`}>{l.slice(0, 14)}</text>;
                })}
              </>)}
            </svg>
          </div>
        )}
      </Panel>
    </div>
  );
}

// ---------------- JSON tree ----------------
type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

function Node({ k, v, path, depth, open, toggle, onPick }: { k: string | null; v: Json; path: string; depth: number; open: Set<string>; toggle: (p: string) => void; onPick: (p: string) => void }) {
  const isObj = v !== null && typeof v === "object";
  const entries = isObj ? (Array.isArray(v) ? v.map((x, i) => [String(i), x] as const) : Object.entries(v)) : [];
  const isOpen = open.has(path);
  const keyEl = k !== null && <span className="text-accent">{k}</span>;
  return (
    <div className="font-mono text-[13px] leading-6">
      <div className="flex items-center gap-1 rounded hover:bg-surface-2/70" style={{ paddingLeft: depth * 16 }}>
        {isObj ? <button onClick={() => toggle(path)} className="grid size-4 place-items-center text-muted" aria-label={isOpen ? "Collapse" : "Expand"}>{isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}</button> : <span className="w-4" />}
        <button className="flex min-w-0 items-center gap-1 text-left" onClick={() => onPick(path)} title="Copy path">
          {keyEl}{k !== null && <span className="text-muted">:</span>}
          {isObj ? (
            <span className="text-muted">{Array.isArray(v) ? `[${entries.length}]` : `{${entries.length}}`}</span>
          ) : (
            <span className={cn("truncate", typeof v === "string" ? "text-emerald-600 dark:text-emerald-400" : typeof v === "number" ? "text-sky-600 dark:text-sky-400" : "text-amber-600 dark:text-amber-400")}>{typeof v === "string" ? `"${v}"` : String(v)}</span>
          )}
        </button>
      </div>
      {isObj && isOpen && entries.map(([ck, cv]) => (
        <Node key={ck} k={ck} v={cv} depth={depth + 1} open={open} toggle={toggle} onPick={onPick} path={Array.isArray(v) ? `${path}[${ck}]` : /^[A-Za-z_$][\w$]*$/.test(ck) ? `${path}.${ck}` : `${path}[${JSON.stringify(ck)}]`} />
      ))}
    </div>
  );
}

function allPaths(v: Json, path: string, out: Set<string>, depth: number, max: number) {
  if (v === null || typeof v !== "object" || depth > max) return;
  out.add(path);
  (Array.isArray(v) ? v.map((x, i) => [`${path}[${i}]`, x] as const) : Object.entries(v).map(([k, x]) => [/^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`, x] as const)).forEach(([p, x]) => allPaths(x, p, out, depth + 1, max));
}

const JSON_SAMPLE = `{"user":{"id":42,"name":"Asha","roles":["admin","editor"],"active":true},"settings":{"theme":"glass","notifications":{"email":true,"push":false}},"tags":null}`;

export function JsonViewer() {
  const [text, setText] = useState(JSON_SAMPLE);
  const [openSet, setOpen] = useState<Set<string> | null>(null);
  const [picked, setPicked] = useState("$");
  usePendingFile(async (f) => { setText(await f.text()); setOpen(null); });

  let data: Json = null, error = "";
  try { data = JSON.parse(text); } catch (e) { error = (e as Error).message; }
  const open = openSet ?? (() => { const s = new Set<string>(); allPaths(data, "$", s, 0, 1); return s; })();
  const toggle = (p: string) => { const n = new Set(open); if (n.has(p)) n.delete(p); else n.add(p); setOpen(n); };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="JSON" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setText(""); setOpen(null); }}>Clear</button>}>
        <div className="space-y-2">
          <FileDrop accept=".json,application/json" compact onFiles={async (f) => { setText(await f[0].text()); setOpen(null); }} title="Drop a JSON file" />
          <textarea className="textarea h-80 font-mono text-xs" value={text} onChange={(e) => { setText(e.target.value); setOpen(null); }} spellCheck={false} />
          <ErrorNote>{text.trim() && error}</ErrorNote>
        </div>
      </Panel>
      <Panel title="Tree" actions={<>
        <button className="btn-ghost h-8 text-xs" onClick={() => { const s = new Set<string>(); allPaths(data, "$", s, 0, 99); setOpen(s); }}>Expand all</button>
        <button className="btn-ghost h-8 text-xs" onClick={() => setOpen(new Set())}>Collapse</button>
      </>}>
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-surface-2/60 px-3 py-1.5">
          <span className="text-xs text-muted">Path</span>
          <code className="min-w-0 flex-1 truncate text-xs">{picked}</code>
          <CopyButton value={picked} iconOnly />
        </div>
        <div className="max-h-[28rem] overflow-auto">{!error && <Node k={null} v={data} path="$" depth={0} open={open} toggle={toggle} onPick={setPicked} />}</div>
      </Panel>
    </div>
  );
}
