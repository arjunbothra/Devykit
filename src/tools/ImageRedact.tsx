"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Undo2 } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

type Mode = "pixelate" | "blur" | "black";
type Box = { x: number; y: number; w: number; h: number; mode: Mode; strength: number };

function render(c: HTMLCanvasElement, img: HTMLImageElement, boxes: Box[], draft: Box | null) {
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  for (const b of [...boxes, ...(draft ? [draft] : [])]) {
    const x = Math.round(Math.min(b.x, b.x + b.w)), y = Math.round(Math.min(b.y, b.y + b.h));
    const w = Math.round(Math.abs(b.w)), h = Math.round(Math.abs(b.h));
    if (w < 2 || h < 2) continue;
    if (b.mode === "black") { ctx.fillStyle = "#000"; ctx.fillRect(x, y, w, h); continue; }
    if (b.mode === "pixelate") {
      // Downscale then upscale with smoothing off; sampled from the original so it can't be reversed.
      const cell = Math.max(4, Math.round((b.strength / 100) * Math.max(w, h) * 0.25));
      const tw = Math.max(1, Math.round(w / cell)), th = Math.max(1, Math.round(h / cell));
      const t = document.createElement("canvas");
      t.width = tw; t.height = th;
      t.getContext("2d")!.drawImage(img, x, y, w, h, 0, 0, tw, th);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(t, 0, 0, tw, th, x, y, w, h);
      ctx.imageSmoothingEnabled = true;
    } else {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.filter = `blur(${Math.max(4, (b.strength / 100) * Math.max(w, h) * 0.15)}px)`;
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
  }
  if (draft) { ctx.strokeStyle = "#6d5efc"; ctx.lineWidth = Math.max(2, img.naturalWidth / 400); ctx.setLineDash([8, 6]); ctx.strokeRect(draft.x, draft.y, draft.w, draft.h); ctx.setLineDash([]); }
}

export default function ImageRedact() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [draft, setDraft] = useState<Box | null>(null);
  const [mode, setMode] = useState<Mode>("pixelate");
  const [strength, setStrength] = useState(50);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const pick = async (f: File) => {
    setError("");
    try { setImg(await loadImage(f)); setFile(f); setBoxes([]); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  useEffect(() => { if (img && canvas.current) render(canvas.current, img, boxes, draft); }, [img, boxes, draft]);

  if (!img || !file) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to redact" hint="Hide faces, names, addresses or numbers before sharing" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const toImg = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * img.naturalWidth, y: ((e.clientY - r.top) / r.height) * img.naturalHeight };
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title="Drag over anything you want to hide" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setImg(null); setFile(null); }}>New image</button>}>
        <canvas
          ref={canvas}
          className="mx-auto max-h-[36rem] max-w-full cursor-crosshair touch-none rounded-lg"
          onPointerDown={(e) => { try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ } start.current = toImg(e); }}
          onPointerMove={(e) => { if (!start.current) return; const p = toImg(e); setDraft({ x: start.current.x, y: start.current.y, w: p.x - start.current.x, h: p.y - start.current.y, mode, strength }); }}
          onPointerUp={() => { if (draft && Math.abs(draft.w) > 4 && Math.abs(draft.h) > 4) setBoxes((b) => [...b, draft]); setDraft(null); start.current = null; }}
        />
      </Panel>
      <div className="space-y-4">
        <Panel title="Effect">
          <div className="space-y-4">
            <Segmented value={mode} onChange={setMode} options={[{ value: "pixelate", label: "Pixelate" }, { value: "blur", label: "Blur" }, { value: "black", label: "Black box" }]} />
            {mode !== "black" && <div><div className="flex justify-between"><span className="label">Strength</span><span className="font-mono text-xs">{strength}</span></div><input type="range" min={10} max={100} value={strength} onChange={(e) => setStrength(+e.target.value)} className="w-full" /></div>}
            <div className="flex gap-2">
              <button className="btn-secondary flex-1" disabled={!boxes.length} onClick={() => setBoxes((b) => b.slice(0, -1))}><Undo2 className="size-4" /> Undo</button>
              <button className="btn-ghost flex-1" disabled={!boxes.length} onClick={() => setBoxes([])}>Clear all</button>
            </div>
            <p className="text-xs text-muted">{boxes.length} area{boxes.length === 1 ? "" : "s"} hidden. For text like passwords or ID numbers, black boxes are the safest choice.</p>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!boxes.length} onClick={async () => downloadBlob(await canvasToBlob(canvas.current!, file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.92), `${baseName(file.name)}-redacted.${file.type === "image/jpeg" ? "jpg" : "png"}`)}>
          <Download className="size-4" /> Download redacted image
        </button>
      </div>
    </div>
  );
}
