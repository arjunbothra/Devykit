"use client";

import { useState } from "react";
import { Download, Link2, Link2Off, RotateCcw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob, formatBytes, loadImage, renderImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

export default function ImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const [lock, setLock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      const i = await loadImage(f);
      setImg(i);
      setFile(f);
      setW(i.naturalWidth);
      setH(i.naturalHeight);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  usePendingFile(pick);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to resize" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const ratio = img.naturalWidth / img.naturalHeight;
  const setWidth = (v: number) => {
    setW(v);
    if (lock) setH(Math.round(v / ratio));
  };
  const setHeight = (v: number) => {
    setH(v);
    if (lock) setW(Math.round(v * ratio));
  };
  const setPct = (p: number) => {
    setW(Math.round(img.naturalWidth * p));
    setH(Math.round(img.naturalHeight * p));
  };

  const download = async () => {
    setBusy(true);
    const type = ["image/png", "image/jpeg", "image/webp"].includes(file.type) ? file.type : "image/png";
    const blob = await renderImage(img, w, h, type, 0.92);
    downloadBlob(blob, `${baseName(file.name)}-${w}x${h}.${type.split("/")[1].replace("jpeg", "jpg")}`);
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); }}><RotateCcw className="size-3.5" /> New image</button>}>
        <div className="checker grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt="" className="max-h-full max-w-full object-contain" />
        </div>
        <p className="mt-2 text-xs text-muted">Original: {img.naturalWidth} × {img.naturalHeight} · {formatBytes(file.size)}</p>
      </Panel>
      <div className="space-y-4">
        <Panel title="New size">
          <div className="flex items-end gap-2">
            <label className="flex-1">
              <span className="label">Width</span>
              <input type="number" min={1} className="input font-mono" value={w} onChange={(e) => setWidth(Math.max(1, +e.target.value || 1))} />
            </label>
            <button className="btn-ghost size-9 px-0" onClick={() => setLock(!lock)} aria-label={lock ? "Unlock aspect ratio" : "Lock aspect ratio"} title="Lock aspect ratio">
              {lock ? <Link2 className="size-4 text-accent" /> : <Link2Off className="size-4" />}
            </button>
            <label className="flex-1">
              <span className="label">Height</span>
              <input type="number" min={1} className="input font-mono" value={h} onChange={(e) => setHeight(Math.max(1, +e.target.value || 1))} />
            </label>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {[0.25, 0.5, 0.75, 1].map((p) => (
              <button key={p} className="btn-secondary h-8 px-0 text-xs" onClick={() => setPct(p)}>{p * 100}%</button>
            ))}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={download}>
          <Download className="size-4" /> {busy ? "Resizing…" : `Download ${w} × ${h}`}
        </button>
      </div>
    </div>
  );
}
