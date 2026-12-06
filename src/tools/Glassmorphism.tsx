"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { parseHex } from "@/lib/color";
import { Panel } from "./shared";

export default function Glassmorphism() {
  const [blur, setBlur] = useState(16);
  const [opacity, setOpacity] = useState(18);
  const [tint, setTint] = useState("#ffffff");
  const [border, setBorder] = useState(30);
  const [radius, setRadius] = useState(24);
  const [sat, setSat] = useState(160);

  const [r, g, b] = parseHex(tint) ?? [255, 255, 255];
  const style = {
    background: `rgba(${r}, ${g}, ${b}, ${opacity / 100})`,
    backdropFilter: `blur(${blur}px) saturate(${sat}%)`,
    WebkitBackdropFilter: `blur(${blur}px) saturate(${sat}%)`,
    border: `1px solid rgba(${r}, ${g}, ${b}, ${border / 100})`,
    borderRadius: radius,
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.18)",
  };
  const css = `background: ${style.background};
backdrop-filter: ${style.backdropFilter};
-webkit-backdrop-filter: ${style.backdropFilter};
border: ${style.border};
border-radius: ${radius}px;
box-shadow: ${style.boxShadow};`;

  const sliders: [string, number, (v: number) => void, number, number, string][] = [
    ["Blur", blur, setBlur, 0, 40, "px"],
    ["Tint opacity", opacity, setOpacity, 0, 80, "%"],
    ["Saturation", sat, setSat, 100, 250, "%"],
    ["Border opacity", border, setBorder, 0, 100, "%"],
    ["Radius", radius, setRadius, 0, 48, "px"],
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="relative grid h-96 place-items-center overflow-hidden rounded-2xl border border-border" style={{ background: "linear-gradient(135deg,#1e1b4b,#4c1d95 45%,#0f172a)" }}>
          <div className="absolute left-[12%] top-[14%] size-40 rounded-full bg-fuchsia-500 blur-sm" />
          <div className="absolute bottom-[10%] right-[14%] size-48 rounded-full bg-sky-400" />
          <div className="absolute right-[38%] top-[8%] size-24 rounded-full bg-amber-300" />
          <div className="relative w-72 p-6 text-white" style={style}>
            <p className="text-xs uppercase tracking-widest opacity-70">Glass card</p>
            <p className="mt-2 text-2xl font-semibold">Frosted & clean</p>
            <p className="mt-2 text-sm opacity-80">Content behind this card is blurred by backdrop-filter.</p>
          </div>
        </div>
        <Panel title="CSS" actions={<CopyButton value={css} />}><pre className="whitespace-pre-wrap font-mono text-[13px]">{css}</pre></Panel>
      </div>
      <Panel title="Settings">
        <div className="space-y-3">
          {sliders.map(([label, v, set, min, max, u]) => (
            <div key={label}>
              <div className="flex justify-between"><span className="label">{label}</span><span className="font-mono text-xs">{v}{u}</span></div>
              <input type="range" min={min} max={max} value={v} onChange={(e) => set(+e.target.value)} className="w-full" />
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm"><input type="color" value={tint} onChange={(e) => setTint(e.target.value)} className="size-9 rounded-lg border border-border" /> Tint color</label>
        </div>
      </Panel>
    </div>
  );
}
