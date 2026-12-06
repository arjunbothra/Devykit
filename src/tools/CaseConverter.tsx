"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

/** Split any identifier or phrase into lowercase words. */
const words = (s: string) =>
  s
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w.toLowerCase());

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const SMALL = new Set("a an and as at but by for in nor of on or so the to up yet".split(" "));

const perLine = (fn: (s: string) => string) => (s: string) => s.split("\n").map(fn).join("\n");

const CASES: { name: string; fn: (s: string) => string }[] = [
  { name: "UPPER CASE", fn: (s) => s.toUpperCase() },
  { name: "lower case", fn: (s) => s.toLowerCase() },
  { name: "Title Case", fn: perLine((s) => s.toLowerCase().replace(/[\p{L}\p{N}']+/gu, (w, i) => (i > 0 && SMALL.has(w) ? w : cap(w)))) },
  { name: "Sentence case", fn: (s) => s.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, p, c) => p + c.toUpperCase()) },
  { name: "camelCase", fn: perLine((s) => words(s).map((w, i) => (i ? cap(w) : w)).join("")) },
  { name: "PascalCase", fn: perLine((s) => words(s).map(cap).join("")) },
  { name: "snake_case", fn: perLine((s) => words(s).join("_")) },
  { name: "CONSTANT_CASE", fn: perLine((s) => words(s).join("_").toUpperCase()) },
  { name: "kebab-case", fn: perLine((s) => words(s).join("-")) },
  { name: "dot.case", fn: perLine((s) => words(s).join(".")) },
  { name: "aLtErNaTiNg", fn: (s) => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join("") },
  { name: "iNVERSE", fn: (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("") },
];

export default function CaseConverter() {
  const [text, setText] = useState("the quick brown fox jumps over the lazy dog");

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Panel title="Your text" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setText("")}>Clear</button>}>
        <textarea autoFocus className="textarea h-[26rem] resize-none font-sans text-[15px]" value={text} onChange={(e) => setText(e.target.value)} />
      </Panel>
      <div className="grid content-start gap-2 sm:grid-cols-2">
        {CASES.map((c) => {
          const out = c.fn(text);
          return (
            <div key={c.name} className="card group p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-muted">{c.name}</span>
                <CopyButton value={out} iconOnly className="-my-1.5 -mr-1.5" />
              </div>
              <button onClick={() => setText(out)} className="line-clamp-3 w-full break-all text-left font-mono text-[13px] hover:text-accent" title="Use this as input">
                {out || <span className="text-muted">—</span>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
