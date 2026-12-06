"use client";

import { useState } from "react";
import { ArrowRight, Download, X } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob, formatBytes, loadImage, renderImage } from "@/lib/utils";
import { Panel, Segmented, usePendingFile } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

type Fmt = "image/png" | "image/jpeg" | "image/webp";
const EXT: Record<Fmt, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

type Item = { id: string; file: File; status: "pending" | "done" | "error"; out?: Blob; error?: string };

export default function ImageConverter() {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<Fmt>("image/webp");
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);

  const add = (files: File[]) =>
    setItems((cur) => [...cur, ...files.filter((f) => f.type.startsWith("image/")).map((file) => ({ id: crypto.randomUUID(), file, status: "pending" as const }))]);
  usePendingFile((f) => add([f]));

  const convert = async () => {
    setBusy(true);
    const next: Item[] = [];
    for (const it of items) {
      try {
        const img = await loadImage(it.file);
        const out = await renderImage(img, img.naturalWidth, img.naturalHeight, format, format === "image/png" ? undefined : quality);
        URL.revokeObjectURL(img.src);
        next.push({ ...it, status: "done", out });
      } catch (e) {
        next.push({ ...it, status: "error", error: (e as Error).message });
      }
    }
    setItems(next);
    setBusy(false);
  };

  const downloadAll = () => items.forEach((it) => it.out && downloadBlob(it.out, `${baseName(it.file.name)}.${EXT[format]}`));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <FileDrop accept="image/*" multiple onFiles={add} compact={items.length > 0} title={items.length ? "Add more images" : "Drop images to convert"} />
        {items.length > 0 && (
          <Panel title={`${items.length} image${items.length > 1 ? "s" : ""}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setItems([])}>Clear all</button>}>
            <ul className="divide-y divide-border">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-2 text-sm">
                  <PreviewThumb file={it.file} className="size-11" />
                  <span className="min-w-0 flex-1 truncate">{it.file.name}</span>
                  <span className="font-mono text-xs text-muted">{formatBytes(it.file.size)}</span>
                  {it.status === "done" && it.out && (
                    <>
                      <ArrowRight className="size-3.5 text-muted" />
                      <span className="font-mono text-xs">{formatBytes(it.out.size)}</span>
                      <button className="btn-ghost size-8 px-0" aria-label="Download" onClick={() => downloadBlob(it.out!, `${baseName(it.file.name)}.${EXT[format]}`)}>
                        <Download className="size-4" />
                      </button>
                    </>
                  )}
                  {it.status === "error" && <span className="text-xs text-danger">{it.error}</span>}
                  <button className="btn-ghost size-8 px-0" aria-label="Remove" onClick={() => setItems((c) => c.filter((x) => x.id !== it.id))}>
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      <div className="space-y-4">
        <Panel title="Convert to">
          <div className="space-y-5">
            <Segmented
              value={format}
              onChange={(f) => {
                setFormat(f);
                setItems((c) => c.map((i) => ({ ...i, status: "pending", out: undefined })));
              }}
              options={[{ value: "image/png", label: "PNG" }, { value: "image/jpeg", label: "JPEG" }, { value: "image/webp", label: "WebP" }]}
            />
            {format !== "image/png" && (
              <div>
                <div className="flex justify-between">
                  <span className="label">Quality</span>
                  <span className="font-mono text-xs">{Math.round(quality * 100)}%</span>
                </div>
                <input type="range" min={0.1} max={1} step={0.01} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full" />
              </div>
            )}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!items.length || busy} onClick={convert}>
          {busy ? "Converting…" : `Convert ${items.length || ""}`}
        </button>
        {items.some((i) => i.out) && (
          <button className="btn-secondary h-10 w-full" onClick={downloadAll}>
            <Download className="size-4" /> Download all
          </button>
        )}
      </div>
    </div>
  );
}
