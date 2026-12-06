"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { downloadBlob } from "@/lib/utils";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";

/** RFC 4180-ish CSV parser: quotes, escaped quotes, newlines inside quotes. */
export function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ""));
}

const typed = (v: string): unknown => {
  if (v === "") return "";
  if (v === "true" || v === "false") return v === "true";
  if (v === "null") return null;
  if (/^-?\d+(\.\d+)?$/.test(v) && !/^-?0\d/.test(v)) return Number(v);
  return v;
};

const csvCell = (v: unknown, delim: string) => {
  const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /["\n\r]/.test(s) || s.includes(delim) ? `"${s.replace(/"/g, '""')}"` : s;
};

const SAMPLE = `id,name,city,qty
1,Ada,Paris,12
2,Lin,"Oslo, NO",8
3,Mo,Rome,21`;

export default function CsvJson() {
  const [dir, setDir] = useState<"csv2json" | "json2csv">("csv2json");
  const [input, setInput] = useState(SAMPLE);
  const [delim, setDelim] = useState(",");
  const [header, setHeader] = useState(true);
  const [infer, setInfer] = useState(true);

  usePendingFile(async (f) => {
    const t = await f.text();
    setDir(f.name.toLowerCase().endsWith(".json") ? "json2csv" : "csv2json");
    setInput(t);
  });

  const result = useMemo(() => {
    try {
      if (dir === "csv2json") {
        const rows = parseCsv(input, delim === "\\t" ? "\t" : delim);
        if (!rows.length) return { text: "", table: [] as string[][] };
        const conv = (v: string) => (infer ? typed(v) : v);
        const data = header
          ? rows.slice(1).map((r) => Object.fromEntries(rows[0].map((h, i) => [h || `column${i + 1}`, conv(r[i] ?? "")])))
          : rows.map((r) => r.map(conv));
        return { text: JSON.stringify(data, null, 2), table: rows };
      }
      const data = JSON.parse(input);
      const arr: unknown[] = Array.isArray(data) ? data : [data];
      const d = delim === "\\t" ? "\t" : delim;
      if (arr.every((r) => Array.isArray(r))) {
        const rows = (arr as unknown[][]).map((r) => r.map((v) => csvCell(v, d)));
        return { text: rows.map((r) => r.join(d)).join("\n"), table: rows };
      }
      const keys = [...new Set(arr.flatMap((r) => (r && typeof r === "object" ? Object.keys(r) : [])))];
      const rows = arr.map((r) => keys.map((k) => csvCell((r as Record<string, unknown>)?.[k], d)));
      const all = header ? [keys.map((k) => csvCell(k, d)), ...rows] : rows;
      return { text: all.map((r) => r.join(d)).join("\n"), table: [keys, ...rows] };
    } catch (e) {
      return { error: (e as Error).message, text: "", table: [] };
    }
  }, [input, dir, delim, header, infer]);

  const swap = () => {
    if (result.error) return;
    setInput(result.text);
    setDir(dir === "csv2json" ? "json2csv" : "csv2json");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={dir} onChange={setDir} options={[{ value: "csv2json", label: "CSV → JSON" }, { value: "json2csv", label: "JSON → CSV" }]} />
        <button className="btn-ghost" onClick={swap}><ArrowLeftRight className="size-4" /> Swap</button>
        <Segmented value={delim} onChange={setDelim} options={[{ value: ",", label: "," }, { value: ";", label: ";" }, { value: "\\t", label: "Tab" }, { value: "|", label: "|" }]} />
        <div className="w-36"><Toggle checked={header} onChange={setHeader} label="Header row" /></div>
        {dir === "csv2json" && <div className="w-36"><Toggle checked={infer} onChange={setInfer} label="Detect types" /></div>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={dir === "csv2json" ? "CSV" : "JSON"} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setInput("")}>Clear</button>}>
          <textarea className="textarea h-72 resize-none" spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} />
        </Panel>
        <Panel
          title={dir === "csv2json" ? "JSON" : "CSV"}
          actions={
            <>
              <CopyButton value={result.text} iconOnly />
              <button className="btn-ghost size-8 px-0" aria-label="Download" disabled={!result.text} onClick={() => downloadBlob(new Blob([result.text]), dir === "csv2json" ? "data.json" : "data.csv")}>
                <Download className="size-4" />
              </button>
            </>
          }
        >
          {result.error ? <p className="h-72 text-sm text-danger">{result.error}</p> : <pre className="h-72 overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{result.text}</pre>}
        </Panel>
      </div>
      {!result.error && result.table.length > 1 && (
        <Panel title={`Preview · ${result.table.length - 1} rows`}>
          <div className="max-h-80 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface-2">
                <tr>{result.table[0].map((h, i) => <th key={i} className="whitespace-nowrap border-b border-border px-3 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.table.slice(1, 201).map((r, i) => (
                  <tr key={i} className="hover:bg-surface-2/50">{result.table[0].map((_, j) => <td key={j} className="whitespace-nowrap px-3 py-1.5 font-mono text-xs">{r[j]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
