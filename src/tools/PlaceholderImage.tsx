"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { canvasToBlob, downloadBlob } from "@/lib/utils";
import { Panel, Segmented } from "./shared";
import { cn } from "@/lib/utils";

const SIZES = [[1200, 630, "OG"], [1920, 1080, "HD"], [1080, 1080, "Square"], [1080, 1920, "Story"], [800, 600, "4:3"], [300, 250, "Ad"], [728, 90, "Banner"], [150, 150, "Avatar"]] as const;

export default function PlaceholderImage() {
  const [w, setW] = useState(1200);
  const [h, setH] = useState(630);
  const [bg, setBg] = useState("#e4e4e7");
  const [fg, setFg] = useState("#71717a");
  const [label, setLabel] = useState("");
  const [format, setFormat] = useState<"png" | "jpeg" | "webp" | "svg">("png");
  const canvas = useRef<HTMLCanvasElement>(null);

  const text = label || `${w} × ${h}`;
  const fs = Math.max(10, Math.min(w, h) / 8, Math.min(w / text.length * 1.4, h / 2) * 0.5);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" fill="${fg}" font-family="system-ui,sans-serif" font-weight="600" font-size="${Math.round(fs)}" text-anchor="middle" dominant-baseline="central">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></svg>`;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `600 ${fs}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2);
  }, [w, h, bg, fg, text, fs]);

  const download = async () => {
    if (format === "svg") return downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `placeholder-${w}x${h}.svg`);
    downloadBlob(await canvasToBlob(canvas.current!, `image/${format}`, 0.9), `placeholder-${w}x${h}.${format === "jpeg" ? "jpg" : format}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Preview">
        <div className="checker grid min-h-72 place-items-center rounded-xl border border-border p-4">
          <canvas ref={canvas} className="max-h-[28rem] max-w-full shadow-sm" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SIZES.map(([sw, sh, n]) => (
            <button key={n} onClick={() => { setW(sw); setH(sh); }} className={cn("rounded-full border px-3 py-1 text-xs transition", w === sw && h === sh ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}>{n} <span className="font-mono opacity-70">{sw}×{sh}</span></button>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Settings">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label><span className="label">Width</span><input type="number" className="input font-mono" value={w} onChange={(e) => setW(Math.max(1, Math.min(4000, +e.target.value || 1)))} /></label>
              <label><span className="label">Height</span><input type="number" className="input font-mono" value={h} onChange={(e) => setH(Math.max(1, Math.min(4000, +e.target.value || 1)))} /></label>
            </div>
            <label className="block"><span className="label">Label (optional)</span><input className="input" placeholder={`${w} × ${h}`} value={label} onChange={(e) => setLabel(e.target.value)} /></label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-9 rounded-lg border border-border" />Background</label>
              <label className="flex items-center gap-2 text-sm"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="size-9 rounded-lg border border-border" />Text</label>
            </div>
            <Segmented value={format} onChange={setFormat} options={[{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }, { value: "webp", label: "WebP" }, { value: "svg", label: "SVG" }]} />
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={download}><Download className="size-4" /> Download</button>
        <div className="card flex items-center gap-2 p-3">
          <code className="flex-1 truncate font-mono text-xs text-muted">data:image/svg+xml,…</code>
          <CopyButton value={`data:image/svg+xml,${encodeURIComponent(svg)}`} label="Copy data URL" />
        </div>
      </div>
    </div>
  );
}
