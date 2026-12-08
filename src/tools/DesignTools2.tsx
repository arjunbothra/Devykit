"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Plus, Shuffle, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, cn, downloadBlob, formatBytes, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

const hexRgb = (hex: string) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (hex: string, a: number) => `rgba(${hexRgb(hex).join(", ")}, ${a})`;
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
const range = (label: string, value: number, set: (n: number) => void, min: number, max: number, step = 1, unit = "px") => (
  <div>
    <div className="flex justify-between"><span className="label">{label}</span><span className="font-mono text-xs">{value}{unit}</span></div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} className="w-full" />
  </div>
);
const colorInput = (label: string, value: string, set: (v: string) => void) => (
  <label className="flex items-center gap-2 text-sm">{label} <input type="color" value={value} onChange={(e) => set(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
);

// ================= Text shadow =================
type TS = { id: number; x: number; y: number; blur: number; color: string; alpha: number };
let tsId = 1;
const TS_PRESETS: { name: string; color: string; bg: string; layers: Omit<TS, "id">[] }[] = [
  { name: "Soft", color: "#1f2937", bg: "#f8fafc", layers: [{ x: 0, y: 2, blur: 6, color: "#000000", alpha: 0.25 }] },
  { name: "Neon", color: "#ffffff", bg: "#0b0b1a", layers: [{ x: 0, y: 0, blur: 6, color: "#ffffff", alpha: 0.9 }, { x: 0, y: 0, blur: 16, color: "#ff2bd6", alpha: 1 }, { x: 0, y: 0, blur: 36, color: "#ff2bd6", alpha: 0.8 }] },
  { name: "3D", color: "#fde047", bg: "#1e293b", layers: [1, 2, 3, 4, 5].map((i) => ({ x: i, y: i, blur: 0, color: "#b45309", alpha: 1 })) },
  { name: "Outline", color: "#ffffff", bg: "#6d28d9", layers: [[-2, 0], [2, 0], [0, -2], [0, 2]].map(([x, y]) => ({ x, y, blur: 0, color: "#111827", alpha: 1 })) },
  { name: "Retro", color: "#fef3c7", bg: "#0f766e", layers: [{ x: 4, y: 4, blur: 0, color: "#f97316", alpha: 1 }, { x: 8, y: 8, blur: 0, color: "#7c2d12", alpha: 1 }] },
  { name: "Emboss", color: "#cbd5e1", bg: "#cbd5e1", layers: [{ x: -1, y: -1, blur: 1, color: "#ffffff", alpha: 0.9 }, { x: 1, y: 1, blur: 2, color: "#334155", alpha: 0.5 }] },
];

export function TextShadowGen() {
  const [layers, setLayers] = useState<TS[]>(() => TS_PRESETS[1].layers.map((l) => ({ ...l, id: tsId++ })));
  const [active, setActive] = useState(0);
  const [text, setText] = useState("Glow up");
  const [size, setSize] = useState(72);
  const [color, setColor] = useState(TS_PRESETS[1].color);
  const [bg, setBg] = useState(TS_PRESETS[1].bg);
  const cur = layers[Math.min(active, layers.length - 1)];
  const value = layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px ${rgba(l.color, l.alpha)}`).join(", ");
  const css = `color: ${color};\ntext-shadow: ${layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px ${rgba(l.color, l.alpha)}`).join(",\n             ")};`;
  const upd = (p: Partial<TS>) => setLayers((ls) => ls.map((l) => (l.id === cur.id ? { ...l, ...p } : l)));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_330px]">
      <div className="space-y-4">
        <div className="card grid min-h-72 place-items-center overflow-hidden p-6" style={{ background: bg }}>
          <p className="break-all text-center font-black leading-tight" style={{ fontSize: size, color, textShadow: value }}>{text || " "}</p>
        </div>
        <Panel title="CSS" actions={<CopyButton value={css} />}><pre className="whitespace-pre-wrap break-all font-mono text-[13px]">{css}</pre></Panel>
        <div className="flex flex-wrap gap-2">{TS_PRESETS.map((p) => <button key={p.name} className="btn-secondary h-8 text-xs" onClick={() => { setLayers(p.layers.map((l) => ({ ...l, id: tsId++ }))); setColor(p.color); setBg(p.bg); setActive(0); }}>{p.name}</button>)}</div>
      </div>
      <div className="space-y-4">
        <Panel title="Text">
          <div className="space-y-3">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
            {range("Size", size, setSize, 16, 140)}
            <div className="flex gap-4">{colorInput("Text", color, setColor)}{colorInput("Background", bg, setBg)}</div>
          </div>
        </Panel>
        <Panel title="Shadow layers" actions={<button className="btn-ghost size-8 px-0" aria-label="Add layer" onClick={() => { setLayers((l) => [...l, { id: tsId++, x: 2, y: 2, blur: 4, color: "#000000", alpha: 0.4 }]); setActive(layers.length); }}><Plus className="size-4" /></button>}>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {layers.map((l, i) => (
              <span key={l.id} className={cn("inline-flex items-center rounded-lg border text-xs", i === active ? "border-accent bg-accent-soft text-accent" : "border-border text-muted")}>
                <button className="px-2.5 py-1" onClick={() => setActive(i)}>{i + 1}</button>
                {layers.length > 1 && <button className="pr-1.5" aria-label="Remove layer" onClick={() => { setLayers((ls) => ls.filter((x) => x.id !== l.id)); setActive(0); }}><X className="size-3" /></button>}
              </span>
            ))}
          </div>
          <div className="space-y-3">
            {range("Offset X", cur.x, (v) => upd({ x: v }), -30, 30)}
            {range("Offset Y", cur.y, (v) => upd({ y: v }), -30, 30)}
            {range("Blur", cur.blur, (v) => upd({ blur: v }), 0, 60)}
            {range("Opacity", Math.round(cur.alpha * 100), (v) => upd({ alpha: v / 100 }), 0, 100, 1, "%")}
            {colorInput("Colour", cur.color, (v) => upd({ color: v }))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ================= Neumorphism =================
const shade = (hex: string, amt: number) => { const [r, g, b] = hexRgb(hex); const f = (v: number) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)); return toHex(f(r), f(g), f(b)); };

export function NeumorphismGen() {
  const [color, setColor] = useState("#e0e5ec");
  const [size, setSize] = useState(220);
  const [radius, setRadius] = useState(40);
  const [distance, setDistance] = useState(18);
  const [intensity, setIntensity] = useState(15);
  const [blur, setBlur] = useState(36);
  const [shape, setShape] = useState<"flat" | "concave" | "convex" | "pressed">("flat");
  const [light, setLight] = useState<"tl" | "tr" | "bl" | "br">("tl");

  const dark = shade(color, -intensity / 100), lite = shade(color, intensity / 100);
  const [sx, sy] = { tl: [1, 1], tr: [-1, 1], bl: [1, -1], br: [-1, -1] }[light];
  const d = distance;
  const shadow = shape === "pressed"
    ? `inset ${sx * d}px ${sy * d}px ${blur}px ${dark}, inset ${-sx * d}px ${-sy * d}px ${blur}px ${lite}`
    : `${sx * d}px ${sy * d}px ${blur}px ${dark}, ${-sx * d}px ${-sy * d}px ${blur}px ${lite}`;
  const angle = { tl: 145, tr: 225, bl: 45, br: 315 }[light];
  const background = shape === "concave" ? `linear-gradient(${angle}deg, ${shade(color, -0.07)}, ${shade(color, 0.07)})` : shape === "convex" ? `linear-gradient(${angle}deg, ${shade(color, 0.07)}, ${shade(color, -0.07)})` : color;
  const css = `border-radius: ${radius}px;\nbackground: ${background};\nbox-shadow: ${shadow};`;
  const dot = (k: typeof light, cls: string) => <button aria-label="Light source" onClick={() => setLight(k)} className={cn("absolute size-4 rounded-full border-2 transition", cls, light === k ? "border-amber-400 bg-amber-300 shadow-[0_0_12px_#fbbf24]" : "border-black/15 bg-white/60")} />;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="card relative grid h-96 place-items-center" style={{ background: color }}>
          {dot("tl", "left-3 top-3")}{dot("tr", "right-3 top-3")}{dot("bl", "bottom-3 left-3")}{dot("br", "bottom-3 right-3")}
          <div style={{ width: size, height: size, borderRadius: radius, background, boxShadow: shadow }} />
        </div>
        <Panel title="CSS" actions={<CopyButton value={css} />}><pre className="whitespace-pre-wrap break-all font-mono text-[13px]">{css}</pre></Panel>
      </div>
      <Panel title="Settings">
        <div className="space-y-3">
          <div className="flex items-center gap-3">{colorInput("Colour", color, setColor)}<input className="input h-8 flex-1 font-mono text-xs" value={color} onChange={(e) => /^#[0-9a-f]{6}$/i.test(e.target.value) && setColor(e.target.value)} /></div>
          <Segmented value={shape} onChange={setShape} options={[{ value: "flat", label: "Flat" }, { value: "concave", label: "Concave" }, { value: "convex", label: "Convex" }, { value: "pressed", label: "Pressed" }]} />
          {range("Size", size, setSize, 60, 320)}
          {range("Radius", radius, setRadius, 0, 160)}
          {range("Distance", distance, (v) => { setDistance(v); setBlur(v * 2); }, 1, 50)}
          {range("Intensity", intensity, setIntensity, 2, 40, 1, "%")}
          {range("Blur", blur, setBlur, 0, 100)}
          <p className="text-xs text-muted">Tap a corner dot to move the light source. Neumorphism works best on soft, mid-light colours.</p>
        </div>
      </Panel>
    </div>
  );
}

// ================= CSS clamp() =================
const fmt = (n: number) => String(+n.toFixed(4));

export function ClampGen() {
  const [minSize, setMinSize] = useState(18);
  const [maxSize, setMaxSize] = useState(32);
  const [minVw, setMinVw] = useState(360);
  const [maxVw, setMaxVw] = useState(1280);
  const [root, setRoot] = useState(16);
  const [unit, setUnit] = useState<"rem" | "px">("rem");
  const [preview, setPreview] = useState(800);
  const [prop, setProp] = useState("font-size");

  const bad = maxVw <= minVw;
  const slope = bad ? 0 : (maxSize - minSize) / (maxVw - minVw);
  const intercept = minSize - slope * minVw;
  const u = (px: number) => (unit === "rem" ? `${fmt(px / root)}rem` : `${fmt(px)}px`);
  const value = `clamp(${u(Math.min(minSize, maxSize))}, ${u(intercept)} + ${fmt(slope * 100)}vw, ${u(Math.max(minSize, maxSize))})`;
  const at = (vw: number) => Math.min(Math.max(minSize, maxSize), Math.max(Math.min(minSize, maxSize), intercept + slope * vw));
  const num = (label: string, v: number, set: (n: number) => void, suffix: string) => (
    <label className="block"><span className="label">{label}</span><div className="relative mt-1"><input type="number" className="input pr-10 font-mono" value={v} onChange={(e) => set(+e.target.value)} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">{suffix}</span></div></label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Panel title="Sizes">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">{num("Min size", minSize, setMinSize, "px")}{num("Max size", maxSize, setMaxSize, "px")}{num("Min viewport", minVw, setMinVw, "px")}{num("Max viewport", maxVw, setMaxVw, "px")}</div>
          <div className="grid grid-cols-2 gap-3 items-end">{num("Root font size", root, (v) => setRoot(v || 16), "px")}<Segmented value={unit} onChange={setUnit} options={[{ value: "rem", label: "rem" }, { value: "px", label: "px" }]} /></div>
          <label className="block"><span className="label">CSS property</span><input className="input mt-1 font-mono" value={prop} onChange={(e) => setProp(e.target.value)} /></label>
          {bad && <ErrorNote>The max viewport must be wider than the min viewport.</ErrorNote>}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="CSS" actions={<CopyButton value={`${prop}: ${value};`} />}><p className="break-all font-mono text-sm">{prop}: {value};</p></Panel>
        <Panel title={`Preview at ${preview}px wide`}>
          <input type="range" min={280} max={1920} value={preview} onChange={(e) => setPreview(+e.target.value)} className="w-full" aria-label="Viewport width" />
          <p className="mt-3 truncate font-semibold" style={{ fontSize: prop === "font-size" ? at(preview) : undefined }}>The quick brown fox jumps over the lazy dog</p>
          <p className="mt-1 text-xs text-muted">Computed: {fmt(at(preview))}px</p>
        </Panel>
        <Panel title="At common screen widths">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{[320, 390, 768, 1024, 1440, 1920].map((w) => <Stat key={w} label={`${w}px`} value={`${fmt(at(w))}`} />)}</div>
        </Panel>
      </div>
    </div>
  );
}

// ================= Mesh gradient =================
type MeshPoint = { id: number; x: number; y: number; color: string };
let meshId = 1;
const hsl = (h: number, s: number, l: number) => { s /= 100; l /= 100; const k = (n: number) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return toHex(f(0) * 255, f(8) * 255, f(4) * 255); };
function randomMesh(n = 5) {
  const base = Math.random() * 360;
  return {
    base: hsl(base, 70, 92),
    points: Array.from({ length: n }, (_, i): MeshPoint => ({ id: meshId++, x: Math.round(Math.random() * 100), y: Math.round(Math.random() * 100), color: hsl((base + i * (360 / n) * 0.6 + Math.random() * 30) % 360, 75 + Math.random() * 20, 55 + Math.random() * 15) })),
  };
}

export function MeshGradientGen() {
  const [mesh, setMesh] = useState(() => ({ base: "#fdf2f8", points: [{ id: meshId++, x: 10, y: 15, color: "#f472b6" }, { id: meshId++, x: 85, y: 10, color: "#818cf8" }, { id: meshId++, x: 20, y: 90, color: "#fbbf24" }, { id: meshId++, x: 80, y: 80, color: "#34d399" }, { id: meshId++, x: 50, y: 50, color: "#a78bfa" }] }));
  const [spread, setSpread] = useState(50);
  const [sel, setSel] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const bgImage = mesh.points.map((p) => `radial-gradient(at ${p.x}% ${p.y}%, ${p.color} 0px, transparent ${spread}%)`).join(",\n    ");
  const css = `background-color: ${mesh.base};\nbackground-image:\n    ${bgImage};`;
  const cur = mesh.points.find((p) => p.id === sel);

  const move = (e: React.PointerEvent) => {
    if (drag.current === null || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))), y = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    setMesh((m) => ({ ...m, points: m.points.map((p) => (p.id === drag.current ? { ...p, x, y } : p)) }));
  };
  const exportPng = async (w: number, h: number) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = mesh.base; ctx.fillRect(0, 0, w, h);
    for (const p of mesh.points) {
      // Same shape as CSS: an ellipse reaching the farthest corner, fading out at `spread`%.
      const px = (p.x / 100) * w, py = (p.y / 100) * h;
      const rx = Math.max(px, w - px) * Math.SQRT2, ry = Math.max(py, h - py) * Math.SQRT2;
      ctx.save(); ctx.translate(px, py); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, p.color); g.addColorStop(spread / 100, rgba(p.color, 0));
      ctx.fillStyle = g; ctx.fillRect(-2, -2, 4, 4); ctx.restore();
    }
    downloadBlob(await canvasToBlob(c, "image/png"), `mesh-gradient-${w}x${h}.png`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div ref={box} className="card relative h-[26rem] touch-none overflow-hidden" style={{ backgroundColor: mesh.base, backgroundImage: bgImage }} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
          {mesh.points.map((p) => (
            <button key={p.id} aria-label="Colour point" className={cn("absolute size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white shadow-lg", sel === p.id && "ring-2 ring-black/40")} style={{ left: `${p.x}%`, top: `${p.y}%`, background: p.color }}
              onPointerDown={(e) => { drag.current = p.id; setSel(p.id); box.current?.setPointerCapture(e.pointerId); }} />
          ))}
        </div>
        <Panel title="CSS" actions={<CopyButton value={css} />}><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-[12px]">{css}</pre></Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Colours" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setMesh(randomMesh(mesh.points.length)); setSel(null); }}><Shuffle className="size-3.5" /> Random</button>}>
          <div className="space-y-3">
            {colorInput("Base", mesh.base, (v) => setMesh((m) => ({ ...m, base: v })))}
            <div className="flex flex-wrap gap-2">
              {mesh.points.map((p) => <button key={p.id} aria-label="Select point" onClick={() => setSel(p.id)} className={cn("size-8 rounded-lg border-2", sel === p.id ? "border-accent" : "border-transparent")} style={{ background: p.color }} />)}
              <button className="btn-ghost size-8 px-0" aria-label="Add point" disabled={mesh.points.length >= 8} onClick={() => setMesh((m) => ({ ...m, points: [...m.points, { id: meshId++, x: 50, y: 50, color: hsl(Math.random() * 360, 80, 65) }] }))}><Plus className="size-4" /></button>
            </div>
            {cur ? (
              <div className="flex items-center gap-3 rounded-lg bg-surface-2/60 p-2">
                {colorInput("Point", cur.color, (v) => setMesh((m) => ({ ...m, points: m.points.map((p) => (p.id === cur.id ? { ...p, color: v } : p)) })))}
                <button className="btn-ghost ml-auto h-8 text-xs" disabled={mesh.points.length <= 2} onClick={() => { setMesh((m) => ({ ...m, points: m.points.filter((p) => p.id !== cur.id) })); setSel(null); }}>Remove</button>
              </div>
            ) : <p className="text-xs text-muted">Drag the dots to move colours. Select one to change it.</p>}
            {range("Blend", spread, setSpread, 20, 90, 1, "%")}
          </div>
        </Panel>
        <Panel title="Download PNG">
          <div className="grid grid-cols-2 gap-2">{[[1920, 1080, "1920×1080"], [2560, 1440, "2560×1440"], [1080, 1920, "Phone 1080×1920"], [1200, 630, "Social 1200×630"]].map(([w, h, l]) => <button key={l} className="btn-secondary h-9 text-xs" onClick={() => exportPng(w as number, h as number)}>{l}</button>)}</div>
        </Panel>
      </div>
    </div>
  );
}

// ================= SVG optimizer =================
const EDITOR_NS = /^(inkscape|sodipodi|sketch|serif|figma|adobe|i|x|graph|dc|cc|rdf)$/;
function optimizeSvg(src: string, o: { precision: number; titles: boolean; minify: boolean }) {
  const doc = new DOMParser().parseFromString(src, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.nodeName.toLowerCase() !== "svg") throw new Error("That doesn’t look like valid SVG markup.");
  const svg = doc.documentElement;
  if (doc.doctype) doc.removeChild(doc.doctype);
  // Comments and processing instructions
  const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION);
  const junk: Node[] = []; while (walker.nextNode()) junk.push(walker.currentNode); junk.forEach((n) => n.parentNode?.removeChild(n));
  // Editor metadata elements
  [...svg.querySelectorAll("*")].forEach((el) => {
    const prefix = el.prefix ?? (el.nodeName.includes(":") ? el.nodeName.split(":")[0] : "");
    const name = el.localName.toLowerCase();
    if ((prefix && EDITOR_NS.test(prefix)) || name === "metadata" || (o.titles && (name === "title" || name === "desc"))) el.remove();
  });
  // Editor attributes and unused namespace declarations
  const usesXlink = /xlink:/.test(svg.innerHTML);
  [svg, ...svg.querySelectorAll("*")].forEach((el) => {
    for (const a of [...el.attributes]) {
      const [p, local] = a.name.includes(":") ? a.name.split(":") : ["", a.name];
      if ((p && EDITOR_NS.test(p)) || (p === "xmlns" && (EDITOR_NS.test(local) || (local === "xlink" && !usesXlink))) || a.name === "data-name" || a.name === "enable-background" || (a.name === "version" && el === svg) || a.name === "xml:space") el.removeAttribute(a.name);
      else if (/^(d|points|transform|viewBox|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|stroke-width|offset|opacity|fill-opacity|stroke-opacity)$/.test(a.name)) {
        el.setAttribute(a.name, a.value.replace(/-?\d*\.\d+(?:e-?\d+)?/gi, (n) => { const v = +(+n).toFixed(o.precision); return String(v).replace(/^(-?)0\./, "$1."); }).replace(/\s+/g, " ").trim());
      }
    }
  });
  // Unwrap groups with no attributes; drop empty groups and defs.
  [...svg.querySelectorAll("g")].reverse().forEach((g) => { if (!g.attributes.length) { while (g.firstChild) g.parentNode!.insertBefore(g.firstChild, g); g.remove(); } });
  [...svg.querySelectorAll("g, defs")].reverse().forEach((el) => { if (!el.children.length && !el.textContent?.trim()) el.remove(); });
  let out = new XMLSerializer().serializeToString(svg);
  if (o.minify) out = out.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").trim();
  return out;
}

export function SvgOptimizer() {
  const [src, setSrc] = useState("");
  const [name, setName] = useState("image");
  const [precision, setPrecision] = useState(2);
  const [titles, setTitles] = useState(false);
  const [minify, setMinify] = useState(true);
  const read = async (f: File) => { setSrc(await f.text()); setName(baseName(f.name)); };
  usePendingFile(read);
  const result = useMemo(() => { if (!src.trim()) return null; try { return { out: optimizeSvg(src, { precision, titles, minify }) }; } catch (e) { return { error: (e as Error).message }; } }, [src, precision, titles, minify]);
  const urls = useMemo(() => {
    if (!result?.out) return null;
    return { before: URL.createObjectURL(new Blob([src], { type: "image/svg+xml" })), after: URL.createObjectURL(new Blob([result.out], { type: "image/svg+xml" })) };
  }, [result, src]);
  useEffect(() => () => { if (urls) { URL.revokeObjectURL(urls.before); URL.revokeObjectURL(urls.after); } }, [urls]);

  if (!src) return (
    <div className="space-y-3">
      <FileDrop accept=".svg,image/svg+xml" onFiles={(f) => read(f[0])} title="Drop an SVG to optimize" hint="Removes editor junk, comments and extra precision. Nothing is uploaded." />
      <Panel title="…or paste SVG markup"><textarea className="textarea h-40 font-mono text-[12px]" placeholder="<svg …>" onChange={(e) => setSrc(e.target.value)} /></Panel>
    </div>
  );
  const before = new Blob([src]).size, after = result?.out ? new Blob([result.out]).size : 0;

  return (
    <div className="space-y-4">
      <ErrorNote>{result?.error}</ErrorNote>
      {result?.out && urls && (
        <>
          <div className="grid grid-cols-3 gap-2"><Stat label="Before" value={formatBytes(before)} /><Stat label="After" value={formatBytes(after)} tone="good" /><Stat label="Saved" value={`${Math.max(0, Math.round((1 - after / before) * 100))}%`} tone="good" /></div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_280px]">
            <Panel title="Original"><img src={urls.before} alt="Original SVG" className="checker mx-auto h-56 w-full object-contain" /></Panel>
            <Panel title="Optimized"><img src={urls.after} alt="Optimized SVG" className="checker mx-auto h-56 w-full object-contain" /></Panel>
            <Panel title="Options" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setSrc("")}>New SVG</button>}>
              <div className="space-y-2">
                <div><div className="flex justify-between"><span className="label">Decimal places</span><span className="font-mono text-xs">{precision}</span></div><input type="range" min={0} max={5} value={precision} onChange={(e) => setPrecision(+e.target.value)} className="w-full" /></div>
                <Toggle checked={minify} onChange={setMinify} label="Remove whitespace" />
                <Toggle checked={titles} onChange={setTitles} label="Remove <title> and <desc>" />
                <p className="text-xs text-muted">Check the preview: very low decimal places can distort small icons.</p>
              </div>
            </Panel>
          </div>
          <Panel title="Optimized markup" actions={<><CopyButton value={result.out} iconOnly /><button className="btn-primary h-8 text-xs" onClick={() => downloadBlob(new Blob([result.out!], { type: "image/svg+xml" }), `${name}.min.svg`)}><Download className="size-3.5" /> Download</button></>}>
            <textarea readOnly className="textarea h-40 font-mono text-[12px]" value={result.out} />
          </Panel>
        </>
      )}
    </div>
  );
}

// ================= OG image maker =================
const OG_THEMES = [
  { name: "Midnight", bg: ["#0f172a", "#312e81"], fg: "#ffffff", sub: "#c7d2fe", accent: "#a5b4fc" },
  { name: "Sunrise", bg: ["#f97316", "#db2777"], fg: "#ffffff", sub: "#ffedd5", accent: "#fde68a" },
  { name: "Ocean", bg: ["#0ea5e9", "#1e3a8a"], fg: "#ffffff", sub: "#e0f2fe", accent: "#bae6fd" },
  { name: "Forest", bg: ["#065f46", "#022c22"], fg: "#ecfdf5", sub: "#a7f3d0", accent: "#6ee7b7" },
  { name: "Paper", bg: ["#ffffff", "#f1f5f9"], fg: "#0f172a", sub: "#475569", accent: "#6366f1" },
  { name: "Mono", bg: ["#111111", "#111111"], fg: "#fafafa", sub: "#a3a3a3", accent: "#fafafa" },
];

export function OgImageMaker() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [title, setTitle] = useState("How we cut our build time in half");
  const [subtitle, setSubtitle] = useState("Lessons from moving a large app to incremental builds");
  const [site, setSite] = useState("yourblog.com");
  const [theme, setTheme] = useState(0);
  const [align, setAlign] = useState<"left" | "center">("left");
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const W = 1200, H = 630, T = OG_THEMES[theme];
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (photo) {
      const r = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
      ctx.drawImage(photo, (W - photo.naturalWidth * r) / 2, (H - photo.naturalHeight * r) / 2, photo.naturalWidth * r, photo.naturalHeight * r);
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, W, H);
    }
    const fg = photo ? "#ffffff" : T.fg, sub = photo ? "#e5e7eb" : T.sub;
    const pad = 80, x = align === "center" ? W / 2 : pad, maxW = W - pad * 2;
    ctx.textAlign = align; ctx.textBaseline = "top";
    const font = `"Inter", "Helvetica Neue", Arial, sans-serif`;
    // Fit the title: shrink until it takes at most 3 lines.
    let size = 76, lines: string[] = [];
    for (; size >= 40; size -= 4) {
      ctx.font = `800 ${size}px ${font}`;
      lines = []; let line = "";
      for (const w of title.split(/\s+/).filter(Boolean)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
      if (line) lines.push(line);
      if (lines.length <= 3) break;
    }
    ctx.font = `600 ${Math.round(size * 0.42)}px ${font}`;
    const subLines: string[] = []; { let line = ""; for (const w of subtitle.split(/\s+/).filter(Boolean)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { subLines.push(line); line = w; } else line = t; } if (line) subLines.push(line); }
    const subSize = Math.round(size * 0.42), blockH = lines.length * size * 1.12 + (subLines.length ? 24 + Math.min(2, subLines.length) * subSize * 1.35 : 0);
    let y = (H - blockH) / 2 - 10;
    ctx.fillStyle = fg; ctx.font = `800 ${size}px ${font}`;
    lines.forEach((l) => { ctx.fillText(l, x, y); y += size * 1.12; });
    if (subLines.length) { y += 24; ctx.fillStyle = sub; ctx.font = `500 ${subSize}px ${font}`; subLines.slice(0, 2).forEach((l) => { ctx.fillText(l, x, y); y += subSize * 1.35; }); }
    // Footer: logo + site
    const fy = H - 70;
    let fx = align === "center" ? W / 2 : pad;
    ctx.font = `600 26px ${font}`; ctx.textBaseline = "middle";
    const siteW = ctx.measureText(site).width, logoS = 44, gap = logo && site ? 14 : 0;
    if (align === "center") fx -= ((logo ? logoS : 0) + gap + siteW) / 2;
    if (logo) { ctx.save(); ctx.beginPath(); ctx.roundRect(fx, fy - logoS / 2, logoS, logoS, 10); ctx.clip(); ctx.drawImage(logo, fx, fy - logoS / 2, logoS, logoS); ctx.restore(); fx += logoS + gap; }
    if (site) { ctx.textAlign = "left"; ctx.fillStyle = photo ? "#ffffff" : T.accent; ctx.fillText(site, fx, fy); }
  }, [title, subtitle, site, theme, align, logo, photo]);

  const meta = `<meta property="og:image" content="https://${site || "example.com"}/og-image.png" />\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />\n<meta name="twitter:card" content="summary_large_image" />`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_330px]">
      <div className="space-y-4">
        <Panel title="1200 × 630 preview" actions={<button className="btn-primary h-8 text-xs" onClick={async () => downloadBlob(await canvasToBlob(canvas.current!, "image/png"), "og-image.png")}><Download className="size-3.5" /> PNG</button>}>
          <canvas ref={canvas} className="w-full rounded-lg shadow-lg" />
        </Panel>
        <Panel title="Meta tags" actions={<CopyButton value={meta} iconOnly />}><pre className="whitespace-pre-wrap break-all font-mono text-[12px]">{meta}</pre></Panel>
      </div>
      <Panel title="Content">
        <div className="space-y-3">
          <label className="block"><span className="label">Title</span><textarea className="textarea mt-1 h-20" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="block"><span className="label">Subtitle</span><textarea className="textarea mt-1 h-16" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></label>
          <label className="block"><span className="label">Site or handle</span><input className="input mt-1" value={site} onChange={(e) => setSite(e.target.value)} /></label>
          <div><span className="label">Theme</span><div className="mt-1 grid grid-cols-6 gap-1.5">{OG_THEMES.map((t, i) => <button key={t.name} title={t.name} aria-label={t.name} onClick={() => setTheme(i)} className={cn("h-8 rounded-md border-2", theme === i ? "border-accent" : "border-border")} style={{ background: `linear-gradient(135deg, ${t.bg[0]}, ${t.bg[1]})` }} />)}</div></div>
          <Segmented value={align} onChange={setAlign} options={[{ value: "left", label: "Left" }, { value: "center", label: "Centre" }]} />
          <div className="grid grid-cols-2 gap-2">
            <label className="btn-secondary h-9 cursor-pointer text-xs">{logo ? "Change logo" : "Add logo"}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setLogo(await loadImage(f)); }} /></label>
            <label className="btn-secondary h-9 cursor-pointer text-xs">{photo ? "Change photo" : "Background photo"}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await loadImage(f)); }} /></label>
          </div>
          {(logo || photo) && <div className="flex gap-2">{logo && <button className="chip" onClick={() => setLogo(null)}>Remove logo</button>}{photo && <button className="chip" onClick={() => setPhoto(null)}>Remove photo</button>}</div>}
        </div>
      </Panel>
    </div>
  );
}
