"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Download, X } from "lucide-react";
import { PreviewThumb } from "@/components/preview/FilePreview";
import { PDFDocument } from "pdf-lib";
import { FileDrop } from "@/components/FileDrop";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

type Item = { id: string; file: File; pages: number | null };

export default function MergePdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const add = async (files: File[]) => {
    setError("");
    const pdfs = files.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    const added = await Promise.all(
      pdfs.map(async (file) => {
        try {
          const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
          return { id: crypto.randomUUID(), file, pages: doc.getPageCount() };
        } catch {
          return { id: crypto.randomUUID(), file, pages: null };
        }
      }),
    );
    setItems((c) => [...c, ...added]);
  };
  usePendingFile((f) => add([f]));

  const move = (i: number, d: number) =>
    setItems((c) => {
      const n = [...c];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });

  const merge = async () => {
    setBusy(true);
    setError("");
    try {
      const out = await PDFDocument.create();
      for (const it of items) {
        const src = await PDFDocument.load(await it.file.arrayBuffer(), { ignoreEncryption: true });
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "merged.pdf");
    } catch (e) {
      setError(`Could not merge: ${(e as Error).message}. Password-protected PDFs need unlocking first.`);
    }
    setBusy(false);
  };

  const total = items.reduce((s, i) => s + (i.pages ?? 0), 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <FileDrop accept="application/pdf,.pdf" multiple onFiles={add} compact={items.length > 0} title={items.length ? "Add more PDFs" : "Drop PDFs to merge"} hint="Select several at once · reorder below" />
        {items.length > 0 && (
          <Panel title="Order" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setItems([])}>Clear all</button>}>
            <ol className="space-y-2">
              {items.map((it, i) => (
                <li key={it.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-3 py-2">
                  <span className="w-5 font-mono text-xs text-muted">{i + 1}</span>
                  <PreviewThumb file={it.file} className="h-14 w-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{it.file.name}</span>
                    <span className="block text-xs text-muted">
                      {it.pages === null ? <span className="text-danger">Unreadable PDF</span> : `${it.pages} page${it.pages === 1 ? "" : "s"}`} · {formatBytes(it.file.size)}
                    </span>
                  </span>
                  <button className="btn-ghost size-8 px-0" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="size-4" /></button>
                  <button className="btn-ghost size-8 px-0" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="size-4" /></button>
                  <button className="btn-ghost size-8 px-0" onClick={() => setItems((c) => c.filter((x) => x.id !== it.id))} aria-label="Remove"><X className="size-4" /></button>
                </li>
              ))}
            </ol>
          </Panel>
        )}
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="space-y-3">
        <Panel title="Summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Files</dt><dd className="font-mono">{items.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Total pages</dt><dd className="font-mono">{total}</dd></div>
          </dl>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={items.length < 2 || busy} onClick={merge}>
          <Download className="size-4" /> {busy ? "Merging…" : "Merge & download"}
        </button>
        {items.length === 1 && <p className="text-center text-xs text-muted">Add at least one more PDF.</p>}
      </div>
    </div>
  );
}
