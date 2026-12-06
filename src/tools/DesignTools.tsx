"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { useObjectUrl } from "@/components/preview/FilePreview";
import { hslToRgb, parseHex, readableOn, rgbToHsl, toHex, type RGB } from "@/lib/color";
import { Panel, Segmented, usePendingFile } from "./shared";
import { cn } from "@/lib/utils";

// ---------------- Type scale ----------------
const RATIOS = [
  { v: 1.067, n: "Minor second" }, { v: 1.125, n: "Major second" }, { v: 1.2, n: "Minor third" }, { v: 1.25, n: "Major third" },
  { v: 1.333, n: "Perfect fourth" }, { v: 1.414, n: "Augmented fourth" }, { v: 1.5, n: "Perfect fifth" }, { v: 1.618, n: "Golden ratio" },
];
const NAMES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"];

export function TypeScale() {
  const [base, setBase] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [unit, setUnit] = useState<"rem" | "px">("rem");
  const [text, setText] = useState("The quick brown fox");
  const steps = NAMES.map((name, i) => ({ name, px: base * ratio ** (i - 2) }));
  const fmt = (px: number) => (unit === "rem" ? `${+(px / 16).toFixed(3)}rem` : `${+px.toFixed(2)}px`);
  const css = `:root {\n${steps.map((s) => `  --text-${s.name}: ${fmt(s.px)};`).join("\n")}\n}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel title="Scale">
        <div className="space-y-4">
          <label className="block"><span className="label">Base size (px)</span><input type="number" className="input font-mono" value={base} onChange={(e) => setBase(Math.max(8, Math.min(32, +e.target.value || 16)))} /></label>
          <div>
            <span className="label">Ratio</span>
            <div className="grid grid-cols-2 gap-1.5">
              {RATIOS.map((r) => <button key={r.v} onClick={() => setRatio(r.v)} className={cn("rounded-lg border px-2 py-1.5 text-left text-xs", ratio === r.v ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}><span className="font-mono">{r.v}</span> {r.n}</button>)}
            </div>
          </div>
          <Segmented value={unit} onChange={setUnit} options={[{ value: "rem", label: "rem" }, { value: "px", label: "px" }]} />
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Preview text" />
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Preview">
          <div className="space-y-3 overflow-hidden">
            {[...steps].reverse().map((s) => (
              <div key={s.name} className="flex items-baseline gap-4">
                <span className="w-24 shrink-0 font-mono text-xs text-muted">{s.name} · {fmt(s.px)}</span>
                <span className="truncate font-semibold leading-tight tracking-tight" style={{ fontSize: s.px }}>{text}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="CSS" actions={<CopyButton value={css} iconOnly />}><pre className="overflow-auto font-mono text-[13px]">{css}</pre></Panel>
      </div>
    </div>
  );
}

// ---------------- Colour blindness ----------------
const SIMS = [
  { id: "normal", name: "Normal vision", m: null, pct: "" },
  { id: "protanopia", name: "Protanopia", m: "0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0", pct: "no red cones · ~1% of men" },
  { id: "deuteranopia", name: "Deuteranopia", m: "0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0", pct: "no green cones · ~1% of men" },
  { id: "tritanopia", name: "Tritanopia", m: "0.95 0.05 0 0 0 0 0.433 0.567 0 0 0 0.475 0.525 0 0 0 0 0 1 0", pct: "no blue cones · rare" },
  { id: "achromatopsia", name: "Achromatopsia", m: "0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0", pct: "no colour · very rare" },
];

export function ColorBlind() {
  const [file, setFile] = useState<File | null>(null);
  usePendingFile(setFile);
  const url = useObjectUrl(file);
  const swatches = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"];

  return (
    <div className="space-y-4">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        {SIMS.filter((s) => s.m).map((s) => <filter key={s.id} id={`cb-${s.id}`}><feColorMatrix type="matrix" values={s.m!} /></filter>)}
      </svg>
      {!file ? <FileDrop accept="image/*" compact onFiles={(f) => setFile(f[0])} title="Drop an image, chart or UI screenshot" hint="Or check the sample colours below" /> : <button className="btn-ghost text-xs" onClick={() => setFile(null)}>Use sample colours instead</button>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SIMS.map((s) => (
          <div key={s.id} className="card overflow-hidden">
            <div style={{ filter: s.m ? `url(#cb-${s.id})` : undefined }}>
              {file && url ? <img src={url} alt="" className="max-h-64 w-full object-contain" /> : (
                <div className="grid grid-cols-4">{swatches.map((c) => <div key={c} className="h-16" style={{ background: c }} />)}</div>
              )}
            </div>
            <div className="p-3"><p className="text-sm font-medium">{s.name}</p><p className="text-xs text-muted">{s.pct || "how most people see it"}</p></div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Simulations are approximations. Don’t rely on colour alone to carry meaning: add labels, patterns or icons too.</p>
    </div>
  );
}

// ---------------- Colour mixer ----------------
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toOklab([r, g, b]: RGB) {
  const [R, G, B] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, a, b]: number[]): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)].map((v) => Math.max(0, Math.min(255, v))) as RGB;
}
function mix(a: RGB, b: RGB, t: number, space: string): RGB {
  if (space === "rgb") return a.map((v, i) => v + (b[i] - v) * t) as RGB;
  if (space === "hsl") {
    const [h1, s1, l1] = rgbToHsl(a), [h2, s2, l2] = rgbToHsl(b);
    let dh = h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
    return hslToRgb(h1 + dh * t, s1 + (s2 - s1) * t, l1 + (l2 - l1) * t);
  }
  const A = toOklab(a), B = toOklab(b);
  return fromOklab(A.map((v, i) => v + (B[i] - v) * t));
}

export function ColorMixer() {
  const [a, setA] = useState("#6d5efc");
  const [b, setB] = useState("#f97316");
  const [t, setT] = useState(50);
  const [steps, setSteps] = useState(7);
  const [space, setSpace] = useState<"oklab" | "rgb" | "hsl">("oklab");
  const A = parseHex(a) ?? [0, 0, 0], B = parseHex(b) ?? [255, 255, 255];
  const mixed = toHex(mix(A, B, t / 100, space));
  const ramp = Array.from({ length: steps }, (_, i) => toHex(mix(A, B, i / (steps - 1), space)));

  const field = (label: string, v: string, set: (x: string) => void) => (
    <label className="block"><span className="label">{label}</span><div className="flex items-center gap-2"><input type="color" value={parseHex(v) ? toHex(parseHex(v)!) : "#000000"} onChange={(e) => set(e.target.value)} className="size-10 rounded-lg border border-border" /><input className="input font-mono" value={v} onChange={(e) => set(e.target.value)} /></div></label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel title="Colours">
        <div className="space-y-4">
          {field("Colour A", a, setA)}
          {field("Colour B", b, setB)}
          <div><div className="flex justify-between"><span className="label">Mix</span><span className="font-mono text-xs">{100 - t}% A · {t}% B</span></div><input type="range" min={0} max={100} value={t} onChange={(e) => setT(+e.target.value)} className="w-full" /></div>
          <div><span className="label">Blend in</span><Segmented value={space} onChange={setSpace} options={[{ value: "oklab", label: "OKLab" }, { value: "rgb", label: "RGB" }, { value: "hsl", label: "HSL" }]} /></div>
          <p className="text-xs text-muted">OKLab gives the most even, natural-looking blends; RGB can look muddy in the middle.</p>
        </div>
      </Panel>
      <div className="space-y-4">
        <div className="card grid h-40 grid-cols-[1fr_2fr_1fr] overflow-hidden">
          <div style={{ background: toHex(A) }} />
          <div className="grid place-items-center font-mono text-lg font-semibold" style={{ background: mixed, color: readableOn(parseHex(mixed)!) }}>{mixed}</div>
          <div style={{ background: toHex(B) }} />
        </div>
        <Panel title="Steps" actions={<><input type="number" min={3} max={15} className="input h-8 w-16 font-mono" value={steps} onChange={(e) => setSteps(Math.max(3, Math.min(15, +e.target.value || 7)))} /><CopyButton value={ramp.join(", ")} iconOnly /></>}>
          <div className="flex overflow-hidden rounded-xl">
            {ramp.map((c) => <button key={c} onClick={() => navigator.clipboard?.writeText(c)} className="group flex h-20 flex-1 items-end justify-center pb-1.5" style={{ background: c }} title={`Copy ${c}`}><span className="font-mono text-[10px] opacity-0 group-hover:opacity-100" style={{ color: readableOn(parseHex(c)!) }}>{c}</span></button>)}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Cubic bezier ----------------
const EASINGS: Record<string, [number, number, number, number]> = {
  ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1],
  "out-back": [0.34, 1.56, 0.64, 1], "in-back": [0.36, 0, 0.66, -0.56], "out-expo": [0.16, 1, 0.3, 1], "in-out-circ": [0.85, 0, 0.15, 1],
};

export function CubicBezier() {
  const [p, setP] = useState<[number, number, number, number]>([0.34, 1.56, 0.64, 1]);
  const [dur, setDur] = useState(800);
  const [run, setRun] = useState(0);
  const [drag, setDrag] = useState<0 | 1 | null>(null);
  const S = 240, PAD = 40; // plot size and room for overshoot
  const X = (x: number) => PAD + x * S, Y = (y: number) => PAD + (1 - y) * S;
  const css = `cubic-bezier(${p.map((v) => +v.toFixed(2)).join(", ")})`;

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag === null) return;
    const r = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * (S + PAD * 2), sy = ((e.clientY - r.top) / r.height) * (S + PAD * 2);
    const x = Math.max(0, Math.min(1, (sx - PAD) / S)), y = Math.max(-0.6, Math.min(1.6, 1 - (sy - PAD) / S));
    setP((q) => { const n = [...q] as typeof q; n[drag * 2] = +x.toFixed(2); n[drag * 2 + 1] = +y.toFixed(2); return n; });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
      <Panel title="Drag the handles">
        <svg viewBox={`0 0 ${S + PAD * 2} ${S + PAD * 2}`} className="mx-auto w-80 touch-none select-none" onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
          <rect x={PAD} y={PAD} width={S} height={S} className="fill-surface-2/60 stroke-border" />
          <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} className="stroke-border" strokeDasharray="4 4" />
          <line x1={X(0)} y1={Y(0)} x2={X(p[0])} y2={Y(p[1])} className="stroke-muted" />
          <line x1={X(1)} y1={Y(1)} x2={X(p[2])} y2={Y(p[3])} className="stroke-muted" />
          <path d={`M${X(0)},${Y(0)} C${X(p[0])},${Y(p[1])} ${X(p[2])},${Y(p[3])} ${X(1)},${Y(1)}`} fill="none" className="stroke-accent" strokeWidth="3" />
          {[0, 1].map((i) => (
            <circle key={i} cx={X(p[i * 2])} cy={Y(p[i * 2 + 1])} r="9" className={cn("cursor-grab fill-accent stroke-white", drag === i && "cursor-grabbing")} strokeWidth="2"
              onPointerDown={(e) => { (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId); setDrag(i as 0 | 1); }} />
          ))}
        </svg>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {p.map((v, i) => <input key={i} type="number" step={0.01} className="input h-8 px-2 font-mono text-xs" value={v} onChange={(e) => { const n = [...p] as typeof p; n[i] = i % 2 ? +e.target.value : Math.max(0, Math.min(1, +e.target.value)); setP(n); }} aria-label={["x1", "y1", "x2", "y2"][i]} />)}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="CSS" actions={<CopyButton value={`transition-timing-function: ${css};`} iconOnly />}>
          <code className="block rounded-lg bg-surface-2/60 px-3 py-2 font-mono text-sm">{css}</code>
        </Panel>
        <Panel title="Preview" actions={<><input type="range" min={200} max={3000} step={100} value={dur} onChange={(e) => setDur(+e.target.value)} className="w-28" aria-label="Duration" /><span className="w-14 font-mono text-xs">{dur}ms</span><button className="btn-secondary h-8 text-xs" onClick={() => setRun((r) => r + 1)}>Play</button></>}>
          <div className="space-y-3">
            {[{ label: "This curve", t: css }, { label: "linear", t: "linear" }].map((row) => (
              <div key={row.label}>
                <p className="mb-1 text-xs text-muted">{row.label}</p>
                <div className="relative h-10 rounded-lg bg-surface-2/60">
                  <div key={run} className="absolute top-1 size-8 rounded-md bg-accent" style={{ left: 4, animation: run ? `cb-move ${dur}ms ${row.t} forwards` : undefined }} />
                </div>
              </div>
            ))}
          </div>
          <style>{`@keyframes cb-move { to { left: calc(100% - 36px); } }`}</style>
        </Panel>
        <Panel title="Presets">
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(EASINGS).map(([k, v]) => <button key={k} className={cn("chip hover:text-fg", p.join() === v.join() && "border-accent text-accent")} onClick={() => { setP(v); setRun((r) => r + 1); }}>{k}</button>)}
          </div>
        </Panel>
      </div>
    </div>
  );
}
