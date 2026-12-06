"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle } from "./shared";

const WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra eros bibendum nec luctus mauris".split(" ");

/** Small seeded PRNG so "regenerate" is the only thing that changes the text. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function build(kind: "paragraphs" | "sentences" | "words", count: number, classic: boolean, html: boolean, seed: number) {
  const r = rng(seed);
  const pick = () => WORDS[Math.floor(r() * WORDS.length)];
  const sentence = () => {
    const n = 6 + Math.floor(r() * 10);
    const w = Array.from({ length: n }, pick);
    if (r() < 0.3) w[Math.floor(n / 2)] += ",";
    const s = w.join(" ");
    return s.charAt(0).toUpperCase() + s.slice(1) + ".";
  };
  const CLASSIC = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";

  if (kind === "words") {
    const w = Array.from({ length: count }, pick);
    if (classic) w.splice(0, Math.min(5, count), ...["lorem", "ipsum", "dolor", "sit", "amet"].slice(0, count));
    return w.join(" ");
  }
  if (kind === "sentences") {
    const s = Array.from({ length: count }, sentence);
    if (classic) s[0] = CLASSIC;
    return s.join(" ");
  }
  const paras = Array.from({ length: count }, () => Array.from({ length: 4 + Math.floor(r() * 4) }, sentence).join(" "));
  if (classic) paras[0] = CLASSIC + " " + paras[0];
  return html ? paras.map((p) => `<p>${p}</p>`).join("\n") : paras.join("\n\n");
}

export default function LoremIpsum() {
  const [kind, setKind] = useState<"paragraphs" | "sentences" | "words">("paragraphs");
  const [count, setCount] = useState(3);
  const [classic, setClassic] = useState(true);
  const [html, setHtml] = useState(false);
  const [seed, setSeed] = useState(42);

  const text = useMemo(() => build(kind, count, classic, html, seed), [kind, count, classic, html, seed]);
  const max = kind === "words" ? 500 : kind === "sentences" ? 100 : 30;

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <Panel title="Options">
        <div className="space-y-4">
          <Segmented value={kind} onChange={(k) => { setKind(k); setCount(k === "words" ? 50 : k === "sentences" ? 5 : 3); }} options={[{ value: "paragraphs", label: "Paragraphs" }, { value: "sentences", label: "Sentences" }, { value: "words", label: "Words" }]} />
          <div>
            <div className="flex justify-between"><span className="label">How many</span><span className="font-mono text-xs">{count}</span></div>
            <input type="range" min={1} max={max} value={count} onChange={(e) => setCount(+e.target.value)} className="w-full" />
          </div>
          <div className="divide-y divide-border">
            <Toggle checked={classic} onChange={setClassic} label="Start with “Lorem ipsum…”" />
            {kind === "paragraphs" && <Toggle checked={html} onChange={setHtml} label="Wrap in <p> tags" />}
          </div>
          <button className="btn-secondary w-full" onClick={() => setSeed((s) => s + 1)}><RefreshCw className="size-4" /> Regenerate</button>
        </div>
      </Panel>
      <Panel title={`${text.split(/\s+/).filter(Boolean).length} words`} actions={<CopyButton value={text} label="Copy" />}>
        <div className="max-h-[32rem] overflow-auto whitespace-pre-wrap text-[15px] leading-relaxed">{text}</div>
      </Panel>
    </div>
  );
}
