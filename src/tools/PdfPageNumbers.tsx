"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { StandardFonts, rgb } from "pdf-lib";
import { usePdf } from "./pdfShared";
import { Panel, Segmented } from "./shared";
import { PdfPage } from "@/components/preview/PdfPage";
import { PreviewButton } from "@/components/preview/FilePreview";
import { cn } from "@/lib/utils";

type Pos = "bl" | "bc" | "br" | "tl" | "tc" | "tr";

export default function PdfPageNumbers() {
  const pdf = usePdf();
  const [pos, setPos] = useState<Pos>("bc");
  const [fmt, setFmt] = useState("{n} / {total}");
  const [start, setStart] = useState(1);
  const [skipFirst, setSkipFirst] = useState(false);
  const [size, setSize] = useState(10);
  const [margin, setMargin] = useState(28);
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to number its pages");
  const count = pdf.doc.getPageCount();
  const total = count - (skipFirst ? 1 : 0) + start - 1;
  const label = (i: number) => fmt.replace(/\{n\}/g, String(i)).replace(/\{total\}/g, String(total));

  const save = async () => {
    setBusy(true);
    const d = await pdf.fresh();
    const font = await d.embedFont(StandardFonts.Helvetica);
    d.getPages().forEach((page, idx) => {
      if (skipFirst && idx === 0) return;
      const n = idx - (skipFirst ? 1 : 0) + start;
      const t = label(n);
      const { width, height } = page.getSize();
      const tw = font.widthOfTextAtSize(t, size);
      const x = pos.endsWith("l") ? margin : pos.endsWith("r") ? width - margin - tw : (width - tw) / 2;
      const y = pos.startsWith("b") ? margin : height - margin - size;
      page.drawText(t, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) });
    });
    await pdf.save(d, "numbered");
    setBusy(false);
  };

  const POS: Pos[] = ["tl", "tc", "tr", "bl", "bc", "br"];
  const previewPage = skipFirst && count > 1 ? 2 : 1;
  const { width: pw } = pdf.doc.getPage(previewPage - 1).getSize();
  const cq = (pt: number) => `${(pt / pw) * 100}cqw`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{pdf.file.name} · {count} pages</span>} actions={<PreviewButton file={pdf.file} label="View PDF" />}>
        <div className="relative mx-auto max-w-sm overflow-hidden rounded-md border border-border shadow-sm" style={{ containerType: "inline-size" }}>
          <PdfPage file={pdf.file} page={previewPage} renderWidth={420} lazy={false} />
          {/* The number, positioned in PDF points scaled to the preview */}
          <span
            className="pointer-events-none absolute whitespace-nowrap rounded-sm bg-accent/10 text-zinc-700 ring-1 ring-accent/40"
            style={{
              fontFamily: "Helvetica, Arial, sans-serif",
              fontSize: cq(size),
              lineHeight: 1,
              [pos.startsWith("b") ? "bottom" : "top"]: cq(margin),
              ...(pos.endsWith("l") ? { left: cq(margin) } : pos.endsWith("r") ? { right: cq(margin) } : { left: "50%", transform: "translateX(-50%)" }),
            }}
          >
            {label(start)}
          </span>
          {/* Six click targets for choosing the position */}
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-[22%_1fr_22%]">
            {POS.slice(0, 3).map((p) => <button key={p} onClick={() => setPos(p)} className={cn("transition hover:bg-accent/10", pos === p && "bg-accent/5")} aria-label={`Place number ${p}`} />)}
            <div className="col-span-3" />
            {POS.slice(3).map((p) => <button key={p} onClick={() => setPos(p)} className={cn("transition hover:bg-accent/10", pos === p && "bg-accent/5")} aria-label={`Place number ${p}`} />)}
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted">Live preview on page {previewPage}. Click a corner or edge of the page to move the number.</p>
      </Panel>
      <div className="space-y-4">
        <Panel title="Format">
          <div className="space-y-4">
            <input className="input font-mono" value={fmt} onChange={(e) => setFmt(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">{["{n}", "{n} / {total}", "Page {n}", "Page {n} of {total}", "— {n} —"].map((f) => <button key={f} className="chip hover:text-fg" onClick={() => setFmt(f)}>{f}</button>)}</div>
            <div className="grid grid-cols-2 gap-2">
              <label><span className="label">Start at</span><input type="number" className="input font-mono" value={start} onChange={(e) => setStart(Math.max(0, +e.target.value || 0))} /></label>
              <label><span className="label">Font size</span><input type="number" className="input font-mono" value={size} onChange={(e) => setSize(Math.max(6, Math.min(36, +e.target.value || 10)))} /></label>
            </div>
            <div><div className="flex justify-between"><span className="label">Margin</span><span className="font-mono text-xs">{margin}pt</span></div><input type="range" min={10} max={72} value={margin} onChange={(e) => setMargin(+e.target.value)} className="w-full" /></div>
            <Segmented value={skipFirst ? "skip" : "all"} onChange={(v) => setSkipFirst(v === "skip")} options={[{ value: "all", label: "All pages" }, { value: "skip", label: "Skip cover" }]} />
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={save}><Download className="size-4" /> {busy ? "Numbering…" : "Download"}</button>
        <button className="btn-ghost w-full text-xs" onClick={pdf.reset}>Choose another PDF</button>
      </div>
    </div>
  );
}
