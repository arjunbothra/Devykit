"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { zipSync } from "fflate";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { toHex, rgbToHsl, readableOn } from "@/lib/color";
import { baseName, canvasToBlob, cn, downloadBlob, formatBytes, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

function useImage() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState("");
  const pick = async (f: File) => { setError(""); try { setImg(await loadImage(f)); setFile(f); } catch (e) { setError((e as Error).message); } };
  usePendingFile(pick);
  const drop = (title: string, hint?: string) => <div className="space-y-3"><FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title={title} hint={hint} /><ErrorNote>{error}</ErrorNote></div>;
  return { file, img, drop, reset: () => { setFile(null); setImg(null); } };
}

// ---------------- Image → Base64 ----------------
export function ImageToBase64() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState("");
  const [fmt, setFmt] = useState<"uri" | "raw" | "css" | "html" | "md">("uri");
  const read = (f: File) => { setFile(f); const r = new FileReader(); r.onload = () => setData(String(r.result)); r.readAsDataURL(f); };
  usePendingFile(read);

  if (!file) return <FileDrop accept="image/*" onFiles={(f) => read(f[0])} title="Drop an image to encode" hint="Small icons and logos work best; base64 is ~33% bigger than the file" />;
  const raw = data.replace(/^data:[^,]+,/, "");
  const out = { uri: data, raw, css: `background-image: url("${data}");`, html: `<img src="${data}" alt="" />`, md: `![image](${data})` }[fmt];

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Image" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setData(""); }}>Another</button>}>
        {data && <img src={data} alt="" className="checker mx-auto max-h-56 rounded-lg" />}
        <p className="mt-3 truncate text-sm">{file.name}</p>
        <p className="text-xs text-muted">{formatBytes(file.size)} → {formatBytes(out.length)} as text</p>
      </Panel>
      <Panel title={<Segmented value={fmt} onChange={setFmt} options={[{ value: "uri", label: "Data URI" }, { value: "raw", label: "Base64" }, { value: "css", label: "CSS" }, { value: "html", label: "<img>" }, { value: "md", label: "Markdown" }]} />} actions={<CopyButton value={out} iconOnly />}>
        <textarea readOnly className="textarea h-80 resize-none break-all font-mono text-[11px]" value={out} />
        {out.length > 100_000 && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">That’s a lot of text. Embedding images this large slows pages down; link to the file instead.</p>}
      </Panel>
    </div>
  );
}

// ---------------- Image colour picker ----------------
export function ImageColorPicker() {
  const im = useImage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lens = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ x: number; y: number; hex: string } | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !im.img) return;
    c.width = im.img.naturalWidth; c.height = im.img.naturalHeight;
    c.getContext("2d", { willReadFrequently: true })!.drawImage(im.img, 0, 0);
  }, [im.img]);

  if (!im.img || !im.file) return im.drop("Drop an image to pick colours from");

  const at = (e: React.MouseEvent) => {
    const c = canvas.current!, r = c.getBoundingClientRect();
    const x = Math.min(c.width - 1, Math.floor(((e.clientX - r.left) / r.width) * c.width)), y = Math.min(c.height - 1, Math.floor(((e.clientY - r.top) / r.height) * c.height));
    const [R, G, B] = c.getContext("2d", { willReadFrequently: true })!.getImageData(x, y, 1, 1).data;
    // Magnified loupe around the cursor
    const l = lens.current;
    if (l) {
      const lc = l.getContext("2d")!; l.width = l.height = 110; lc.imageSmoothingEnabled = false;
      lc.clearRect(0, 0, 110, 110); lc.drawImage(c, x - 5, y - 5, 11, 11, 0, 0, 110, 110);
      lc.strokeStyle = "#fff"; lc.lineWidth = 2; lc.strokeRect(50, 50, 10, 10);
    }
    return { x, y, hex: toHex([R, G, B]) };
  };
  const show = hover?.hex ?? picked[0];
  const rgb = show ? [1, 3, 5].map((i) => parseInt(show.slice(i, i + 2), 16)) as [number, number, number] : null;
  const hsl = rgb ? rgbToHsl(rgb) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title="Hover to preview · click to pick" actions={<button className="btn-ghost h-8 text-xs" onClick={im.reset}>Another image</button>}>
        <canvas ref={canvas} className="mx-auto max-h-[34rem] max-w-full cursor-crosshair rounded-lg" onPointerMove={(e) => setHover(at(e))} onPointerLeave={() => setHover(null)} onClick={(e) => { const h = at(e).hex; setPicked((p) => [h, ...p.filter((x) => x !== h)].slice(0, 16)); }} />
      </Panel>
      <div className="space-y-4">
        <Panel title="Colour">
          <div className="flex gap-3">
            <canvas ref={lens} className={cn("size-[110px] rounded-lg border border-border", !hover && "opacity-0")} style={{ imageRendering: "pixelated" }} />
            <div className="flex-1 rounded-lg" style={{ background: show ?? "transparent" }} />
          </div>
          {show && rgb && hsl && (
            <div className="mt-3 space-y-1.5 font-mono text-sm">
              {[show.toUpperCase(), `rgb(${rgb.join(", ")})`, `hsl(${Math.round(hsl[0])}, ${Math.round(hsl[1])}%, ${Math.round(hsl[2])}%)`].map((v) => <div key={v} className="flex items-center justify-between rounded-lg bg-surface-2/60 px-3 py-1.5"><span>{v}</span><CopyButton value={v} iconOnly /></div>)}
            </div>
          )}
        </Panel>
        <Panel title="Picked" actions={picked.length ? <CopyButton value={picked.join(", ")} iconOnly /> : undefined}>
          {!picked.length ? <p className="text-sm text-muted">Click the image to collect colours.</p> : (
            <div className="grid grid-cols-4 gap-2">
              {picked.map((c) => <button key={c} onClick={() => navigator.clipboard?.writeText(c)} title={`Copy ${c}`} className="grid h-12 place-items-end rounded-lg p-1 font-mono text-[9px]" style={{ background: c, color: readableOn([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]) }}>{c}</button>)}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Grid splitter ----------------
export function ImageGridSplitter() {
  const im = useImage();
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(3);
  const [square, setSquare] = useState(true);
  const [busy, setBusy] = useState(false);

  if (!im.img || !im.file) return im.drop("Drop an image to split into a grid", "Great for Instagram grid posts and carousels");
  const img = im.img;
  // Optionally centre-crop so every tile is square.
  const tile = square ? Math.min(img.naturalWidth / cols, img.naturalHeight / rows) : 0;
  const tw = square ? tile : img.naturalWidth / cols, th = square ? tile : img.naturalHeight / rows;
  const ox = (img.naturalWidth - tw * cols) / 2, oy = (img.naturalHeight - th * rows) / 2;

  const tiles = async () => {
    setBusy(true);
    const files: Record<string, Uint8Array> = {};
    let n = 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cv = document.createElement("canvas");
      cv.width = Math.round(tw); cv.height = Math.round(th);
      cv.getContext("2d")!.drawImage(img, ox + c * tw, oy + r * th, tw, th, 0, 0, cv.width, cv.height);
      files[`${baseName(im.file!.name)}-${String(n++).padStart(2, "0")}-r${r + 1}c${c + 1}.jpg`] = new Uint8Array(await (await canvasToBlob(cv, "image/jpeg", 0.92)).arrayBuffer());
    }
    downloadBlob(new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), `${baseName(im.file!.name)}-grid.zip`);
    setBusy(false);
  };
  const ar = (tw * cols) / (th * rows);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={`${cols * rows} tiles · ${Math.round(tw)}×${Math.round(th)}px each`} actions={<button className="btn-ghost h-8 text-xs" onClick={im.reset}>Another image</button>}>
        <div className="relative mx-auto max-h-[32rem] overflow-hidden rounded-lg" style={{ aspectRatio: ar, maxWidth: `min(100%, ${32 * ar}rem)` }}>
          <img src={img.src} alt="" className="absolute max-w-none" style={{ width: `${(img.naturalWidth / (tw * cols)) * 100}%`, left: `${(-ox / (tw * cols)) * 100}%`, top: `${(-oy / (th * rows)) * 100}%` }} />
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
            {Array.from({ length: cols * rows }, (_, i) => <div key={i} className="grid place-items-center border border-white/70"><span className="rounded bg-black/55 px-1.5 font-mono text-[10px] text-white">{i + 1}</span></div>)}
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Grid">
          <div className="space-y-4">
            <div><span className="label">Columns</span><Segmented value={String(cols)} onChange={(v) => setCols(+v)} options={["1", "2", "3", "4", "5"].map((x) => ({ value: x, label: x }))} /></div>
            <div><span className="label">Rows</span><Segmented value={String(rows)} onChange={(v) => setRows(+v)} options={["1", "2", "3", "4", "5"].map((x) => ({ value: x, label: x }))} /></div>
            <div><span className="label">Tile shape</span><Segmented value={square ? "sq" : "free"} onChange={(v) => setSquare(v === "sq")} options={[{ value: "sq", label: "Square (crop)" }, { value: "free", label: "Keep whole image" }]} /></div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={tiles}><Download className="size-4" /> {busy ? "Slicing…" : `Download ${cols * rows} tiles (ZIP)`}</button>
        <p className="text-xs text-muted">Tiles are numbered left-to-right, top-to-bottom. On Instagram, post them in reverse order so the grid lines up.</p>
      </div>
    </div>
  );
}
