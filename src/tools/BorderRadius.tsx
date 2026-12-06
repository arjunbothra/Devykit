"use client";

import { useState } from "react";
import { Link2, Link2Off, Shuffle } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

const CORNERS = ["Top left", "Top right", "Bottom right", "Bottom left"] as const;

export default function BorderRadius() {
  const [mode, setMode] = useState<"simple" | "blob">("simple");
  const [r, setR] = useState([24, 24, 24, 24]);
  const [linked, setLinked] = useState(true);
  const [unit, setUnit] = useState<"px" | "%">("px");
  // Blob mode: 8 percentages, horizontal / vertical radii per corner.
  const [blob, setBlob] = useState([30, 70, 70, 30, 30, 30, 70, 70]);

  const css = mode === "simple"
    ? (r.every((v) => v === r[0]) ? `${r[0]}${unit}` : r.map((v) => `${v}${unit}`).join(" "))
    : `${blob.slice(0, 4).join("% ")}% / ${blob.slice(4).join("% ")}%`;
  const decl = `border-radius: ${css};`;
  const setCorner = (i: number, v: number) => setR(linked ? [v, v, v, v] : r.map((x, j) => (j === i ? v : x)));
  const max = unit === "px" ? 200 : 50;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="card grid h-96 place-items-center">
          <div className="size-56 bg-gradient-to-br from-accent to-fuchsia-500 shadow-xl transition-[border-radius] duration-300" style={{ borderRadius: css }} />
        </div>
        <Panel title="CSS" actions={<CopyButton value={decl} />}><code className="font-mono text-sm">{decl}</code></Panel>
      </div>
      <div className="space-y-4">
        <Segmented value={mode} onChange={setMode} options={[{ value: "simple", label: "Corners" }, { value: "blob", label: "Organic blob" }]} />
        {mode === "simple" ? (
          <Panel title="Corners" actions={<><Segmented value={unit} onChange={(u) => { setUnit(u); setR(r.map((v) => Math.min(v, u === "%" ? 50 : 200))); }} options={[{ value: "px", label: "px" }, { value: "%", label: "%" }]} /><button className="btn-ghost size-8 px-0" onClick={() => setLinked(!linked)} aria-label="Link corners">{linked ? <Link2 className="size-4 text-accent" /> : <Link2Off className="size-4" />}</button></>}>
            <div className="space-y-3">
              {CORNERS.map((c, i) => (
                <div key={c}>
                  <div className="flex justify-between"><span className="label">{c}</span><span className="font-mono text-xs">{r[i]}{unit}</span></div>
                  <input type="range" min={0} max={max} value={r[i]} onChange={(e) => setCorner(i, +e.target.value)} className="w-full" />
                </div>
              ))}
            </div>
          </Panel>
        ) : (
          <Panel title="Shape" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setBlob(blob.map(() => 20 + Math.round(Math.random() * 60)))}><Shuffle className="size-3.5" /> Random</button>}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {blob.map((v, i) => (
                <div key={i}>
                  <div className="flex justify-between"><span className="label">{CORNERS[i % 4]} {i < 4 ? "↔" : "↕"}</span><span className="font-mono text-xs">{v}%</span></div>
                  <input type="range" min={0} max={100} value={v} onChange={(e) => setBlob(blob.map((x, j) => (j === i ? +e.target.value : x)))} className="w-full" />
                </div>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
