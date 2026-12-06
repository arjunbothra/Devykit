"use client";
/* eslint-disable @next/next/no-img-element -- local blob preview */

import { useState } from "react";
import { Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

export default function ImageRotator() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [rot, setRot] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      setImg(await loadImage(f));
      setFile(f);
      setRot(0);
      setFlipH(false);
      setFlipV(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  usePendingFile(pick);

  if (!file || !img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to rotate or flip" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const sideways = rot % 180 !== 0;
  const outW = sideways ? img.naturalHeight : img.naturalWidth;
  const outH = sideways ? img.naturalWidth : img.naturalHeight;

  const save = async () => {
    setBusy(true);
    const c = document.createElement("canvas");
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext("2d")!;
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const type = ["image/png", "image/jpeg", "image/webp"].includes(file.type) ? file.type : "image/png";
    downloadBlob(await canvasToBlob(c, type, 0.95), `${baseName(file.name)}-rotated.${type.split("/")[1].replace("jpeg", "jpg")}`);
    setBusy(false);
  };

  const transform = `rotate(${rot}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setImg(null); }}><RotateCcw className="size-3.5" /> New image</button>}>
        <div className="checker grid aspect-square max-h-[32rem] w-full place-items-center overflow-hidden rounded-xl border border-border p-6">
          <img src={img.src} alt="" className="max-h-[70%] max-w-[70%] object-contain transition-transform duration-300" style={{ transform }} />
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Transform">
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary h-11" onClick={() => setRot((r) => (r + 270) % 360)}><RotateCcw className="size-4" /> Left</button>
            <button className="btn-secondary h-11" onClick={() => setRot((r) => (r + 90) % 360)}><RotateCw className="size-4" /> Right</button>
            <button className={`btn-secondary h-11 ${flipH ? "border-accent text-accent" : ""}`} onClick={() => setFlipH(!flipH)}><FlipHorizontal className="size-4" /> Flip H</button>
            <button className={`btn-secondary h-11 ${flipV ? "border-accent text-accent" : ""}`} onClick={() => setFlipV(!flipV)}><FlipVertical className="size-4" /> Flip V</button>
          </div>
          <p className="mt-3 font-mono text-xs text-muted">{rot}° · {outW} × {outH}px</p>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={save}>
          <Download className="size-4" /> {busy ? "Saving…" : "Download"}
        </button>
      </div>
    </div>
  );
}
