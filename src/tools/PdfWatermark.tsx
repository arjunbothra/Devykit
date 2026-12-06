"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { StandardFonts, degrees, rgb } from "pdf-lib";
import { usePdf } from "./pdfShared";
import { Panel, Segmented } from "./shared";
import { PdfPage } from "@/components/preview/PdfPage";
import { PreviewButton } from "@/components/preview/FilePreview";

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

export default function PdfWatermark() {
  const pdf = usePdf();
  const [text, setText] = useState("CONFIDENTIAL");
  const [size, setSize] = useState(60);
  const [opacity, setOpacity] = useState(20);
  const [color, setColor] = useState("#dc2626");
  const [layout, setLayout] = useState<"diagonal" | "center" | "tiled">("diagonal");
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to watermark");
  const { width: pw, height: ph } = pdf.doc.getPage(0).getSize();
  // Express PDF points as a share of the preview width so the overlay matches the real output.
  const cq = (pt: number) => `${(pt / pw) * 100}cqw`;
  const diag = -(Math.atan2(ph, pw) * 180) / Math.PI;

  const save = async () => {
    setBusy(true);
    const d = await pdf.fresh();
    const font = await d.embedFont(StandardFonts.HelveticaBold);
    for (const page of d.getPages()) {
      const { width, height } = page.getSize();
      const tw = font.widthOfTextAtSize(text, size);
      const opts = { size, font, color: hex(color), opacity: opacity / 100 };
      if (layout === "tiled") {
        for (let y = -height; y < height * 2; y += size * 4)
          for (let x = -width; x < width * 2; x += tw + size * 2) page.drawText(text, { ...opts, size: size * 0.5, x, y, rotate: degrees(35) });
      } else {
        const angle = layout === "diagonal" ? Math.atan2(height, width) : 0;
        // Center the rotated text on the page.
        const x = width / 2 - (Math.cos(angle) * tw) / 2 + (Math.sin(angle) * size * 0.35);
        const y = height / 2 - (Math.sin(angle) * tw) / 2 - (Math.cos(angle) * size * 0.35);
        page.drawText(text, { ...opts, x, y, rotate: degrees((angle * 180) / Math.PI) });
      }
    }
    await pdf.save(d, "watermarked");
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{pdf.file.name} · {pdf.doc.getPageCount()} pages</span>} actions={<PreviewButton file={pdf.file} label="View PDF" />}>
        <div className="relative mx-auto max-w-sm overflow-hidden rounded-md border border-border shadow-sm" style={{ containerType: "inline-size" }}>
          <PdfPage file={pdf.file} page={1} renderWidth={420} lazy={false} />
          <div className="pointer-events-none absolute inset-0 grid select-none place-items-center overflow-hidden" style={{ fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, color, opacity: opacity / 100 }}>
            {layout === "tiled" ? (
              <div className="whitespace-nowrap" style={{ transform: "rotate(-35deg)", fontSize: cq(size * 0.5), lineHeight: 4 }}>
                {Array.from({ length: 14 }, (_, i) => <div key={i} style={{ marginLeft: i % 2 ? "2em" : 0 }}>{`${text}\u2003\u2003`.repeat(6)}</div>)}
              </div>
            ) : (
              <div className="whitespace-nowrap" style={{ fontSize: cq(size), transform: layout === "diagonal" ? `rotate(${diag}deg)` : undefined }}>{text}</div>
            )}
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted">Live preview on your first page. The stamp is added to every page.</p>
      </Panel>
      <div className="space-y-4">
        <Panel title="Stamp">
          <div className="space-y-4">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">{["CONFIDENTIAL", "DRAFT", "COPY", "SAMPLE", "DO NOT COPY"].map((t) => <button key={t} className="chip hover:text-fg" onClick={() => setText(t)}>{t}</button>)}</div>
            <Segmented value={layout} onChange={setLayout} options={[{ value: "diagonal", label: "Diagonal" }, { value: "center", label: "Center" }, { value: "tiled", label: "Tiled" }]} />
            <div><div className="flex justify-between"><span className="label">Size</span><span className="font-mono text-xs">{size}pt</span></div><input type="range" min={12} max={140} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full" /></div>
            <div><div className="flex justify-between"><span className="label">Opacity</span><span className="font-mono text-xs">{opacity}%</span></div><input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(+e.target.value)} className="w-full" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="size-9 rounded-lg border border-border" /> Color</label>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy || !text.trim()} onClick={save}><Download className="size-4" /> {busy ? "Stamping…" : "Download"}</button>
        <button className="btn-ghost w-full text-xs" onClick={pdf.reset}>Choose another PDF</button>
        <p className="text-xs text-muted">Uses a standard PDF font, which supports Latin characters only.</p>
      </div>
    </div>
  );
}
