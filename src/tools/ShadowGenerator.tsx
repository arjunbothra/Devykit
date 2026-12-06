"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Toggle } from "./shared";
import { cn } from "@/lib/utils";

type Layer = { id: number; x: number; y: number; blur: number; spread: number; color: string; alpha: number; inset: boolean };

const hexToRgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const PRESETS: { name: string; layers: Omit<Layer, "id">[] }[] = [
  { name: "Soft", layers: [{ x: 0, y: 1, blur: 2, spread: 0, color: "#000000", alpha: 0.06, inset: false }, { x: 0, y: 8, blur: 24, spread: -4, color: "#000000", alpha: 0.12, inset: false }] },
  { name: "Floating", layers: [{ x: 0, y: 24, blur: 48, spread: -12, color: "#1e1b4b", alpha: 0.35, inset: false }] },
  { name: "Crisp", layers: [{ x: 0, y: 0, blur: 0, spread: 1, color: "#000000", alpha: 0.08, inset: false }, { x: 0, y: 2, blur: 4, spread: 0, color: "#000000", alpha: 0.08, inset: false }] },
  { name: "Glow", layers: [{ x: 0, y: 0, blur: 32, spread: 0, color: "#7c6cff", alpha: 0.6, inset: false }] },
  { name: "Inset", layers: [{ x: 0, y: 2, blur: 6, spread: 0, color: "#000000", alpha: 0.15, inset: true }] },
];

let nextId = 10;
const withIds = (l: Omit<Layer, "id">[]) => l.map((x) => ({ ...x, id: nextId++ }));

export default function ShadowGenerator() {
  const [layers, setLayers] = useState<Layer[]>(() => withIds(PRESETS[0].layers));
  const [active, setActive] = useState(0);
  const [radius, setRadius] = useState(16);
  const [bg, setBg] = useState("#f4f4f5");
  const [box, setBox] = useState("#ffffff");

  const css = layers.map((l) => `${l.inset ? "inset " : ""}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${hexToRgba(l.color, l.alpha)}`).join(",\n    ");
  const decl = `box-shadow: ${css};`;
  const cur = layers[Math.min(active, layers.length - 1)];
  const update = (patch: Partial<Layer>) => setLayers((ls) => ls.map((l) => (l.id === cur.id ? { ...l, ...patch } : l)));

  const slider = (label: string, key: "x" | "y" | "blur" | "spread", min: number, max: number) => (
    <div>
      <div className="flex justify-between"><span className="label">{label}</span><span className="font-mono text-xs">{cur[key]}px</span></div>
      <input type="range" min={min} max={max} value={cur[key]} onChange={(e) => update({ [key]: +e.target.value })} className="w-full" />
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="card grid h-80 place-items-center" style={{ background: bg }}>
          <div className="size-40" style={{ background: box, borderRadius: radius, boxShadow: layers.map((l) => `${l.inset ? "inset " : ""}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${hexToRgba(l.color, l.alpha)}`).join(", ") }} />
        </div>
        <Panel title="CSS" actions={<CopyButton value={decl} />}>
          <pre className="whitespace-pre-wrap break-all font-mono text-[13px]">{decl}</pre>
        </Panel>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <button key={p.name} className="btn-secondary h-8 text-xs" onClick={() => { setLayers(withIds(p.layers)); setActive(0); }}>{p.name}</button>)}
          <label className="ml-auto flex items-center gap-2 text-xs text-muted">Canvas <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-7 cursor-pointer rounded border border-border" /></label>
          <label className="flex items-center gap-2 text-xs text-muted">Box <input type="color" value={box} onChange={(e) => setBox(e.target.value)} className="size-7 cursor-pointer rounded border border-border" /></label>
        </div>
      </div>
      <div className="space-y-4">
        <Panel title="Layers" actions={<button className="btn-ghost size-8 px-0" aria-label="Add layer" onClick={() => { setLayers((l) => [...l, ...withIds([{ x: 0, y: 4, blur: 12, spread: 0, color: "#000000", alpha: 0.1, inset: false }])]); setActive(layers.length); }}><Plus className="size-4" /></button>}>
          <div className="flex flex-wrap gap-1.5">
            {layers.map((l, i) => (
              <span key={l.id} className={cn("inline-flex items-center rounded-lg border text-xs", i === active ? "border-accent bg-accent-soft text-accent" : "border-border text-muted")}>
                <button className="px-2.5 py-1" onClick={() => setActive(i)}>Layer {i + 1}</button>
                {layers.length > 1 && <button className="pr-1.5" aria-label="Remove layer" onClick={() => { setLayers((ls) => ls.filter((x) => x.id !== l.id)); setActive(0); }}><X className="size-3" /></button>}
              </span>
            ))}
          </div>
        </Panel>
        <Panel title={`Layer ${active + 1}`}>
          <div className="space-y-3">
            {slider("Offset X", "x", -50, 50)}
            {slider("Offset Y", "y", -50, 50)}
            {slider("Blur", "blur", 0, 100)}
            {slider("Spread", "spread", -50, 50)}
            <div className="flex items-center gap-3">
              <input type="color" value={cur.color} onChange={(e) => update({ color: e.target.value })} className="size-9 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
              <div className="flex-1">
                <div className="flex justify-between"><span className="label">Opacity</span><span className="font-mono text-xs">{Math.round(cur.alpha * 100)}%</span></div>
                <input type="range" min={0} max={1} step={0.01} value={cur.alpha} onChange={(e) => update({ alpha: +e.target.value })} className="w-full" />
              </div>
            </div>
            <Toggle checked={cur.inset} onChange={(v) => update({ inset: v })} label="Inset" />
            <div>
              <div className="flex justify-between"><span className="label">Corner radius (preview)</span><span className="font-mono text-xs">{radius}px</span></div>
              <input type="range" min={0} max={80} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full" />
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
