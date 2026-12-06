"use client";

import { useMemo, useState } from "react";
import { Panel, Stat, usePendingFile } from "./shared";

const STOP = new Set("the a an and or but of to in on at for with is are was were be been it this that as by from i you he she we they my your our their not no so if then than".split(" "));

const fmtTime = (min: number) => (min < 1 ? `${Math.max(1, Math.round(min * 60))}s` : `${Math.floor(min)}m ${Math.round((min % 1) * 60)}s`);

export default function WordCounter() {
  const [text, setText] = useState("");
  usePendingFile(async (f) => setText(await f.text()));

  const s = useMemo(() => {
    const words = text.match(/[\p{L}\p{N}'’-]+/gu) ?? [];
    const sentences = text.split(/[.!?…]+(?:\s|$)/).filter((x) => x.trim()).length;
    const paragraphs = text.split(/\n\s*\n/).filter((x) => x.trim()).length;
    const freq = new Map<string, number>();
    for (const w of words) {
      const k = w.toLowerCase();
      if (k.length > 2 && !STOP.has(k)) freq.set(k, (freq.get(k) ?? 0) + 1);
    }
    return {
      words: words.length,
      chars: text.length,
      noSpaces: text.replace(/\s/g, "").length,
      sentences,
      paragraphs,
      lines: text ? text.split("\n").length : 0,
      read: words.length / 238,
      speak: words.length / 150,
      avg: words.length ? words.reduce((a, w) => a + w.length, 0) / words.length : 0,
      top: [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  }, [text]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Your text" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setText("")}>Clear</button>}>
        <textarea
          autoFocus
          className="textarea h-[30rem] resize-none font-sans text-[15px]"
          placeholder="Start typing or paste your text…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Panel>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Words" value={s.words.toLocaleString()} />
          <Stat label="Characters" value={s.chars.toLocaleString()} />
          <Stat label="No spaces" value={s.noSpaces.toLocaleString()} />
          <Stat label="Sentences" value={s.sentences} />
          <Stat label="Paragraphs" value={s.paragraphs} />
          <Stat label="Lines" value={s.lines} />
        </div>
        <Panel title="Time">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Reading</dt><dd className="font-mono">{s.words ? fmtTime(s.read) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Speaking</dt><dd className="font-mono">{s.words ? fmtTime(s.speak) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Avg. word length</dt><dd className="font-mono">{s.avg.toFixed(1)}</dd></div>
          </dl>
        </Panel>
        <Panel title="Top keywords">
          {s.top.length ? (
            <ul className="space-y-1.5">
              {s.top.map(([w, n]) => (
                <li key={w} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate">{w}</span>
                  <span className="h-1.5 rounded-full bg-accent/60" style={{ width: `${(n / s.top[0][1]) * 80}px` }} />
                  <span className="w-6 text-right font-mono text-xs text-muted">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Keywords appear as you write.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
