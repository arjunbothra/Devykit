"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle } from "./shared";

const STOP = new Set("a an and the of in on at to for with by or is are was".split(" "));

function slugify(s: string, sep: string, lower: boolean, dropStop: boolean, max: number) {
  let words = s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (dropStop && words.length > 2) words = words.filter((w) => !STOP.has(w.toLowerCase()));
  let out = words.join(sep);
  if (lower) out = out.toLowerCase();
  if (max > 0 && out.length > max) out = out.slice(0, max).replace(new RegExp(`\\${sep}[^\\${sep}]*$`), "");
  return out;
}

export default function SlugGenerator() {
  const [input, setInput] = useState("10 Tips & Tricks for Writing Clean Code in 2026!\nCafé Déjà Vu: A Story\nWhy TypeScript’s ‘satisfies’ Matters");
  const [sep, setSep] = useState("-");
  const [lower, setLower] = useState(true);
  const [dropStop, setDropStop] = useState(false);
  const [max, setMax] = useState(0);

  const lines = input.split("\n");
  const slugs = lines.map((l) => slugify(l, sep, lower, dropStop, max));
  const all = slugs.filter(Boolean).join("\n");

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
        <Segmented value={sep} onChange={setSep} options={[{ value: "-", label: "hyphen-ated" }, { value: "_", label: "under_score" }, { value: ".", label: "dot.ted" }]} />
        <div className="w-36"><Toggle checked={lower} onChange={setLower} label="Lowercase" /></div>
        <div className="w-56"><Toggle checked={dropStop} onChange={setDropStop} label="Drop filler words" /></div>
        <label className="flex items-center gap-2 text-sm">Max length <input type="number" min={0} className="input h-8 w-20 font-mono" value={max} onChange={(e) => setMax(Math.max(0, +e.target.value || 0))} /></label>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Titles (one per line)">
          <textarea className="textarea h-64 resize-none font-sans text-sm" value={input} onChange={(e) => setInput(e.target.value)} />
        </Panel>
        <Panel title="Slugs" actions={<CopyButton value={all} label="Copy all" />}>
          <ul className="h-64 space-y-1 overflow-auto">
            {slugs.map((s, i) =>
              s ? (
                <li key={i} className="group flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-surface-2">
                  <code className="flex-1 break-all font-mono text-sm">{s}</code>
                  <CopyButton value={s} iconOnly className="opacity-0 group-hover:opacity-100" />
                </li>
              ) : null,
            )}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
