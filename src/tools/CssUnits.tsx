"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

type Unit = "px" | "rem" | "em" | "pt" | "vw" | "vh" | "%";
const UNITS: Unit[] = ["px", "rem", "em", "pt", "vw", "vh", "%"];

export default function CssUnits() {
  const [value, setValue] = useState("24");
  const [from, setFrom] = useState<Unit>("px");
  const [root, setRoot] = useState(16);
  const [parent, setParent] = useState(16);
  const [vw, setVw] = useState(1440);
  const [vh, setVh] = useState(900);

  // Convert everything through pixels.
  const toPx: Record<Unit, number> = { px: 1, rem: root, em: parent, pt: 96 / 72, vw: vw / 100, vh: vh / 100, "%": parent / 100 };
  const px = (parseFloat(value) || 0) * toPx[from];
  const fmt = (n: number) => String(+n.toFixed(4));

  const table = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3 p-5">
        <label className="flex-1"><span className="label">Value</span><input className="input h-12 font-mono text-xl" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></label>
        <label><span className="label">Unit</span><select className="input h-12 w-24" value={from} onChange={(e) => setFrom(e.target.value as Unit)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></label>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        {UNITS.map((u) => {
          const v = `${fmt(px / toPx[u])}${u}`;
          return (
            <div key={u} className={`card flex items-center justify-between gap-1 p-3 ${u === from ? "border-accent" : ""}`}>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase text-muted">{u}</p>
                <p className="truncate font-mono text-lg">{fmt(px / toPx[u])}</p>
              </div>
              <CopyButton value={v} iconOnly />
            </div>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel title="Context">
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Root font size (rem)</span><input type="number" className="input font-mono" value={root} onChange={(e) => setRoot(+e.target.value || 16)} /></label>
            <label><span className="label">Parent font size (em, %)</span><input type="number" className="input font-mono" value={parent} onChange={(e) => setParent(+e.target.value || 16)} /></label>
            <label><span className="label">Viewport width</span><input type="number" className="input font-mono" value={vw} onChange={(e) => setVw(+e.target.value || 1)} /></label>
            <label><span className="label">Viewport height</span><input type="number" className="input font-mono" value={vh} onChange={(e) => setVh(+e.target.value || 1)} /></label>
          </div>
        </Panel>
        <Panel title={`px → rem at ${root}px root`}>
          <div className="grid grid-cols-3 gap-x-6 gap-y-1 font-mono text-sm sm:grid-cols-4 md:grid-cols-5">
            {table.map((p) => <button key={p} className="flex justify-between rounded px-1 py-0.5 text-left hover:bg-surface-2" onClick={() => { setValue(String(p)); setFrom("px"); }}><span className="text-muted">{p}px</span><span>{fmt(p / root)}rem</span></button>)}
          </div>
        </Panel>
      </div>
    </div>
  );
}
