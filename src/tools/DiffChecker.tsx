"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Panel, Segmented, Toggle } from "./shared";
import { cn } from "@/lib/utils";

type Op = { type: "same" | "add" | "del"; text: string; a?: number; b?: number };

/** Line diff via LCS (fine for the few-thousand-line inputs a browser tool sees). */
function diffLines(a: string[], b: string[], norm: (s: string) => string): Op[] {
  const n = a.length, m = b.length;
  if (n * m > 25_000_000) throw new Error("Inputs are too large to compare in the browser.");
  const A = a.map(norm), B = b.map(norm);
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: Op[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) ops.push({ type: "same", text: b[j], a: ++i, b: ++j });
    else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ type: "del", text: a[i], a: ++i });
    else ops.push({ type: "add", text: b[j], b: ++j });
  }
  while (i < n) ops.push({ type: "del", text: a[i], a: ++i });
  while (j < m) ops.push({ type: "add", text: b[j], b: ++j });
  return ops;
}

export default function DiffChecker() {
  const [left, setLeft] = useState("The quick brown fox\njumps over\nthe lazy dog.\nThe end.");
  const [right, setRight] = useState("The quick brown fox\nleaps over\nthe lazy dog.\nAnd naps.\nThe end.");
  const [ignoreWs, setIgnoreWs] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [view, setView] = useState<"unified" | "split">("split");

  const result = useMemo(() => {
    const norm = (s: string) => {
      let x = s;
      if (ignoreWs) x = x.replace(/\s+/g, " ").trim();
      if (ignoreCase) x = x.toLowerCase();
      return x;
    };
    try {
      return { ops: diffLines(left.split("\n"), right.split("\n"), norm) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [left, right, ignoreWs, ignoreCase]);

  const ops = result.ops ?? [];
  const added = ops.filter((o) => o.type === "add").length;
  const removed = ops.filter((o) => o.type === "del").length;

  // Pair deletions with additions for side-by-side rows.
  const rows: { l?: Op; r?: Op }[] = [];
  for (let k = 0; k < ops.length; ) {
    if (ops[k].type === "same") { rows.push({ l: ops[k], r: ops[k] }); k++; continue; }
    const dels: Op[] = [], adds: Op[] = [];
    while (k < ops.length && ops[k].type === "del") dels.push(ops[k++]);
    while (k < ops.length && ops[k].type === "add") adds.push(ops[k++]);
    for (let x = 0; x < Math.max(dels.length, adds.length); x++) rows.push({ l: dels[x], r: adds[x] });
  }

  const line = (o: Op | undefined, side: "a" | "b") => (
    <div className={cn("flex min-h-6 font-mono text-[13px]", o?.type === "del" && "bg-rose-500/10", o?.type === "add" && "bg-emerald-500/10", !o && "bg-surface-2/60")}>
      <span className="w-10 shrink-0 select-none pr-2 text-right text-muted/70">{o?.[side] ?? ""}</span>
      <span className={cn("w-4 shrink-0 select-none", o?.type === "del" ? "text-rose-500" : "text-emerald-500")}>{o?.type === "del" ? "−" : o?.type === "add" ? "+" : ""}</span>
      <span className="whitespace-pre-wrap break-all pr-2">{o?.text}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <Panel title="Original">
          <textarea className="textarea h-48 resize-y" value={left} onChange={(e) => setLeft(e.target.value)} spellCheck={false} />
        </Panel>
        <button className="btn-secondary self-center justify-self-center" onClick={() => { setLeft(right); setRight(left); }} aria-label="Swap">
          <ArrowLeftRight className="size-4" />
        </button>
        <Panel title="Changed">
          <textarea className="textarea h-48 resize-y" value={right} onChange={(e) => setRight(e.target.value)} spellCheck={false} />
        </Panel>
      </div>

      <Panel
        title={
          <span className="flex items-center gap-3">
            Differences
            <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">+{added}</span>
            <span className="font-mono text-xs text-rose-600 dark:text-rose-400">−{removed}</span>
          </span>
        }
        actions={<Segmented value={view} onChange={setView} options={[{ value: "split", label: "Split" }, { value: "unified", label: "Unified" }]} />}
      >
        <div className="mb-3 flex flex-wrap gap-x-6">
          <div className="w-52"><Toggle checked={ignoreWs} onChange={setIgnoreWs} label="Ignore whitespace" /></div>
          <div className="w-44"><Toggle checked={ignoreCase} onChange={setIgnoreCase} label="Ignore case" /></div>
        </div>
        {result.error ? (
          <p className="text-sm text-danger">{result.error}</p>
        ) : added + removed === 0 ? (
          <p className="rounded-xl bg-surface-2 py-8 text-center text-sm text-muted">The two texts are identical.</p>
        ) : view === "unified" ? (
          <div className="overflow-hidden rounded-xl border border-border">{ops.map((o, i) => <div key={i}>{line(o, o.type === "add" ? "b" : "a")}</div>)}</div>
        ) : (
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-border">
            {rows.map((r, i) => (
              <div key={i} className="contents">
                <div className="border-r border-border">{line(r.l, "a")}</div>
                {line(r.r, "b")}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
