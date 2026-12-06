"use client";

import { useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Minus, Plus } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { parseCsv } from "./CsvJson";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

type Align = "left" | "center" | "right";

const INITIAL = [
  ["Tool", "Category", "Runs locally"],
  ["JSON Formatter", "Data", "Yes"],
  ["Regex Tester", "Developer", "Yes"],
];

export default function MarkdownTable() {
  const [rows, setRows] = useState<string[][]>(INITIAL);
  const [align, setAlign] = useState<Align[]>(["left", "left", "center"]);
  const [csv, setCsv] = useState("");

  const cols = rows[0].length;
  const set = (r: number, c: number, v: string) => setRows((x) => x.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? v : cell)) : row)));
  const addRow = () => setRows((x) => [...x, Array(cols).fill("")]);
  const addCol = () => { setRows((x) => x.map((r, i) => [...r, i ? "" : `Column ${cols + 1}`])); setAlign((a) => [...a, "left"]); };
  const delRow = (i: number) => rows.length > 2 && setRows((x) => x.filter((_, j) => j !== i));
  const delCol = (c: number) => { if (cols > 1) { setRows((x) => x.map((r) => r.filter((_, j) => j !== c))); setAlign((a) => a.filter((_, j) => j !== c)); } };

  const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const widths = Array.from({ length: cols }, (_, c) => Math.max(3, ...rows.map((r) => esc(r[c] ?? "").length)));
  const line = (r: string[]) => "| " + r.map((cell, c) => { const t = esc(cell ?? ""); const w = widths[c]; return align[c] === "right" ? t.padStart(w) : align[c] === "center" ? t.padStart(Math.floor((w + t.length) / 2)).padEnd(w) : t.padEnd(w); }).join(" | ") + " |";
  const sep = "| " + widths.map((w, c) => (align[c] === "center" ? ":" + "-".repeat(w - 2) + ":" : align[c] === "right" ? "-".repeat(w - 1) + ":" : "-".repeat(w))).join(" | ") + " |";
  const md = [line(rows[0]), sep, ...rows.slice(1).map(line)].join("\n");

  const importCsv = () => {
    const parsed = parseCsv(csv, csv.includes("\t") ? "\t" : ",");
    if (!parsed.length) return;
    const w = Math.max(...parsed.map((r) => r.length));
    setRows(parsed.map((r) => [...r, ...Array(w - r.length).fill("")]));
    setAlign(Array(w).fill("left"));
    setCsv("");
  };

  const AlignIcon = { left: AlignLeft, center: AlignCenter, right: AlignRight };

  return (
    <div className="space-y-4">
      <Panel title="Table" actions={<><button className="btn-secondary h-8 text-xs" onClick={addRow}><Plus className="size-3.5" /> Row</button><button className="btn-secondary h-8 text-xs" onClick={addCol}><Plus className="size-3.5" /> Column</button></>}>
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1">
            <thead>
              <tr>
                {align.map((a, c) => {
                  const Icon = AlignIcon[a];
                  return (
                    <th key={c} className="text-left">
                      <div className="flex gap-1">
                        <button className="btn-ghost h-7 px-2" title="Change alignment" onClick={() => setAlign((x) => x.map((v, j) => (j === c ? (v === "left" ? "center" : v === "center" ? "right" : "left") : v)))}><Icon className="size-3.5" /></button>
                        <button className="btn-ghost h-7 px-2" title="Delete column" disabled={cols < 2} onClick={() => delCol(c)}><Minus className="size-3.5" /></button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, c) => (
                    <td key={c}><input className={cn("input h-9 min-w-36", i === 0 && "font-semibold")} style={{ textAlign: align[c] }} value={cell} onChange={(e) => set(i, c, e.target.value)} /></td>
                  ))}
                  <td>{i > 0 && <button className="btn-ghost size-8 px-0" aria-label="Delete row" disabled={rows.length <= 2} onClick={() => delRow(i)}><Minus className="size-3.5" /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Markdown" actions={<CopyButton value={md} iconOnly />}>
          <pre className="h-56 overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{md}</pre>
        </Panel>
        <Panel title="Import CSV or paste from a spreadsheet" actions={<button className="btn-secondary h-8 text-xs" disabled={!csv.trim()} onClick={importCsv}>Import</button>}>
          <textarea className="textarea h-56 resize-none" placeholder={"name,role\nAda,maintainer"} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </Panel>
      </div>
    </div>
  );
}
