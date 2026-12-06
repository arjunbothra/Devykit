"use client";
/* eslint-disable @next/next/no-img-element -- local blob preview */

import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

type F = { brightness: number; contrast: number; saturate: number; hue: number; blur: number; grayscale: number; sepia: number; invert: number };
const DEFAULT: F = { brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, grayscale: 0, sepia: 0, invert: 0 };
const SLIDERS: { key: keyof F; label: string; min: number; max: number; unit: string }[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%" },
  { key: "saturate", label: "Saturation", min: 0, max: 300, unit: "%" },
  { key: "hue", label: "Hue rotate", min: -180, max: 180, unit: "°" },
  { key: "blur", label: "Blur", min: 0, max: 20, unit: "px" },
  { key: "grayscale", label: "Grayscale", min: 0, max: 100, unit: "%" },
  { key: "sepia", label: "Sepia", min: 0, max: 100, unit: "%" },
  { key: "invert", label: "Invert", min: 0, max: 100, unit: "%" },
];
const PRESETS: [string, Partial<F>][] = [
  ["Original", {}], ["Mono", { grayscale: 100, contrast: 110 }], ["Vintage", { sepia: 60, contrast: 90, brightness: 105, saturate: 80 }],
  ["Vivid", { saturate: 160, contrast: 115 }], ["Fade", { contrast: 80, brightness: 110, saturate: 70 }], ["Noir", { grayscale: 100, contrast: 160, brightness: 90 }],
  ["Cool", { hue: -15, saturate: 110 }], ["Warm", { sepia: 25, saturate: 120, hue: -5 }],
];

const css = (f: F, scale = 1) => `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturate}%) hue-rotate(${f.hue}deg) blur(${f.blur * scale}px) grayscale(${f.grayscale}%) sepia(${f.sepia}%) invert(${f.invert}%)`;

export default function ImageFilters() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [f, setF] = useState<F>(DEFAULT);
  const [error, setError] = useState("");
  const [compare, setCompare] = useState(false);

  const pick = async (file: File) => {
    setError("");
    try { setImg(await loadImage(file)); setFile(file); setF(DEFAULT); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(x) => pick(x[0])} title="Drop an image to edit" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const save = async () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d")!;
    // Preview blur is in screen pixels; scale it to the full-size image.
    const shown = Math.min(1, 800 / img.naturalWidth);
    ctx.filter = css(f, 1 / shown);
    ctx.drawImage(img, 0, 0);
    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    downloadBlob(await canvasToBlob(c, type, 0.92), `${baseName(file.name)}-edited.${type === "image/png" ? "png" : "jpg"}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<><button className="btn-ghost h-8 text-xs" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}>Hold to compare</button><button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); }}><RotateCcw className="size-3.5" /> New</button></>}>
        <div className="checker grid place-items-center overflow-hidden rounded-xl border border-border">
          <img src={img.src} alt="" className="max-h-[34rem] max-w-full" style={{ filter: compare ? "none" : css(f) }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.map(([n, p]) => <button key={n} onClick={() => setF({ ...DEFAULT, ...p })} className="rounded-full border border-border px-3 py-1 text-xs text-muted hover:text-fg">{n}</button>)}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Adjust" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setF(DEFAULT)}>Reset</button>}>
          <div className="space-y-3">
            {SLIDERS.map((s) => (
              <div key={s.key}>
                <div className="flex justify-between"><span className="label">{s.label}</span><span className="font-mono text-xs">{f[s.key]}{s.unit}</span></div>
                <input type="range" min={s.min} max={s.max} value={f[s.key]} onChange={(e) => setF({ ...f, [s.key]: +e.target.value })} onDoubleClick={() => setF({ ...f, [s.key]: DEFAULT[s.key] })} className="w-full" />
              </div>
            ))}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={save}><Download className="size-4" /> Download</button>
      </div>
    </div>
  );
}
