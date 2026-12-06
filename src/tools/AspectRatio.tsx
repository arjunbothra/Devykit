"use client";

import { useState } from "react";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const PRESETS = [
  ["16:9", "Video, YouTube"], ["9:16", "Stories, Reels"], ["4:3", "Classic display"], ["3:2", "Photos"],
  ["1:1", "Square post"], ["4:5", "Portrait post"], ["21:9", "Ultrawide"], ["1.91:1", "Link preview"],
];

export default function AspectRatio() {
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [rw, setRw] = useState(16);
  const [rh, setRh] = useState(9);
  const [newW, setNewW] = useState(1280);
  const [newH, setNewH] = useState(720);

  const g = w && h ? gcd(Math.round(w), Math.round(h)) : 1;
  const simple = w && h ? `${Math.round(w) / g}:${Math.round(h) / g}` : "—";
  const decimal = w && h ? (w / h).toFixed(4).replace(/0+$/, "").replace(/\.$/, "") : "—";

  const setRatio = (r: string) => {
    const [a, b] = r.split(":").map(Number);
    setRw(a);
    setRh(b);
    setNewH(Math.round((newW * b) / a));
  };

  const preview = rw && rh ? (rw >= rh ? { width: "100%", aspectRatio: `${rw} / ${rh}` } : { height: "100%", aspectRatio: `${rw} / ${rh}` }) : {};

  return (
    <div className="space-y-4">
      <Panel title="Find the ratio">
        <div className="flex flex-wrap items-end gap-3">
          <label><span className="label">Width</span><input type="number" className="input h-10 w-32 font-mono" value={w} onChange={(e) => setW(+e.target.value)} /></label>
          <span className="pb-2 text-muted">×</span>
          <label><span className="label">Height</span><input type="number" className="input h-10 w-32 font-mono" value={h} onChange={(e) => setH(+e.target.value)} /></label>
          <div className="ml-auto flex gap-6">
            <div><p className="label">Ratio</p><p className="font-mono text-2xl font-semibold">{simple}</p></div>
            <div><p className="label">Decimal</p><p className="font-mono text-2xl font-semibold">{decimal}</p></div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <Panel title="Scale to a ratio">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {PRESETS.map(([r, use]) => (
              <button key={r} onClick={() => setRatio(r)} className={cn("rounded-full border px-3 py-1 text-sm transition", `${rw}:${rh}` === r ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")} title={use}>
                {r}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label><span className="label">Ratio W</span><input type="number" className="input h-10 w-24 font-mono" value={rw} onChange={(e) => { setRw(+e.target.value); if (+e.target.value) setNewH(Math.round((newW * rh) / +e.target.value)); }} /></label>
            <span className="pb-2 text-muted">:</span>
            <label><span className="label">Ratio H</span><input type="number" className="input h-10 w-24 font-mono" value={rh} onChange={(e) => { setRh(+e.target.value); setNewH(Math.round((newW * +e.target.value) / rw)); }} /></label>
            <span className="mx-2 pb-2 text-muted">→</span>
            <label><span className="label">Width</span><input type="number" className="input h-10 w-28 font-mono" value={newW} onChange={(e) => { setNewW(+e.target.value); setNewH(Math.round((+e.target.value * rh) / rw)); }} /></label>
            <span className="pb-2 text-muted">×</span>
            <label><span className="label">Height</span><input type="number" className="input h-10 w-28 font-mono" value={newH} onChange={(e) => { setNewH(+e.target.value); setNewW(Math.round((+e.target.value * rw) / rh)); }} /></label>
          </div>
        </Panel>
        <div className="card grid aspect-square place-items-center p-6">
          <div className="grid max-h-full max-w-full place-items-center rounded-lg border-2 border-dashed border-accent bg-accent-soft font-mono text-sm text-accent" style={preview}>
            {rw}:{rh}
          </div>
        </div>
      </div>
    </div>
  );
}
