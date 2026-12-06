"use client";

import { useState } from "react";
import { Plus, Shuffle, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

type Stop = { id: number; color: string; pos: number };
type Kind = "linear" | "radial" | "conic";

const PRESETS: Stop[][] = [
  [{ id: 1, color: "#7c6cff", pos: 0 }, { id: 2, color: "#c04dff", pos: 100 }],
  [{ id: 1, color: "#ff9a8b", pos: 0 }, { id: 2, color: "#ff6a88", pos: 55 }, { id: 3, color: "#ff99ac", pos: 100 }],
  [{ id: 1, color: "#00c6fb", pos: 0 }, { id: 2, color: "#005bea", pos: 100 }],
  [{ id: 1, color: "#f6d365", pos: 0 }, { id: 2, color: "#fda085", pos: 100 }],
  [{ id: 1, color: "#0ba360", pos: 0 }, { id: 2, color: "#3cba92", pos: 100 }],
  [{ id: 1, color: "#09090b", pos: 0 }, { id: 2, color: "#3f3f46", pos: 100 }],
];

const rand = () => "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");

export default function GradientGenerator() {
  const [kind, setKind] = useState<Kind>("linear");
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<Stop[]>(PRESETS[0]);

  const list = [...stops].sort((a, b) => a.pos - b.pos).map((s) => `${s.color} ${s.pos}%`).join(", ");
  const css =
    kind === "linear" ? `linear-gradient(${angle}deg, ${list})`
    : kind === "radial" ? `radial-gradient(circle at center, ${list})`
    : `conic-gradient(from ${angle}deg at 50% 50%, ${list})`;
  const decl = `background: ${css};`;

  const update = (id: number, patch: Partial<Stop>) => setStops((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <div className="card h-80 overflow-hidden p-2">
          <div className="size-full rounded-xl" style={{ background: css }} />
        </div>
        <Panel title="CSS" actions={<CopyButton value={decl} />}>
          <code className="block break-all font-mono text-[13px]">{decl}</code>
        </Panel>
        <div className="grid grid-cols-6 gap-2">
          {PRESETS.map((p, i) => (
            <button key={i} onClick={() => setStops(p)} className="h-12 rounded-xl border border-border transition hover:scale-105" style={{ background: `linear-gradient(135deg, ${p.map((s) => `${s.color} ${s.pos}%`).join(", ")})` }} aria-label={`Preset ${i + 1}`} />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <Panel title="Type">
          <div className="space-y-4">
            <Segmented value={kind} onChange={setKind} options={[{ value: "linear", label: "Linear" }, { value: "radial", label: "Radial" }, { value: "conic", label: "Conic" }]} />
            {kind !== "radial" && (
              <div>
                <div className="flex justify-between"><span className="label">Angle</span><span className="font-mono text-xs">{angle}°</span></div>
                <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(+e.target.value)} className="w-full" />
              </div>
            )}
          </div>
        </Panel>
        <Panel
          title="Color stops"
          actions={
            <>
              <button className="btn-ghost size-8 px-0" aria-label="Randomize" onClick={() => setStops((s) => s.map((x) => ({ ...x, color: rand() })))}><Shuffle className="size-4" /></button>
              <button className="btn-ghost size-8 px-0" aria-label="Add stop" disabled={stops.length >= 6} onClick={() => setStops((s) => [...s, { id: Date.now(), color: rand(), pos: 50 }])}><Plus className="size-4" /></button>
            </>
          }
        >
          <div className="space-y-3">
            {stops.map((s) => (
              <div key={s.id} className="flex items-center gap-2">
                <input type="color" value={s.color} onChange={(e) => update(s.id, { color: e.target.value })} className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
                <input className="input w-24 font-mono" value={s.color} onChange={(e) => update(s.id, { color: e.target.value })} />
                <input type="range" min={0} max={100} value={s.pos} onChange={(e) => update(s.id, { pos: +e.target.value })} className="min-w-0 flex-1" />
                <span className="w-9 text-right font-mono text-xs">{s.pos}%</span>
                <button className="btn-ghost size-7 px-0" disabled={stops.length <= 2} onClick={() => setStops((x) => x.filter((y) => y.id !== s.id))} aria-label="Remove stop"><X className="size-3.5" /></button>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
