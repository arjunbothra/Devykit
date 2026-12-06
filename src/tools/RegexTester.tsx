"use client";

import { useMemo, useState } from "react";
import { Panel } from "./shared";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";

const FLAGS = [
  { f: "g", label: "global" },
  { f: "i", label: "ignore case" },
  { f: "m", label: "multiline" },
  { f: "s", label: "dot all" },
  { f: "u", label: "unicode" },
];

const PRESETS = [
  { name: "Email", pattern: String.raw`[\w.+-]+@[\w-]+\.[\w.]+` },
  { name: "URL", pattern: String.raw`https?:\/\/[^\s]+` },
  { name: "ISO date", pattern: String.raw`(\d{4})-(\d{2})-(\d{2})` },
  { name: "Hex color", pattern: String.raw`#(?:[0-9a-fA-F]{3}){1,2}\b` },
];

export default function RegexTester() {
  const [pattern, setPattern] = useState(String.raw`(\d{4})-(\d{2})-(\d{2})`);
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("Launch on 2026-03-14, review on 2026-04-02.\nContact: hello@example.com — https://example.com");
  const [replace, setReplace] = useState("$3/$2/$1");

  const res = useMemo(() => {
    if (!pattern) return { ok: true as const, matches: [] as RegExpMatchArray[], re: null };
    try {
      const re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g");
      const matches = [...text.matchAll(re)].slice(0, 500);
      return { ok: true as const, matches, re: new RegExp(pattern, flags) };
    } catch (e) {
      return { ok: false as const, error: (e as Error).message };
    }
  }, [pattern, flags, text]);

  // Build highlighted segments.
  const segments: { t: string; m?: number }[] = [];
  if (res.ok && res.matches.length) {
    let last = 0;
    res.matches.forEach((m, i) => {
      const start = m.index ?? 0;
      if (start > last) segments.push({ t: text.slice(last, start) });
      segments.push({ t: m[0] || "", m: i });
      last = start + m[0].length;
    });
    segments.push({ t: text.slice(last) });
  } else segments.push({ t: text });

  const replaced = res.ok && res.re ? text.replace(res.re, replace) : "";

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/50 px-3 font-mono focus-within:border-accent focus-within:ring-4 focus-within:ring-[var(--ring)]">
          <span className="text-muted">/</span>
          <input className="h-11 flex-1 bg-transparent text-[15px] outline-none" value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} placeholder="pattern" />
          <span className="text-muted">/{flags}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {FLAGS.map(({ f, label }) => (
            <button
              key={f}
              onClick={() => setFlags((cur) => (cur.includes(f) ? cur.replace(f, "") : cur + f))}
              className={cn("rounded-full border px-2.5 py-1 font-mono text-xs transition", flags.includes(f) ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}
            >
              {f} <span className="font-sans">{label}</span>
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-border" />
          {PRESETS.map((p) => (
            <button key={p.name} onClick={() => setPattern(p.pattern)} className="rounded-full px-2.5 py-1 text-xs text-muted hover:bg-surface-2 hover:text-fg">{p.name}</button>
          ))}
        </div>
        {!res.ok && <p className="mt-3 text-sm text-danger">{res.error}</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Test string">
          <textarea className="textarea h-56 resize-none" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={res.ok ? `${res.matches.length} match${res.matches.length === 1 ? "" : "es"}` : "Matches"}>
          <pre className="h-56 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed">
            {segments.map((s, i) =>
              s.m !== undefined ? (
                <mark key={i} className={cn("rounded px-0.5 text-fg", s.m % 2 ? "bg-fuchsia-400/30" : "bg-accent/30")}>{s.t}</mark>
              ) : (
                <span key={i}>{s.t}</span>
              ),
            )}
          </pre>
        </Panel>
      </div>

      {res.ok && res.matches.length > 0 && (
        <Panel title="Match details">
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="text-muted">
                <tr><th className="py-1.5 pr-4 font-medium">#</th><th className="pr-4 font-medium">Index</th><th className="pr-4 font-medium">Match</th><th className="font-medium">Groups</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {res.matches.map((m, i) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-4 text-muted">{i + 1}</td>
                    <td className="pr-4 text-muted">{m.index}</td>
                    <td className="pr-4">{m[0]}</td>
                    <td className="text-muted">{m.slice(1).map((g, j) => <span key={j} className="mr-2"><span className="text-accent">${j + 1}</span> {g ?? "∅"}</span>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="Replace" actions={<CopyButton value={replaced} iconOnly />}>
        <input className="input mb-3 font-mono" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replacement — use $1, $2 for groups" />
        <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{replaced}</pre>
      </Panel>
    </div>
  );
}
