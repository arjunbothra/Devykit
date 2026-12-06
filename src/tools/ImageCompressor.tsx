"use client";
/* eslint-disable @next/next/no-img-element -- previews are local blob URLs */

import { useEffect, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob, formatBytes, loadImage, renderImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, usePendingFile } from "./shared";

type Fmt = "image/webp" | "image/jpeg";

export default function ImageCompressor() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [quality, setQuality] = useState(0.75);
  const [format, setFormat] = useState<Fmt>("image/webp");
  const [maxWidth, setMaxWidth] = useState(0);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      setImg(await loadImage(f));
      setFile(f);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  usePendingFile(pick);

  useEffect(() => {
    if (!img) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setBusy(true);
      const scale = maxWidth && img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      const blob = await renderImage(img, img.naturalWidth * scale, img.naturalHeight * scale, format, quality);
      if (cancelled) return;
      setOut((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { blob, url: URL.createObjectURL(blob) };
      });
      setBusy(false);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [img, quality, format, maxWidth]);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to compress" hint="PNG, JPEG, WebP, AVIF, GIF · stays on your device" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const saved = out ? 1 - out.blob.size / file.size : 0;
  const ext = format === "image/webp" ? "webp" : "jpg";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); setOut(null); }}><RotateCcw className="size-3.5" /> New image</button>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[{ label: "Original", src: img.src, size: file.size }, { label: busy ? "Compressing…" : "Compressed", src: out?.url, size: out?.blob.size }].map((p) => (
            <figure key={p.label} className="space-y-2">
              <div className="checker grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border border-border">
                {p.src && <img src={p.src} alt={p.label} className="max-h-full max-w-full object-contain" />}
              </div>
              <figcaption className="flex justify-between text-xs text-muted">
                <span>{p.label}</span>
                <span className="font-mono">{p.size ? formatBytes(p.size) : "—"}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel title="Settings">
          <div className="space-y-5">
            <div>
              <span className="label">Output format</span>
              <Segmented value={format} onChange={setFormat} options={[{ value: "image/webp", label: "WebP" }, { value: "image/jpeg", label: "JPEG" }]} />
            </div>
            <div>
              <div className="flex justify-between">
                <span className="label">Quality</span>
                <span className="font-mono text-xs">{Math.round(quality * 100)}%</span>
              </div>
              <input type="range" min={0.1} max={1} step={0.01} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full" />
            </div>
            <div>
              <span className="label">Max width (px, 0 = keep {img.naturalWidth})</span>
              <input type="number" min={0} className="input" value={maxWidth} onChange={(e) => setMaxWidth(Math.max(0, +e.target.value || 0))} />
            </div>
          </div>
        </Panel>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Before" value={formatBytes(file.size)} />
          <Stat label="Saved" value={out ? `${Math.round(saved * 100)}%` : "—"} tone={saved > 0 ? "good" : saved < 0 ? "bad" : undefined} />
        </div>
        <button className="btn-primary h-10 w-full" disabled={!out || busy} onClick={() => out && downloadBlob(out.blob, `${baseName(file.name)}-compressed.${ext}`)}>
          <Download className="size-4" /> Download {out ? formatBytes(out.blob.size) : ""}
        </button>
      </div>
    </div>
  );
}
