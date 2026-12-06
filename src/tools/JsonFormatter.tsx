"use client";

import { useMemo, useState } from "react";
import { Check, Download, Upload } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { downloadBlob } from "@/lib/utils";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";

const SAMPLE = `{"name":"DevyKit","local":true,"tools":["json","regex","pdf"],"stats":{"users":1200,"rating":4.9}}`;

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]));
  return v;
}

/** Turn a JSON.parse error into a line/column hint. */
function locate(err: Error, text: string) {
  const m = err.message.match(/position (\d+)/) ?? err.message.match(/column (\d+)/);
  const lineM = err.message.match(/line (\d+)/);
  if (lineM && m) return `line ${lineM[1]}, column ${m[1]}`;
  if (m) {
    const before = text.slice(0, +m[1]);
    const line = before.split("\n").length;
    return `line ${line}, column ${before.length - before.lastIndexOf("\n")}`;
  }
  return "";
}

export default function JsonFormatter() {
  const [input, setInput] = useState(SAMPLE);
  const [indent, setIndent] = useState<"2" | "4" | "tab" | "min">("2");
  const [sort, setSort] = useState(false);

  usePendingFile(async (f) => setInput(await f.text()));

  const result = useMemo(() => {
    if (!input.trim()) return { ok: true as const, text: "", stats: null };
    try {
      let v = JSON.parse(input);
      if (sort) v = sortKeys(v);
      const space = indent === "min" ? undefined : indent === "tab" ? "\t" : +indent;
      const text = JSON.stringify(v, null, space);
      let keys = 0, depth = 0;
      const walk = (x: unknown, d: number) => {
        depth = Math.max(depth, d);
        if (x && typeof x === "object") for (const [k, c] of Object.entries(x)) { if (!Array.isArray(x)) keys++; walk(c, d + 1); void k; }
      };
      walk(v, 0);
      return { ok: true as const, text, stats: { keys, depth, size: new Blob([text]).size } };
    } catch (e) {
      return { ok: false as const, error: (e as Error).message, where: locate(e as Error, input) };
    }
  }, [input, indent, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }, { value: "min", label: "Minify" }]} />
        <div className="w-36"><Toggle checked={sort} onChange={setSort} label="Sort keys" /></div>
        <label className="btn-secondary ml-auto cursor-pointer">
          <Upload className="size-4" /> Open file
          <input type="file" accept=".json,application/json,text/plain" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setInput(await f.text()); }} />
        </label>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Input" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setInput("")}>Clear</button>}>
          <textarea className="textarea h-[28rem] resize-none" spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste JSON here…" />
        </Panel>
        <Panel
          title={
            result.ok ? (
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> Valid JSON</span>
            ) : (
              <span className="text-danger">Invalid JSON</span>
            )
          }
          actions={
            result.ok && result.text ? (
              <>
                <CopyButton value={result.text} iconOnly />
                <button className="btn-ghost size-8 px-0" aria-label="Download" onClick={() => downloadBlob(new Blob([result.text], { type: "application/json" }), "formatted.json")}>
                  <Download className="size-4" />
                </button>
              </>
            ) : null
          }
        >
          {result.ok ? (
            <pre className="h-[28rem] overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed">{result.text}</pre>
          ) : (
            <div className="h-[28rem] rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm">
              <p className="font-medium text-danger">{result.error}</p>
              {result.where && <p className="mt-1 text-muted">Near {result.where}</p>}
            </div>
          )}
          {result.ok && result.stats && (
            <p className="mt-2 flex gap-4 font-mono text-xs text-muted">
              <span>{result.stats.keys} keys</span><span>depth {result.stats.depth}</span><span>{result.stats.size} bytes</span>
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
