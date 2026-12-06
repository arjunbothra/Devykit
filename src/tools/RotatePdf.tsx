"use client";

import { useState } from "react";
import { Download, RotateCcw, RotateCw } from "lucide-react";
import { PDFDocument, degrees } from "pdf-lib";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob, formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";
import { PageTile } from "@/components/preview/PageTile";

export default function RotatePdf() {
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PDFDocument | null>(null);
  /** Extra rotation per page, in degrees. */
  const [turns, setTurns] = useState<number[]>([]);
  const [base, setBase] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      const d = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setDoc(d);
      setFile(f);
      setBase(d.getPages().map((p) => p.getRotation().angle));
      setTurns(d.getPages().map(() => 0));
    } catch {
      setError("That file couldn’t be read as a PDF.");
    }
  };
  usePendingFile(pick);

  if (!file || !doc) {
    return (
      <div className="space-y-3">
        <FileDrop accept="application/pdf,.pdf" onFiles={(f) => pick(f[0])} title="Drop a PDF to rotate" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const turn = (i: number, d: number) => setTurns((t) => t.map((x, j) => (j === i ? (x + d + 360) % 360 : x)));
  const turnAll = (d: number) => setTurns((t) => t.map((x) => (x + d + 360) % 360));

  const save = async () => {
    setBusy(true);
    doc.getPages().forEach((p, i) => p.setRotation(degrees((base[i] + turns[i]) % 360)));
    const bytes = await doc.save();
    downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(file.name)}-rotated.pdf`);
    setBusy(false);
  };

  const changed = turns.filter(Boolean).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<span className="text-xs text-muted">{turns.length} pages · {formatBytes(file.size)}</span>}>
        <p className="mb-3 text-xs text-muted">Click a page to turn it 90° clockwise.</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
          {turns.map((t, i) => (
            <PageTile key={i} file={file} page={i + 1} turn={t} tone={t ? "accent" : "none"} caption={t ? `+${t}°` : "—"} onClick={() => turn(i, 90)} title="Rotate 90° clockwise" />
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="All pages">
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary h-11" onClick={() => turnAll(-90)}><RotateCcw className="size-4" /> Left</button>
            <button className="btn-secondary h-11" onClick={() => turnAll(90)}><RotateCw className="size-4" /> Right</button>
          </div>
          <button className="btn-ghost mt-2 w-full text-xs" onClick={() => setTurns((t) => t.map(() => 0))} disabled={!changed}>Reset</button>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy || !changed} onClick={save}>
          <Download className="size-4" /> {busy ? "Saving…" : changed ? `Download (${changed} rotated)` : "Rotate a page first"}
        </button>
        <button className="btn-ghost w-full text-xs" onClick={() => { setFile(null); setDoc(null); }}>Choose another PDF</button>
      </div>
    </div>
  );
}
