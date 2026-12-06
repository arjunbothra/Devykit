"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

type Pos = "tile" | "center" | "br" | "bl" | "tr" | "tl";
type Opts = { text: string; size: number; opacity: number; color: string; pos: Pos; angle: number };

function draw(canvas: HTMLCanvasElement, img: HTMLImageElement, o: Opts) {
  const W = img.naturalWidth, H = img.naturalHeight;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const fs = Math.max(8, (o.size / 100) * Math.min(W, H) * 0.25);
  ctx.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = o.color;
  ctx.globalAlpha = o.opacity / 100;
  ctx.shadowColor = "rgba(0,0,0,.25)";
  ctx.shadowBlur = fs * 0.08;
  const tw = ctx.measureText(o.text).width;
  const pad = fs * 0.6;
  if (o.pos === "tile") {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((o.angle * Math.PI) / 180);
    const stepX = tw + fs * 2.5, stepY = fs * 3;
    const R = Math.hypot(W, H);
    for (let y = -R; y < R; y += stepY) for (let x = -R + ((y / stepY) % 2 ? stepX / 2 : 0); x < R; x += stepX) ctx.fillText(o.text, x, y);
    ctx.restore();
  } else {
    const x = o.pos === "center" ? (W - tw) / 2 : o.pos.endsWith("l") ? pad : W - tw - pad;
    const y = o.pos === "center" ? H / 2 + fs / 3 : o.pos.startsWith("t") ? pad + fs * 0.8 : H - pad;
    if (o.pos === "center" && o.angle) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate((o.angle * Math.PI) / 180);
      ctx.fillText(o.text, -tw / 2, fs / 3);
      ctx.restore();
    } else ctx.fillText(o.text, x, y);
  }
  ctx.globalAlpha = 1;
}

export default function ImageWatermark() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [o, setO] = useState<Opts>({ text: "© DevyKit", size: 30, opacity: 35, color: "#ffffff", pos: "tile", angle: -30 });
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  const pick = async (f: File) => {
    setError("");
    try { setImg(await loadImage(f)); setFile(f); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  useEffect(() => { if (img && canvas.current) draw(canvas.current, img, o); }, [img, o]);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to watermark" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const save = async () => {
    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    downloadBlob(await canvasToBlob(canvas.current!, type, 0.92), `${baseName(file.name)}-watermarked.${type === "image/png" ? "png" : "jpg"}`);
  };
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setO((x) => ({ ...x, [k]: v }));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); }}><RotateCcw className="size-3.5" /> New</button>}>
        <canvas ref={canvas} className="mx-auto block max-h-[34rem] max-w-full rounded-xl" />
      </Panel>
      <div className="space-y-4">
        <Panel title="Watermark">
          <div className="space-y-4">
            <input className="input" value={o.text} onChange={(e) => set("text", e.target.value)} />
            <div className="flex items-center gap-2"><input type="color" value={o.color} onChange={(e) => set("color", e.target.value)} className="size-9 rounded-lg border border-border" /><span className="text-sm text-muted">Text color</span></div>
            {([["size", "Size", 5, 100, "%"], ["opacity", "Opacity", 5, 100, "%"], ["angle", "Angle", -90, 90, "°"]] as const).map(([k, label, min, max, unit]) => (
              <div key={k}>
                <div className="flex justify-between"><span className="label">{label}</span><span className="font-mono text-xs">{o[k]}{unit}</span></div>
                <input type="range" min={min} max={max} value={o[k]} onChange={(e) => set(k, +e.target.value)} className="w-full" />
              </div>
            ))}
            <div>
              <span className="label">Position</span>
              <Segmented value={o.pos} onChange={(v) => set("pos", v)} options={[{ value: "tile", label: "Tiled" }, { value: "center", label: "Center" }, { value: "br", label: "↘" }, { value: "bl", label: "↙" }, { value: "tr", label: "↗" }, { value: "tl", label: "↖" }]} />
            </div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={save}><Download className="size-4" /> Download</button>
      </div>
    </div>
  );
}
