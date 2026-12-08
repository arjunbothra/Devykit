"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, Plus, Trash2, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { encodeGif, nextFrame } from "@/lib/gif";
import { baseName, canvasToBlob, cn, downloadBlob, formatBytes, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

type Loaded = { file: File; img: HTMLImageElement; url: string };

function useOneImage() {
  const [item, setItem] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const pick = async (f: File) => {
    setError("");
    try { const img = await loadImage(f); setItem({ file: f, img, url: img.src }); } catch (e) { setError((e as Error).message || "That image couldn’t be opened."); }
  };
  usePendingFile(pick);
  const drop = (title: string, hint?: string) => (
    <div className="space-y-3"><FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title={title} hint={hint} /><ErrorNote>{error}</ErrorNote></div>
  );
  return { item, drop, reset: () => setItem(null), pick };
}

/** Scale big photos down so canvases stay fast; returns the drawing size. */
const fitSize = (w: number, h: number, max = 2000) => { const s = Math.min(1, max / Math.max(w, h)); return { w: Math.round(w * s), h: Math.round(h * s) }; };

const range = (label: string, value: number, set: (n: number) => void, min: number, max: number, step = 1, unit = "") => (
  <div>
    <div className="flex justify-between"><span className="label">{label}</span><span className="font-mono text-xs">{value}{unit}</span></div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} className="w-full" />
  </div>
);

/** Word-wrap `text` to `maxW` pixels using the context's current font. Honours manual line breaks. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      if (!word) continue;
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
    }
    out.push(line);
  }
  return out;
}

// ---------------- Meme generator ----------------
const MEME_FONT = `Impact, "Anton", "Arial Black", "Helvetica Neue", sans-serif`;

export function MemeGenerator() {
  const im = useOneImage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [top, setTop] = useState("When the code works");
  const [bottom, setBottom] = useState("on the first try");
  const [size, setSize] = useState(10);
  const [caps, setCaps] = useState(true);
  const [color, setColor] = useState("#ffffff");
  const [stroke, setStroke] = useState("#000000");

  useEffect(() => {
    const c = canvas.current, img = im.item?.img;
    if (!c || !img) return;
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, 1600);
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    const px = Math.max(12, Math.round((Math.min(w, h) * size) / 100));
    ctx.font = `900 ${px}px ${MEME_FONT}`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, px / 8);
    ctx.fillStyle = color; ctx.strokeStyle = stroke;
    const draw = (text: string, fromTop: boolean) => {
      const lines = wrap(ctx, caps ? text.toUpperCase() : text, w * 0.92);
      const lh = px * 1.1, pad = px * 0.35;
      lines.forEach((l, i) => {
        const y = fromTop ? pad + px + i * lh : h - pad - (lines.length - 1 - i) * lh;
        ctx.textBaseline = "alphabetic";
        ctx.strokeText(l, w / 2, y); ctx.fillText(l, w / 2, y);
      });
    };
    if (top.trim()) draw(top, true);
    if (bottom.trim()) draw(bottom, false);
  }, [im.item, top, bottom, size, caps, color, stroke]);

  if (!im.item) return im.drop("Drop an image to make a meme", "Any photo or screenshot works. Nothing is uploaded.");
  const save = async () => downloadBlob(await canvasToBlob(canvas.current!, "image/jpeg", 0.92), `${baseName(im.item!.file.name)}-meme.jpg`);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Preview" actions={<><button className="btn-ghost h-8 text-xs" onClick={im.reset}>Another image</button><button className="btn-primary h-8 text-xs" onClick={save}><Download className="size-3.5" /> Download</button></>}>
        <canvas ref={canvas} className="mx-auto max-h-[36rem] max-w-full rounded-lg" />
      </Panel>
      <Panel title="Text">
        <div className="space-y-3">
          <label className="block"><span className="label">Top text</span><textarea className="textarea mt-1 h-16" value={top} onChange={(e) => setTop(e.target.value)} /></label>
          <label className="block"><span className="label">Bottom text</span><textarea className="textarea mt-1 h-16" value={bottom} onChange={(e) => setBottom(e.target.value)} /></label>
          {range("Text size", size, setSize, 4, 20, 1, "%")}
          <Toggle checked={caps} onChange={setCaps} label="ALL CAPS" />
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">Fill <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
            <label className="flex items-center gap-2 text-sm">Outline <input type="color" value={stroke} onChange={(e) => setStroke(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
          </div>
        </div>
      </Panel>
    </div>
  );
}

// ---------------- Add text to image ----------------
type TextLayer = { id: number; text: string; x: number; y: number; size: number; color: string; font: string; bold: boolean; italic: boolean; align: CanvasTextAlign; shadow: boolean; box: boolean; boxColor: string };
const FONTS = [
  { label: "Sans", value: `"Inter", "Helvetica Neue", Arial, sans-serif` },
  { label: "Serif", value: `Georgia, "Times New Roman", serif` },
  { label: "Mono", value: `"JetBrains Mono", Menlo, Consolas, monospace` },
  { label: "Impact", value: MEME_FONT },
  { label: "Handwritten", value: `"Comic Sans MS", "Segoe Print", "Bradley Hand", cursive` },
];
let layerId = 1;
const newLayer = (text = "Your text"): TextLayer => ({ id: layerId++, text, x: 0.5, y: 0.5, size: 8, color: "#ffffff", font: FONTS[0].value, bold: true, italic: false, align: "center", shadow: true, box: false, boxColor: "#000000" });

function layerFont(l: TextLayer, px: number) { return `${l.italic ? "italic " : ""}${l.bold ? "700" : "400"} ${px}px ${l.font}`; }

/** Draw one layer; returns its bounding box (for hit-testing drags). */
function drawLayer(ctx: CanvasRenderingContext2D, l: TextLayer, w: number, h: number) {
  const px = Math.max(8, Math.round((Math.min(w, h) * l.size) / 100));
  ctx.font = layerFont(l, px);
  ctx.textAlign = l.align; ctx.textBaseline = "middle";
  const lines = l.text.split("\n");
  const lh = px * 1.2;
  const widths = lines.map((t) => ctx.measureText(t).width);
  const bw = Math.max(1, ...widths), bh = lines.length * lh;
  const cx = l.x * w, cy = l.y * h;
  const left = l.align === "center" ? cx - bw / 2 : l.align === "right" ? cx - bw : cx;
  const topY = cy - bh / 2;
  if (l.box) {
    const pad = px * 0.35;
    ctx.fillStyle = l.boxColor + "cc";
    ctx.beginPath(); ctx.roundRect(left - pad, topY - pad * 0.6, bw + pad * 2, bh + pad * 1.2, pad); ctx.fill();
  }
  ctx.save();
  if (l.shadow) { ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = px / 5; ctx.shadowOffsetY = px / 14; }
  ctx.fillStyle = l.color;
  lines.forEach((t, i) => ctx.fillText(t, cx, topY + lh / 2 + i * lh));
  ctx.restore();
  return { x: left, y: topY, w: bw, h: bh };
}

export function AddTextToImage() {
  const im = useOneImage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const boxes = useRef(new Map<number, { x: number; y: number; w: number; h: number }>());
  const [layers, setLayers] = useState<TextLayer[]>(() => [newLayer()]);
  const [sel, setSel] = useState<number>(() => layers[0].id);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const cur = layers.find((l) => l.id === sel) ?? layers[0];
  const update = (patch: Partial<TextLayer>) => setLayers((ls) => ls.map((l) => (l.id === cur?.id ? { ...l, ...patch } : l)));

  useEffect(() => {
    const c = canvas.current, img = im.item?.img;
    if (!c || !img) return;
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight);
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    boxes.current.clear();
    for (const l of layers) boxes.current.set(l.id, drawLayer(ctx, l, w, h));
  }, [im.item, layers]);

  if (!im.item) return im.drop("Drop an image to add text", "Add captions, labels or watermarks, then drag them into place");

  const toCanvas = (e: React.PointerEvent) => { const c = canvas.current!, r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }; };
  const down = (e: React.PointerEvent) => {
    const p = toCanvas(e);
    const hit = [...layers].reverse().find((l) => { const b = boxes.current.get(l.id); return b && p.x >= b.x - 10 && p.x <= b.x + b.w + 10 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10; });
    if (!hit) return;
    setSel(hit.id);
    const c = canvas.current!;
    drag.current = { id: hit.id, dx: p.x / c.width - hit.x, dy: p.y / c.height - hit.y };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const p = toCanvas(e), c = canvas.current!;
    const x = Math.min(1, Math.max(0, p.x / c.width - d.dx)), y = Math.min(1, Math.max(0, p.y / c.height - d.dy));
    setLayers((ls) => ls.map((l) => (l.id === d.id ? { ...l, x, y } : l)));
  };
  const save = async () => {
    const type = im.item!.file.type === "image/png" ? "image/png" : "image/jpeg";
    downloadBlob(await canvasToBlob(canvas.current!, type, 0.92), `${baseName(im.item!.file.name)}-text.${type === "image/png" ? "png" : "jpg"}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_330px]">
      <Panel title="Drag text to move it" actions={<><button className="btn-ghost h-8 text-xs" onClick={im.reset}>Another image</button><button className="btn-primary h-8 text-xs" onClick={save}><Download className="size-3.5" /> Download</button></>}>
        <canvas ref={canvas} className="mx-auto max-h-[36rem] max-w-full cursor-move touch-none rounded-lg" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} />
      </Panel>
      <div className="space-y-4">
        <Panel title="Text layers" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { const l = newLayer("New text"); l.y = 0.5 + (layers.length % 4) * 0.08; setLayers((ls) => [...ls, l]); setSel(l.id); }}><Plus className="size-3.5" /> Add</button>}>
          <div className="flex flex-wrap gap-1.5">
            {layers.map((l, i) => (
              <span key={l.id} className={cn("inline-flex items-center rounded-lg border text-xs", l.id === cur?.id ? "border-accent bg-accent-soft text-accent" : "border-border text-muted")}>
                <button className="max-w-32 truncate px-2.5 py-1" onClick={() => setSel(l.id)}>{l.text.split("\n")[0] || `Text ${i + 1}`}</button>
                {layers.length > 1 && <button className="pr-1.5" aria-label="Remove text" onClick={() => { setLayers((ls) => ls.filter((x) => x.id !== l.id)); if (l.id === sel) setSel(layers.find((x) => x.id !== l.id)!.id); }}><X className="size-3" /></button>}
              </span>
            ))}
          </div>
        </Panel>
        {cur && (
          <Panel title="Style">
            <div className="space-y-3">
              <textarea className="textarea h-20" value={cur.text} onChange={(e) => update({ text: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <select className="input" value={cur.font} onChange={(e) => update({ font: e.target.value })} aria-label="Font">{FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}</select>
                <Segmented value={cur.align} onChange={(v) => update({ align: v })} options={[{ value: "left", label: "L" }, { value: "center", label: "C" }, { value: "right", label: "R" }]} />
              </div>
              {range("Size", cur.size, (v) => update({ size: v }), 2, 30, 0.5, "%")}
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm">Colour <input type="color" value={cur.color} onChange={(e) => update({ color: e.target.value })} className="size-8 cursor-pointer rounded border border-border" /></label>
                <button className={cn("chip", cur.bold && "border-accent text-accent")} onClick={() => update({ bold: !cur.bold })}>Bold</button>
                <button className={cn("chip", cur.italic && "border-accent text-accent")} onClick={() => update({ italic: !cur.italic })}>Italic</button>
              </div>
              <Toggle checked={cur.shadow} onChange={(v) => update({ shadow: v })} label="Drop shadow" />
              <Toggle checked={cur.box} onChange={(v) => update({ box: v })} label="Background box" />
              {cur.box && <label className="flex items-center gap-2 text-sm">Box colour <input type="color" value={cur.boxColor} onChange={(e) => update({ boxColor: e.target.value })} className="size-8 cursor-pointer rounded border border-border" /></label>}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

// ---------------- Image to ASCII ----------------
const CHARSETS = { standard: " .:-=+*#%@", detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$", blocks: " ░▒▓█", binary: " 01" } as const;

export function ImageToAscii() {
  const im = useOneImage();
  const [cols, setCols] = useState(100);
  const [set, setSet] = useState<keyof typeof CHARSETS>("standard");
  const [invert, setInvert] = useState(false);
  const [contrast, setContrast] = useState(1.1);

  const ascii = useMemo(() => {
    const img = im.item?.img;
    if (!img) return "";
    // Characters are about twice as tall as wide, so sample half as many rows.
    const rows = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * cols * 0.5));
    const c = document.createElement("canvas"); c.width = cols; c.height = rows;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cols, rows);
    ctx.drawImage(img, 0, 0, cols, rows);
    const d = ctx.getImageData(0, 0, cols, rows).data;
    const chars = CHARSETS[set];
    let out = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        let l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        l = Math.min(1, Math.max(0, (l - 0.5) * contrast + 0.5));
        const dark = invert ? l : 1 - l; // light pixels → spaces on a light page
        out += chars[Math.min(chars.length - 1, Math.floor(dark * chars.length))];
      }
      out += "\n";
    }
    return out;
  }, [im.item, cols, set, invert, contrast]);

  if (!im.item) return im.drop("Drop an image to turn into ASCII art", "Logos and high-contrast photos give the best results");
  const fontPx = Math.max(3, Math.min(10, 900 / cols));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title="ASCII art" actions={<><CopyButton value={ascii} iconOnly /><button className="btn-ghost size-8 px-0" aria-label="Download .txt" onClick={() => downloadBlob(new Blob([ascii], { type: "text/plain" }), `${baseName(im.item!.file.name)}-ascii.txt`)}><Download className="size-4" /></button></>}>
        <div className="overflow-auto rounded-lg bg-white p-3 text-black">
          <pre className="font-mono leading-[1.0]" style={{ fontSize: fontPx }}>{ascii}</pre>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Settings" actions={<button className="btn-ghost h-8 text-xs" onClick={im.reset}>Another image</button>}>
          <div className="space-y-3">
            <img src={im.item.url} alt="" className="mx-auto max-h-32 rounded-lg" />
            {range("Width", cols, setCols, 20, 240, 1, " chars")}
            {range("Contrast", contrast, setContrast, 0.5, 2.5, 0.1, "×")}
            <div><span className="label">Characters</span>
              <select className="input mt-1" value={set} onChange={(e) => setSet(e.target.value as keyof typeof CHARSETS)}>
                <option value="standard">Standard  .:-=+*#%@</option><option value="detailed">Detailed (70 levels)</option><option value="blocks">Blocks ░▒▓█</option><option value="binary">Binary 0 1</option>
              </select>
            </div>
            <Toggle checked={invert} onChange={setInvert} label="Invert (for dark backgrounds)" />
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Multi-image helpers ----------------
function useImageList() {
  const [items, setItems] = useState<Loaded[]>([]);
  const [error, setError] = useState("");
  const add = async (files: File[]) => {
    setError("");
    const out: Loaded[] = [];
    for (const f of files) {
      if (!f.type.startsWith("image/")) continue;
      try { const img = await loadImage(f); out.push({ file: f, img, url: img.src }); } catch { setError(`“${f.name}” couldn’t be opened.`); }
    }
    setItems((l) => [...l, ...out]);
  };
  usePendingFile((f) => add([f]));
  const move = (i: number, d: -1 | 1) => setItems((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const remove = (i: number) => setItems((l) => l.filter((_, k) => k !== i));
  return { items, add, move, remove, error, clear: () => setItems([]) };
}

function ImageList({ list }: { list: ReturnType<typeof useImageList> }) {
  return (
    <div className="space-y-2">
      {list.items.map((it, i) => (
        <div key={it.url} className="flex items-center gap-2 rounded-lg border border-border bg-surface-2/50 p-1.5">
          <img src={it.url} alt="" className="size-10 shrink-0 rounded object-cover" />
          <span className="min-w-0 flex-1 truncate text-xs">{i + 1}. {it.file.name}</span>
          <button className="btn-ghost size-7 px-0" aria-label="Move up" disabled={i === 0} onClick={() => list.move(i, -1)}><ArrowUp className="size-3.5" /></button>
          <button className="btn-ghost size-7 px-0" aria-label="Move down" disabled={i === list.items.length - 1} onClick={() => list.move(i, 1)}><ArrowDown className="size-3.5" /></button>
          <button className="btn-ghost size-7 px-0" aria-label="Remove" onClick={() => list.remove(i)}><Trash2 className="size-3.5" /></button>
        </div>
      ))}
      <FileDrop compact multiple accept="image/*" onFiles={list.add} title="Add more images" />
      <ErrorNote>{list.error}</ErrorNote>
    </div>
  );
}

// ---------------- Image combiner ----------------
export function ImageCombiner() {
  const list = useImageList();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<"row" | "column" | "grid">("row");
  const [gap, setGap] = useState(16);
  const [cols, setCols] = useState(2);
  const [bg, setBg] = useState("#ffffff");
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const c = canvas.current, items = list.items;
    if (!c || !items.length) return;
    // Row: same height. Column: same width. Grid: same-size cells (cover).
    // Match the largest image so nothing is upscaled more than needed (capped for memory).
    const base = Math.min(2000, Math.max(...items.map((it) => (layout === "row" ? it.img.naturalHeight : it.img.naturalWidth))));
    let W = 0, H = 0;
    const draws: { img: HTMLImageElement; x: number; y: number; w: number; h: number; cover?: boolean }[] = [];
    if (layout === "row") {
      let x = gap;
      for (const it of items) { const w = Math.round((it.img.naturalWidth / it.img.naturalHeight) * base); draws.push({ img: it.img, x, y: gap, w, h: base }); x += w + gap; }
      W = x; H = base + gap * 2;
    } else if (layout === "column") {
      let y = gap;
      for (const it of items) { const h = Math.round((it.img.naturalHeight / it.img.naturalWidth) * base); draws.push({ img: it.img, x: gap, y, w: base, h }); y += h + gap; }
      W = base + gap * 2; H = y;
    } else {
      const n = Math.max(1, Math.min(cols, items.length)), rows = Math.ceil(items.length / n), cell = Math.min(1200, Math.max(...items.map((it) => Math.min(it.img.naturalWidth, it.img.naturalHeight))));
      items.forEach((it, i) => draws.push({ img: it.img, x: gap + (i % n) * (cell + gap), y: gap + Math.floor(i / n) * (cell + gap), w: cell, h: cell, cover: true }));
      W = gap + n * (cell + gap); H = gap + rows * (cell + gap);
    }
    // Keep the output under ~6000px on its long side.
    const s = Math.min(1, 6000 / Math.max(W, H));
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    for (const d of draws) {
      if (d.cover) {
        const r = Math.max(d.w / d.img.naturalWidth, d.h / d.img.naturalHeight), sw = d.w / r, sh = d.h / r;
        ctx.drawImage(d.img, (d.img.naturalWidth - sw) / 2, (d.img.naturalHeight - sh) / 2, sw, sh, d.x * s, d.y * s, d.w * s, d.h * s);
      } else ctx.drawImage(d.img, d.x * s, d.y * s, d.w * s, d.h * s);
    }
    setSize({ w: c.width, h: c.height });
  }, [list.items, layout, gap, cols, bg]);

  if (!list.items.length) return <FileDrop multiple accept="image/*" onFiles={list.add} title="Drop two or more images to combine" hint="Side by side, stacked, or in a grid" />;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={`Result · ${size.w}×${size.h}`} actions={<button className="btn-primary h-8 text-xs" onClick={async () => downloadBlob(await canvasToBlob(canvas.current!, "image/png"), "combined.png")}><Download className="size-3.5" /> Download PNG</button>}>
        <canvas ref={canvas} className="checker mx-auto max-h-[34rem] max-w-full rounded-lg" />
      </Panel>
      <div className="space-y-4">
        <Panel title="Layout">
          <div className="space-y-3">
            <Segmented value={layout} onChange={setLayout} options={[{ value: "row", label: "Side by side" }, { value: "column", label: "Stacked" }, { value: "grid", label: "Grid" }]} />
            {layout === "grid" && range("Columns", cols, setCols, 1, 6)}
            {range("Gap", gap, setGap, 0, 80, 1, "px")}
            <label className="flex items-center gap-2 text-sm">Background <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
          </div>
        </Panel>
        <Panel title={`Images (${list.items.length})`}><ImageList list={list} /></Panel>
      </div>
    </div>
  );
}

// ---------------- Image compare ----------------
export function ImageCompare() {
  const [a, setA] = useState<Loaded | null>(null);
  const [b, setB] = useState<Loaded | null>(null);
  const [mode, setMode] = useState<"slider" | "side" | "diff">("slider");
  const [pos, setPos] = useState(50);
  const diffCanvas = useRef<HTMLCanvasElement>(null);
  const [diffPct, setDiffPct] = useState<number | null>(null);
  const load = async (f: File, set: (l: Loaded) => void) => { const img = await loadImage(f); set({ file: f, img, url: img.src }); };
  usePendingFile((f) => load(f, setA));

  useEffect(() => {
    if (mode !== "diff" || !a || !b || !diffCanvas.current) return;
    const { w, h } = fitSize(a.img.naturalWidth, a.img.naturalHeight, 1400);
    const mk = (img: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
    const A = mk(a.img), B = mk(b.img);
    const c = diffCanvas.current; c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    const out = ctx.createImageData(w, h);
    let changed = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
      const g = (A.data[i] * 0.3 + A.data[i + 1] * 0.59 + A.data[i + 2] * 0.11) * 0.35 + 160;
      if (d > 30) { changed++; out.data[i] = 255; out.data[i + 1] = 40; out.data[i + 2] = 90; } else { out.data[i] = out.data[i + 1] = out.data[i + 2] = g; }
      out.data[i + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    setDiffPct((changed / (w * h)) * 100);
  }, [mode, a, b]);

  if (!a || !b) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[{ v: a, set: setA, t: "Before (image A)" }, { v: b, set: setB, t: "After (image B)" }].map((s) => (
          <Panel key={s.t} title={s.t}>
            {s.v ? <img src={s.v.url} alt="" className="mx-auto max-h-64 rounded-lg" /> : <FileDrop accept="image/*" onFiles={(f) => load(f[0], s.set)} title={`Drop ${s.t.toLowerCase()}`} />}
          </Panel>
        ))}
      </div>
    );
  }
  const sizeNote = a.img.naturalWidth !== b.img.naturalWidth || a.img.naturalHeight !== b.img.naturalHeight;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={mode} onChange={setMode} options={[{ value: "slider", label: "Slider" }, { value: "side", label: "Side by side" }, { value: "diff", label: "Highlight differences" }]} />
        <button className="btn-ghost ml-auto h-8 text-xs" onClick={() => { setA(null); setB(null); setDiffPct(null); }}>New comparison</button>
      </div>
      {sizeNote && <p className="text-xs text-muted">The images are different sizes ({a.img.naturalWidth}×{a.img.naturalHeight} vs {b.img.naturalWidth}×{b.img.naturalHeight}); B is stretched to match A.</p>}
      {mode === "slider" && (
        <div className="card overflow-hidden p-3">
          <div className="relative mx-auto max-w-full select-none" style={{ aspectRatio: `${a.img.naturalWidth} / ${a.img.naturalHeight}`, maxHeight: "36rem" }}>
            <img src={b.url} alt="After" className="absolute inset-0 size-full object-fill" />
            <img src={a.url} alt="Before" className="absolute inset-0 size-full object-fill" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]" style={{ left: `${pos}%` }} />
            <span className="absolute left-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">A</span>
            <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">B</span>
            <input type="range" min={0} max={100} step={0.1} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Compare position" className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
          </div>
        </div>
      )}
      {mode === "side" && (
        <div className="grid gap-4 md:grid-cols-2">
          {[a, b].map((x, i) => <Panel key={i} title={`${i ? "B" : "A"} · ${x.file.name}`}><img src={x.url} alt="" className="mx-auto max-h-[30rem] rounded-lg" /><p className="mt-2 text-xs text-muted">{x.img.naturalWidth}×{x.img.naturalHeight} · {formatBytes(x.file.size)}</p></Panel>)}
        </div>
      )}
      {mode === "diff" && (
        <Panel title={diffPct === null ? "Comparing…" : `${diffPct.toFixed(2)}% of pixels differ (shown in pink)`}>
          <canvas ref={diffCanvas} className="mx-auto max-h-[34rem] max-w-full rounded-lg" />
        </Panel>
      )}
    </div>
  );
}

// ---------------- GIF maker ----------------
export function GifMaker() {
  const list = useImageList();
  const [delay, setDelay] = useState(500);
  const [width, setWidth] = useState(480);
  const [loop, setLoop] = useState(true);
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [bg, setBg] = useState("#ffffff");
  const [busy, setBusy] = useState(0);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);
  if (!list.items.length) return <FileDrop multiple accept="image/*" onFiles={list.add} title="Drop images to turn into a GIF" hint="Each image becomes one frame, in the order you add them" />;

  const first = list.items[0].img;
  const height = Math.round((first.naturalHeight / first.naturalWidth) * width);
  const make = async () => {
    setBusy(1); setOut(null);
    const c = document.createElement("canvas"); c.width = width; c.height = height;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const frames: ImageData[] = [];
    for (const it of list.items) {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
      const r = fit === "contain" ? Math.min(width / it.img.naturalWidth, height / it.img.naturalHeight) : Math.max(width / it.img.naturalWidth, height / it.img.naturalHeight);
      const w = it.img.naturalWidth * r, h = it.img.naturalHeight * r;
      ctx.drawImage(it.img, (width - w) / 2, (height - h) / 2, w, h);
      frames.push(ctx.getImageData(0, 0, width, height));
    }
    await nextFrame();
    const blob = encodeGif(frames, delay, loop);
    setOut({ blob, url: URL.createObjectURL(blob) });
    setBusy(0);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={out ? `GIF · ${width}×${height} · ${formatBytes(out.blob.size)}` : "Preview"} actions={out && <button className="btn-primary h-8 text-xs" onClick={() => downloadBlob(out.blob, "animation.gif")}><Download className="size-3.5" /> Download GIF</button>}>
        {out ? <img src={out.url} alt="Your GIF" className="checker mx-auto max-h-[30rem] max-w-full rounded-lg" /> : (
          <div className="grid h-64 place-items-center text-center text-sm text-muted">
            <div className="space-y-3">
              <p>{list.items.length} frame{list.items.length > 1 ? "s" : ""} ready.</p>
              <button className="btn-primary" onClick={make} disabled={!!busy}>{busy ? "Making GIF…" : "Make GIF"}</button>
            </div>
          </div>
        )}
      </Panel>
      <div className="space-y-4">
        <Panel title="Settings">
          <div className="space-y-3">
            {range("Frame time", delay, (v) => { setDelay(v); setOut(null); }, 50, 3000, 50, " ms")}
            {range("Width", width, (v) => { setWidth(v); setOut(null); }, 120, 1000, 20, "px")}
            <Segmented value={fit} onChange={(v) => { setFit(v); setOut(null); }} options={[{ value: "contain", label: "Fit whole image" }, { value: "cover", label: "Fill frame" }]} />
            <label className="flex items-center gap-2 text-sm">Background <input type="color" value={bg} onChange={(e) => { setBg(e.target.value); setOut(null); }} className="size-8 cursor-pointer rounded border border-border" /></label>
            <Toggle checked={loop} onChange={(v) => { setLoop(v); setOut(null); }} label="Loop forever" />
            {out && <button className="btn-secondary w-full" onClick={make} disabled={!!busy}>{busy ? "Making GIF…" : "Rebuild GIF"}</button>}
          </div>
        </Panel>
        <Panel title={`Frames (${list.items.length})`}><ImageList list={{ ...list, add: async (f) => { await list.add(f); setOut(null); }, move: (i, d) => { list.move(i, d); setOut(null); }, remove: (i) => { list.remove(i); setOut(null); } }} /></Panel>
        <div className="grid grid-cols-2 gap-2"><Stat label="Frames" value={list.items.length} /><Stat label="Length" value={`${((list.items.length * delay) / 1000).toFixed(1)}s`} /></div>
      </div>
    </div>
  );
}
