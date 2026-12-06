"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { zipSync } from "fflate";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

const PNGS = [
  { name: "favicon-16x16.png", size: 16 },
  { name: "favicon-32x32.png", size: 32 },
  { name: "apple-touch-icon.png", size: 180 },
  { name: "android-chrome-192x192.png", size: 192 },
  { name: "android-chrome-512x512.png", size: 512 },
];
const ICO_SIZES = [16, 32, 48];

async function render(img: HTMLImageElement, size: number, padding: number, bg: string | null, radius: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, (radius / 100) * size * 0.5);
    ctx.fill();
    ctx.clip();
  }
  const inner = size * (1 - padding / 100);
  const s = Math.min(inner / img.naturalWidth, inner / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  return new Uint8Array(await (await canvasToBlob(c, "image/png")).arrayBuffer());
}

/** Pack PNG images into a .ico container (PNG-compressed entries, supported everywhere modern). */
function buildIco(images: { size: number; data: Uint8Array }[]) {
  const header = 6 + 16 * images.length;
  const total = header + images.reduce((s, i) => s + i.data.length, 0);
  const buf = new Uint8Array(total);
  const v = new DataView(buf.buffer);
  v.setUint16(2, 1, true);
  v.setUint16(4, images.length, true);
  let offset = header;
  images.forEach((img, i) => {
    const e = 6 + i * 16;
    buf[e] = img.size >= 256 ? 0 : img.size;
    buf[e + 1] = img.size >= 256 ? 0 : img.size;
    v.setUint16(e + 4, 1, true);
    v.setUint16(e + 6, 32, true);
    v.setUint32(e + 8, img.data.length, true);
    v.setUint32(e + 12, offset, true);
    buf.set(img.data, offset);
    offset += img.data.length;
  });
  return buf;
}

const SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

export default function FaviconGenerator() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [padding, setPadding] = useState(10);
  const [useBg, setUseBg] = useState(false);
  const [bg, setBg] = useState("#6d5efc");
  const [radius, setRadius] = useState(40);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try { setImg(await loadImage(f)); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  useEffect(() => {
    if (!img) return;
    let cancelled = false;
    const urls: string[] = [];
    (async () => {
      for (const s of [16, 32, 180]) {
        const data = await render(img, s, padding, useBg ? bg : null, radius);
        urls.push(URL.createObjectURL(new Blob([data as BlobPart], { type: "image/png" })));
      }
      if (!cancelled) setPreviews((old) => { old.forEach(URL.revokeObjectURL); return urls; });
    })();
    return () => { cancelled = true; };
  }, [img, padding, useBg, bg, radius]);

  const download = async () => {
    if (!img) return;
    setBusy(true);
    const files: Record<string, Uint8Array> = {};
    const b = useBg ? bg : null;
    for (const p of PNGS) files[p.name] = await render(img, p.size, padding, b, radius);
    files["favicon.ico"] = buildIco(await Promise.all(ICO_SIZES.map(async (size) => ({ size, data: await render(img, size, padding, b, radius) }))));
    files["site.webmanifest"] = new TextEncoder().encode(JSON.stringify({ name: "", short_name: "", icons: [{ src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" }, { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" }], theme_color: b ?? "#ffffff", background_color: "#ffffff", display: "standalone" }, null, 2));
    downloadBlob(new Blob([zipSync(files) as BlobPart], { type: "application/zip" }), "favicons.zip");
    setBusy(false);
  };

  if (!img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop a square logo (512×512 or larger works best)" hint="PNG or SVG with transparency gives the cleanest result" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Panel title="Preview" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setImg(null)}>New image</button>}>
          <div className="flex flex-wrap items-end gap-8">
            {previews.map((u, i) => (
              <figure key={u} className="text-center">
                <img src={u} alt="" className="checker mx-auto rounded" style={{ width: [16, 32, 90][i], height: [16, 32, 90][i], imageRendering: i < 2 ? "pixelated" : "auto" }} />
                <figcaption className="mt-2 font-mono text-[11px] text-muted">{[16, 32, 180][i]}px</figcaption>
              </figure>
            ))}
            {previews[1] && (
              <div className="flex items-center gap-2 rounded-t-lg border border-b-0 border-border bg-surface-2 px-3 py-2 text-xs">
                <img src={previews[1]} alt="" className="size-4" /> Your site · Home <span className="ml-4 text-muted">×</span>
              </div>
            )}
          </div>
        </Panel>
        <Panel title="HTML for your <head>" actions={<CopyButton value={SNIPPET} iconOnly />}>
          <pre className="overflow-auto font-mono text-xs leading-relaxed">{SNIPPET}</pre>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Style">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between"><span className="label">Padding</span><span className="font-mono text-xs">{padding}%</span></div>
              <input type="range" min={0} max={40} value={padding} onChange={(e) => setPadding(+e.target.value)} className="w-full" />
            </div>
            <label className="flex items-center justify-between text-sm">Background
              <input type="checkbox" checked={useBg} onChange={(e) => setUseBg(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            </label>
            {useBg && (
              <>
                <div className="flex items-center gap-2"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-9 rounded-lg border border-border" /><input className="input font-mono" value={bg} onChange={(e) => setBg(e.target.value)} /></div>
                <div>
                  <div className="flex justify-between"><span className="label">Corner roundness</span><span className="font-mono text-xs">{radius}%</span></div>
                  <input type="range" min={0} max={100} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full" />
                </div>
              </>
            )}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={download}><Download className="size-4" /> {busy ? "Building…" : "Download favicon pack (.zip)"}</button>
        <p className="text-xs text-muted">Includes favicon.ico (16, 32, 48), PNGs for browsers, Apple and Android, and a web manifest.</p>
      </div>
    </div>
  );
}
