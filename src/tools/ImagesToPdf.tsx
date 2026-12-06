"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Download, X } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { FileDrop } from "@/components/FileDrop";
import { canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

type Item = { id: string; file: File };
type PageSize = "fit" | "a4" | "letter";
const SIZES: Record<Exclude<PageSize, "fit">, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792] };

export default function ImagesToPdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [size, setSize] = useState<PageSize>("a4");
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const add = (files: File[]) =>
    setItems((c) => [...c, ...files.filter((f) => f.type.startsWith("image/")).map((file) => ({ id: crypto.randomUUID(), file }))]);
  usePendingFile((f) => add([f]));

  const move = (i: number, d: number) =>
    setItems((c) => {
      const n = [...c];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });

  const build = async () => {
    setBusy(true);
    setError("");
    try {
      const pdf = await PDFDocument.create();
      for (const it of items) {
        // Re-encode through canvas so WebP/AVIF/GIF all become embeddable JPEG/PNG.
        const img = await loadImage(it.file);
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d")!.drawImage(img, 0, 0);
        const isPng = it.file.type === "image/png";
        const bytes = new Uint8Array(await (await canvasToBlob(c, isPng ? "image/png" : "image/jpeg", 0.92)).arrayBuffer());
        const embedded = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
        const [pw, ph] = size === "fit" ? [embedded.width, embedded.height] : SIZES[size];
        const m = size === "fit" ? 0 : margin;
        const scale = Math.min((pw - m * 2) / embedded.width, (ph - m * 2) / embedded.height, size === "fit" ? 1 : Infinity);
        const w = embedded.width * scale, h = embedded.height * scale;
        pdf.addPage([pw, ph]).drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
      downloadBlob(new Blob([(await pdf.save()) as BlobPart], { type: "application/pdf" }), "images.pdf");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <FileDrop accept="image/*" multiple onFiles={add} compact={items.length > 0} title={items.length ? "Add more images" : "Drop images to turn into a PDF"} />
        {items.length > 0 && (
          <Panel title={`${items.length} page${items.length > 1 ? "s" : ""}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setItems([])}>Clear all</button>}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((it, i) => (
                <div key={it.id} className="group relative">
                  <PreviewThumb file={it.file} className="aspect-[3/4] w-full rounded-xl" />
                  <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 font-mono text-[11px] text-white">{i + 1}</span>
                  <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-0 transition group-hover:opacity-100">
                    <button className="grid size-7 place-items-center rounded-md bg-black/60 text-white disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move left"><ArrowLeft className="size-3.5" /></button>
                    <button className="grid size-7 place-items-center rounded-md bg-black/60 text-white" onClick={() => setItems((c) => c.filter((x) => x.id !== it.id))} aria-label="Remove"><X className="size-3.5" /></button>
                    <button className="grid size-7 place-items-center rounded-md bg-black/60 text-white disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move right"><ArrowRight className="size-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )}
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="space-y-4">
        <Panel title="Page setup">
          <div className="space-y-4">
            <Segmented value={size} onChange={setSize} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "fit", label: "Fit image" }]} />
            {size !== "fit" && (
              <div>
                <div className="flex justify-between"><span className="label">Margin</span><span className="font-mono text-xs">{margin}pt</span></div>
                <input type="range" min={0} max={72} value={margin} onChange={(e) => setMargin(+e.target.value)} className="w-full" />
              </div>
            )}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!items.length || busy} onClick={build}>
          <Download className="size-4" /> {busy ? "Building PDF…" : "Create PDF"}
        </button>
      </div>
    </div>
  );
}
