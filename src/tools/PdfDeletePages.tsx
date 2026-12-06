"use client";

import { useState } from "react";
import { Download, X } from "lucide-react";
import { PageTile } from "@/components/preview/PageTile";
import { parseRanges } from "./SplitPdf";
import { usePdf } from "./pdfShared";
import { Panel } from "./shared";
import { formatBytes } from "@/lib/utils";

export default function PdfDeletePages() {
  const pdf = usePdf();
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [ranges, setRanges] = useState("");
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to remove pages from");
  const count = pdf.doc.getPageCount();

  const toggle = (i: number) => setRemoved((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const applyRanges = () => {
    try {
      setRemoved(new Set(parseRanges(ranges, count).flat()));
    } catch {
      /* invalid input: keep current selection */
    }
  };

  const save = async () => {
    setBusy(true);
    const d = await pdf.fresh();
    [...removed].sort((a, b) => b - a).forEach((i) => d.removePage(i));
    await pdf.save(d, "trimmed");
    setBusy(false);
  };

  const keep = count - removed.size;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{pdf.file.name}</span>} actions={<span className="text-xs text-muted">{count} pages · {formatBytes(pdf.file.size)}</span>}>
        <p className="mb-3 text-xs text-muted">Click pages to mark them for removal.</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {Array.from({ length: count }, (_, i) => (
            <PageTile key={i} file={pdf.file!} page={i + 1} tone={removed.has(i) ? "danger" : "none"} caption={removed.has(i) ? "remove" : ""} onClick={() => toggle(i)} title={removed.has(i) ? "Keep this page" : "Remove this page"}>
              {removed.has(i) && <span className="absolute inset-0 grid place-items-center"><X className="size-8 text-danger drop-shadow" strokeWidth={3} /></span>}
            </PageTile>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Or type pages">
          <div className="flex gap-2">
            <input className="input font-mono" placeholder="2, 5-7" value={ranges} onChange={(e) => setRanges(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyRanges()} />
            <button className="btn-secondary" onClick={applyRanges}>Mark</button>
          </div>
          <button className="btn-ghost mt-2 w-full text-xs" disabled={!removed.size} onClick={() => setRemoved(new Set())}>Clear selection</button>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy || !removed.size || keep === 0} onClick={save}>
          <Download className="size-4" /> {busy ? "Saving…" : keep === 0 ? "Keep at least one page" : `Download ${keep} page${keep === 1 ? "" : "s"}`}
        </button>
        <button className="btn-ghost w-full text-xs" onClick={() => { pdf.reset(); setRemoved(new Set()); }}>Choose another PDF</button>
      </div>
    </div>
  );
}
