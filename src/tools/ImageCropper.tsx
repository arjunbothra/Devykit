"use client";
/* eslint-disable @next/next/no-img-element -- local blob preview */

import { useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";
import { cn } from "@/lib/utils";

type Rect = { x: number; y: number; w: number; h: number };
type Drag = { mode: "move" | "nw" | "ne" | "sw" | "se"; startX: number; startY: number; rect: Rect; scale: number };

const RATIOS: [string, number | null][] = [["Free", null], ["1:1", 1], ["4:3", 4 / 3], ["3:2", 3 / 2], ["16:9", 16 / 9], ["9:16", 9 / 16], ["4:5", 4 / 5]];

function fitRatio(img: HTMLImageElement, ratio: number | null): Rect {
  const W = img.naturalWidth, H = img.naturalHeight;
  if (!ratio) return { x: Math.round(W * 0.1), y: Math.round(H * 0.1), w: Math.round(W * 0.8), h: Math.round(H * 0.8) };
  let w = W * 0.9, h = w / ratio;
  if (h > H * 0.9) { h = H * 0.9; w = h * ratio; }
  return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) };
}

export default function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [ratio, setRatio] = useState<number | null>(null);
  const [error, setError] = useState("");
  const drag = useRef<Drag | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const pick = async (f: File) => {
    setError("");
    try {
      const i = await loadImage(f);
      setImg(i);
      setFile(f);
      setRect(fitRatio(i, ratio));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  usePendingFile(pick);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to crop" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const W = img.naturalWidth, H = img.naturalHeight;
  const clamp = (r: Rect): Rect => {
    const w = Math.max(10, Math.min(r.w, W)), h = Math.max(10, Math.min(r.h, H));
    return { x: Math.round(Math.min(Math.max(0, r.x), W - w)), y: Math.round(Math.min(Math.max(0, r.y), H - h)), w: Math.round(w), h: Math.round(h) };
  };

  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    const mode = e.currentTarget.dataset.mode as Drag["mode"];
    e.preventDefault();
    e.stopPropagation();
    const scale = W / box.current!.getBoundingClientRect().width;
    drag.current = { mode, startX: e.clientX, startY: e.clientY, rect, scale };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) * d.scale, dy = (e.clientY - d.startY) * d.scale;
    const r = { ...d.rect };
    if (d.mode === "move") { r.x += dx; r.y += dy; return setRect(clamp(r)); }
    const left = d.mode.includes("w"), top = d.mode.includes("n");
    let w = d.rect.w + (left ? -dx : dx), h = d.rect.h + (top ? -dy : dy);
    if (ratio) { if (Math.abs(dx) > Math.abs(dy)) h = w / ratio; else w = h * ratio; }
    // Keep the opposite corner anchored.
    w = Math.max(10, Math.min(w, left ? d.rect.x + d.rect.w : W - d.rect.x));
    h = Math.max(10, Math.min(h, top ? d.rect.y + d.rect.h : H - d.rect.y));
    if (ratio) { if (w / h > ratio) w = h * ratio; else h = w / ratio; }
    setRect({ x: Math.round(left ? d.rect.x + d.rect.w - w : d.rect.x), y: Math.round(top ? d.rect.y + d.rect.h - h : d.rect.y), w: Math.round(w), h: Math.round(h) });
  };
  const onUp = () => (drag.current = null);

  const save = async () => {
    const c = document.createElement("canvas");
    c.width = rect.w;
    c.height = rect.h;
    c.getContext("2d")!.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    const type = ["image/png", "image/jpeg", "image/webp"].includes(file.type) ? file.type : "image/png";
    downloadBlob(await canvasToBlob(c, type, 0.95), `${baseName(file.name)}-cropped.${type.split("/")[1].replace("jpeg", "jpg")}`);
  };

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const handles: Drag["mode"][] = ["nw", "ne", "sw", "se"];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); }}><RotateCcw className="size-3.5" /> New image</button>}>
        <div className="checker grid place-items-center rounded-xl border border-border p-3">
          <div ref={box} className="relative max-w-full touch-none select-none" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <img src={img.src} alt="" className="block max-h-[34rem] max-w-full" draggable={false} />
            {/* dimmed outside area */}
            <div className="pointer-events-none absolute inset-0 bg-black/50" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0,${pct(rect.x, W)} ${pct(rect.y, H)},${pct(rect.x, W)} ${pct(rect.y + rect.h, H)},${pct(rect.x + rect.w, W)} ${pct(rect.y + rect.h, H)},${pct(rect.x + rect.w, W)} ${pct(rect.y, H)},${pct(rect.x, W)} ${pct(rect.y, H)})` }} />
            <div
              className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]"
              style={{ left: pct(rect.x, W), top: pct(rect.y, H), width: pct(rect.w, W), height: pct(rect.h, H) }}
              data-mode="move"
              onPointerDown={onDown}
            >
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/25" />)}
              </div>
              {handles.map((h) => (
                <span
                  key={h}
                  data-mode={h}
                  onPointerDown={onDown}
                  className={cn("absolute size-4 rounded-full border-2 border-white bg-accent", h.includes("n") ? "-top-2" : "-bottom-2", h.includes("w") ? "-left-2" : "-right-2", h === "nw" || h === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize")}
                />
              ))}
            </div>
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Aspect ratio">
          <div className="grid grid-cols-4 gap-1.5">
            {RATIOS.map(([label, r]) => (
              <button key={label} onClick={() => { setRatio(r); setRect(fitRatio(img, r)); }} className={cn("rounded-lg border px-2 py-1.5 text-xs transition", ratio === r ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}>{label}</button>
            ))}
          </div>
        </Panel>
        <Panel title="Crop area (px)">
          <div className="grid grid-cols-2 gap-2">
            {(["x", "y", "w", "h"] as const).map((k) => (
              <label key={k}>
                <span className="label">{{ x: "X", y: "Y", w: "Width", h: "Height" }[k]}</span>
                <input type="number" className="input font-mono" value={rect[k]} onChange={(e) => {
                  const v = +e.target.value || 0;
                  const r = { ...rect, [k]: v };
                  if (ratio && k === "w") r.h = Math.round(v / ratio);
                  if (ratio && k === "h") r.w = Math.round(v * ratio);
                  setRect(clamp(r));
                }} />
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Original {W} × {H}</p>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={save}><Download className="size-4" /> Download {rect.w} × {rect.h}</button>
      </div>
    </div>
  );
}
