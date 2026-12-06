"use client";

import { useState } from "react";
import { Download, X } from "lucide-react";
import { zipSync } from "fflate";
import { FileDrop } from "@/components/FileDrop";
import { PreviewThumb } from "@/components/preview/FilePreview";
import { baseName, downloadBlob, formatBytes, loadImage, renderImage } from "@/lib/utils";
import { Panel, Segmented, usePendingFile } from "./shared";

type Fmt = "keep" | "image/jpeg" | "image/webp" | "image/png";
type Item = { id: string; file: File; out?: Blob; error?: string };
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png" };

export default function BatchImage() {
  const [items, setItems] = useState<Item[]>([]);
  const [maxW, setMaxW] = useState(1920);
  const [maxH, setMaxH] = useState(1920);
  const [fmt, setFmt] = useState<Fmt>("image/webp");
  const [quality, setQuality] = useState(0.82);
  const [rename, setRename] = useState("{name}");
  const [progress, setProgress] = useState<number | null>(null);

  const add = (files: File[]) => setItems((c) => [...c, ...files.filter((f) => f.type.startsWith("image/")).map((file) => ({ id: crypto.randomUUID(), file }))]);
  usePendingFile((f) => add([f]));

  const outName = (it: Item, i: number, type: string) => `${rename.replace(/\{name\}/g, baseName(it.file.name)).replace(/\{n\}/g, String(i + 1).padStart(3, "0")) || baseName(it.file.name)}.${EXT[type] ?? "png"}`;

  const run = async () => {
    const done: Item[] = [];
    setProgress(0);
    for (const [i, it] of items.entries()) {
      try {
        const img = await loadImage(it.file);
        const s = Math.min(1, maxW / img.naturalWidth || 1, maxH / img.naturalHeight || 1);
        const type = fmt === "keep" ? (EXT[it.file.type] ? it.file.type : "image/png") : fmt;
        const out = await renderImage(img, img.naturalWidth * s, img.naturalHeight * s, type, type === "image/png" ? undefined : quality);
        URL.revokeObjectURL(img.src);
        done.push({ ...it, out, error: undefined });
      } catch (e) {
        done.push({ ...it, out: undefined, error: (e as Error).message });
      }
      setProgress((i + 1) / items.length);
    }
    setItems(done);
    const files: Record<string, Uint8Array> = {};
    const used = new Set<string>();
    for (const [i, it] of done.entries()) {
      if (!it.out) continue;
      let name = outName(it, i, it.out.type);
      while (used.has(name)) name = name.replace(/(\.\w+)$/, `-${i + 1}$1`);
      used.add(name);
      files[name] = new Uint8Array(await it.out.arrayBuffer());
    }
    downloadBlob(new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), "images.zip");
    setProgress(null);
  };

  const before = items.reduce((s, i) => s + i.file.size, 0);
  const after = items.reduce((s, i) => s + (i.out?.size ?? 0), 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <FileDrop accept="image/*" multiple onFiles={add} compact={items.length > 0} title={items.length ? "Add more images" : "Drop a batch of images"} hint="Dozens at once is fine · everything stays on your device" />
        {items.length > 0 && (
          <Panel title={`${items.length} images · ${formatBytes(before)}${after ? ` → ${formatBytes(after)}` : ""}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setItems([])}>Clear</button>}>
            <ul className="max-h-[28rem] divide-y divide-border overflow-auto">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-1.5 text-sm">
                  <PreviewThumb file={it.file} className="size-10" />
                  <span className="min-w-0 flex-1 truncate">{it.file.name}</span>
                  <span className="font-mono text-xs text-muted">{formatBytes(it.file.size)}{it.out ? ` → ${formatBytes(it.out.size)}` : ""}</span>
                  {it.error && <span className="text-xs text-danger">{it.error}</span>}
                  <button className="btn-ghost size-7 px-0" onClick={() => setItems((c) => c.filter((x) => x.id !== it.id))} aria-label="Remove"><X className="size-3.5" /></button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      <div className="space-y-4">
        <Panel title="Settings">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <label><span className="label">Max width</span><input type="number" className="input font-mono" value={maxW} onChange={(e) => setMaxW(Math.max(1, +e.target.value || 1))} /></label>
              <label><span className="label">Max height</span><input type="number" className="input font-mono" value={maxH} onChange={(e) => setMaxH(Math.max(1, +e.target.value || 1))} /></label>
            </div>
            <div><span className="label">Format</span><Segmented value={fmt} onChange={setFmt} options={[{ value: "keep", label: "Keep" }, { value: "image/jpeg", label: "JPG" }, { value: "image/webp", label: "WebP" }, { value: "image/png", label: "PNG" }]} /></div>
            {fmt !== "image/png" && (
              <div><div className="flex justify-between"><span className="label">Quality</span><span className="font-mono text-xs">{Math.round(quality * 100)}%</span></div><input type="range" min={0.3} max={1} step={0.01} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full" /></div>
            )}
            <label className="block"><span className="label">File names · use {"{name}"} and {"{n}"}</span><input className="input font-mono" value={rename} onChange={(e) => setRename(e.target.value)} /></label>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!items.length || progress !== null} onClick={run}>
          <Download className="size-4" /> {progress !== null ? `Processing ${Math.round(progress * 100)}%` : `Process ${items.length || ""} and download ZIP`}
        </button>
        <p className="text-xs text-muted">Images are only ever scaled down, never up. Metadata like GPS is removed in the process.</p>
      </div>
    </div>
  );
}
