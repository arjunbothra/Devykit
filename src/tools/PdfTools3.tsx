"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { Check, Download, FileText } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { openPdf } from "@/lib/pdfPreview";
import { baseName, cn, downloadBlob, formatBytes } from "@/lib/utils";
import { usePdf } from "./pdfShared";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

// ---------------- Flatten PDF ----------------
export function FlattenPdf() {
  const pdf = usePdf();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const info = useMemo(() => {
    if (!pdf.doc) return null;
    try { const fields = pdf.doc.getForm().getFields(); return { fields: fields.length, names: fields.slice(0, 40).map((f) => f.getName()) }; } catch { return { fields: 0, names: [] }; }
  }, [pdf.doc]);
  const another = () => { pdf.reset(); setDone(false); setError(""); };

  if (!pdf.doc || !pdf.file) return pdf.drop("Drop a PDF form to flatten");

  const run = async () => {
    setError("");
    try {
      const d = await pdf.fresh();
      // Draw each field's current value into the page, then remove the interactive fields.
      d.getForm().flatten({ updateFieldAppearances: true });
      await pdf.save(d, "flattened");
      setDone(true);
    } catch (e) {
      setError(`Couldn’t flatten this PDF: ${(e as Error).message}`);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={pdf.file.name} actions={<button className="btn-ghost h-8 text-xs" onClick={another}>Another PDF</button>}>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Pages" value={pdf.doc.getPageCount()} />
          <Stat label="Form fields" value={info?.fields ?? "…"} />
          <Stat label="Size" value={formatBytes(pdf.file.size)} />
        </div>
        {info && info.fields > 0 ? (
          <div className="mt-4">
            <p className="label">Fields that will become fixed text</p>
            <div className="mt-2 flex max-h-56 flex-wrap gap-1.5 overflow-auto">
              {info.names.map((n, i) => <span key={i} className="chip">{n}</span>)}
              {info.fields > info.names.length && <span className="chip">+{info.fields - info.names.length} more</span>}
            </div>
          </div>
        ) : info && <p className="mt-4 text-sm text-muted">This PDF has no fillable form fields, so there’s nothing to flatten. Flattening is for PDFs with text boxes, checkboxes or dropdowns.</p>}
      </Panel>
      <Panel title="Flatten">
        <div className="space-y-3 text-sm">
          <p className="text-muted">Flattening turns filled-in form fields into ordinary page content. The answers stay visible but can’t be edited, which is what many offices ask for before you submit a form.</p>
          <button className="btn-primary w-full" disabled={!info?.fields} onClick={run}><Download className="size-4" /> Flatten and download</button>
          {done && <p className="flex items-center gap-1.5 text-success"><Check className="size-4" /> Done. Check your downloads.</p>}
          <ErrorNote>{error}</ErrorNote>
        </div>
      </Panel>
    </div>
  );
}

// ---------------- Text to PDF ----------------
const SIZES = { a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] } as const;
const FONT_MAP = { sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold], serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold], mono: [StandardFonts.Courier, StandardFonts.CourierBold] } as const;

/** The built-in PDF fonts only cover Western European characters; swap anything else for "?". */
function safeText(font: PDFFont, s: string, cache: Map<string, boolean>) {
  let out = "";
  for (const ch of s.replace(/\t/g, "    ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-")) {
    let ok = cache.get(ch);
    if (ok === undefined) { try { font.widthOfTextAtSize(ch, 10); ok = true; } catch { ok = false; } cache.set(ch, ok); }
    out += ok ? ch : "?";
  }
  return out;
}

export function TextToPdf() {
  const [text, setText] = useState("");
  const [name, setName] = useState("document");
  const [title, setTitle] = useState("");
  const [page, setPage] = useState<keyof typeof SIZES>("a4");
  const [font, setFont] = useState<keyof typeof FONT_MAP>("sans");
  const [size, setSize] = useState(11);
  const [margin, setMargin] = useState(56);
  const [numbers, setNumbers] = useState(true);
  const [stats, setStats] = useState<{ pages: number; replaced: number; bytes: number } | null>(null);
  const read = async (f: File) => { setText(await f.text()); setName(baseName(f.name)); };
  usePendingFile(read);

  const make = async () => {
    const doc = await PDFDocument.create();
    doc.setTitle(title || name);
    const [regular, bold] = await Promise.all(FONT_MAP[font].map((f) => doc.embedFont(f)));
    const [W, H] = SIZES[page];
    const lh = size * 1.4, maxW = W - margin * 2;
    const cache = new Map<string, boolean>();
    let replaced = 0;
    let p = doc.addPage([W, H]);
    let y = H - margin;
    const newPage = () => { p = doc.addPage([W, H]); y = H - margin; };
    const line = (s: string, f: PDFFont, sz: number) => {
      if (y - sz < margin) newPage();
      p.drawText(s, { x: margin, y: y - sz, size: sz, font: f, color: rgb(0.1, 0.1, 0.12) });
      y -= sz * 1.4;
    };
    const wrapLine = (raw: string, f: PDFFont, sz: number) => {
      const s = safeText(f, raw, cache);
      replaced += (s.match(/\?/g)?.length ?? 0) - (raw.match(/\?/g)?.length ?? 0);
      if (!s.trim()) { y -= sz * 1.4; if (y < margin) newPage(); return; }
      let cur = "";
      for (const word of s.split(/(\s+)/)) {
        const test = cur + word;
        if (f.widthOfTextAtSize(test.trimEnd(), sz) <= maxW) { cur = test; continue; }
        if (cur.trim()) line(cur.trimEnd(), f, sz);
        // A single word longer than the line: break it by characters.
        let w = word.trimStart();
        while (f.widthOfTextAtSize(w, sz) > maxW) {
          let n = w.length;
          while (n > 1 && f.widthOfTextAtSize(w.slice(0, n), sz) > maxW) n--;
          line(w.slice(0, n), f, sz); w = w.slice(n);
        }
        cur = w;
      }
      if (cur.trim()) line(cur.trimEnd(), f, sz);
    };
    if (title.trim()) { wrapLine(title, bold, size * 1.6); y -= lh * 0.6; }
    for (const l of text.replace(/\r\n?/g, "\n").split("\n")) wrapLine(l, regular, size);
    if (numbers) {
      const pages = doc.getPages();
      pages.forEach((pg, i) => { const label = `${i + 1} / ${pages.length}`; pg.drawText(label, { x: W / 2 - regular.widthOfTextAtSize(label, 9) / 2, y: margin / 2 - 4, size: 9, font: regular, color: rgb(0.45, 0.45, 0.5) }); });
    }
    const bytes = await doc.save();
    setStats({ pages: doc.getPageCount(), replaced, bytes: bytes.length });
    downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${name || "document"}.pdf`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Text" actions={<span className="text-xs text-muted">{text.length.toLocaleString()} characters</span>}>
        <textarea className="textarea h-[28rem] font-mono text-[13px]" placeholder="Paste or type your text here, or drop a .txt / .md file below." value={text} onChange={(e) => setText(e.target.value)} />
        <FileDrop compact accept=".txt,.md,.csv,.log,.json,text/*" onFiles={(f) => read(f[0])} title="Open a text file" className="mt-3" />
      </Panel>
      <div className="space-y-4">
        <Panel title="Page">
          <div className="space-y-3">
            <label className="block"><span className="label">Title (optional)</span><input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Shown in bold at the top" /></label>
            <Segmented value={page} onChange={setPage} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "legal", label: "Legal" }]} />
            <Segmented value={font} onChange={setFont} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }]} />
            <div><div className="flex justify-between"><span className="label">Font size</span><span className="font-mono text-xs">{size}pt</span></div><input type="range" min={8} max={20} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full" /></div>
            <div><div className="flex justify-between"><span className="label">Margins</span><span className="font-mono text-xs">{Math.round(margin / 2.835)}mm</span></div><input type="range" min={20} max={110} value={margin} onChange={(e) => setMargin(+e.target.value)} className="w-full" /></div>
            <Toggle checked={numbers} onChange={setNumbers} label="Page numbers" />
            <label className="block"><span className="label">File name</span><input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>
            <button className="btn-primary w-full" disabled={!text.trim()} onClick={make}><FileText className="size-4" /> Create PDF</button>
            {stats && <p className="text-xs text-muted">{stats.pages} page{stats.pages > 1 ? "s" : ""} · {formatBytes(stats.bytes)}{stats.replaced > 0 && ` · ${stats.replaced} character${stats.replaced > 1 ? "s" : ""} outside the built-in fonts became “?”`}</p>}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Remove blank pages ----------------
type PageScan = { n: number; ink: number; thumb: string };

export function RemoveBlankPages() {
  const pdf = usePdf();
  const [pages, setPages] = useState<PageScan[]>([]);
  const [progress, setProgress] = useState(0);
  const [threshold, setThreshold] = useState(0.05);
  const [manual, setManual] = useState<Record<number, boolean>>({});
  const [error, setError] = useState("");
  const scanId = useRef(0);

  useEffect(() => {
    const file = pdf.file;
    if (!file) return;
    const id = ++scanId.current;
    (async () => {
      const doc = await openPdf(file);
      const out: PageScan[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        if (scanId.current !== id) return;
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1, rotation: page.rotate });
        const vp = page.getViewport({ scale: 200 / base.width, rotation: page.rotate });
        const c = document.createElement("canvas"); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvas: c, viewport: vp }).promise;
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        // Ignore a thin border, where scanners leave edge shadows.
        const m = Math.round(c.width * 0.04);
        let dark = 0, total = 0;
        for (let y = m; y < c.height - m; y++) for (let x = m; x < c.width - m; x++) {
          const i = (y * c.width + x) * 4; total++;
          if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 225) dark++;
        }
        out.push({ n, ink: (dark / Math.max(1, total)) * 100, thumb: c.toDataURL("image/jpeg", 0.7) });
        setPages([...out]); setProgress(n / doc.numPages);
      }
    })().catch(() => setError("Couldn’t read the pages of this PDF."));
  }, [pdf.file]);

  if (!pdf.doc || !pdf.file) return pdf.drop("Drop a PDF to find blank pages");

  const isBlank = (p: PageScan) => manual[p.n] ?? p.ink < threshold;
  const blanks = pages.filter(isBlank);
  const scanning = progress < 1;

  const save = async () => {
    const d = await pdf.fresh();
    const remove = new Set(blanks.map((p) => p.n - 1));
    const out = await PDFDocument.create();
    const keep = d.getPageIndices().filter((i) => !remove.has(i));
    (await out.copyPages(d, keep)).forEach((p) => out.addPage(p));
    await pdf.save(out, "no-blank-pages");
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <div className="min-w-56 flex-1">
          <div className="flex justify-between"><span className="label">Blank if less than this much of the page has marks</span><span className="font-mono text-xs">{threshold.toFixed(2)}%</span></div>
          <input type="range" min={0} max={1} step={0.01} value={threshold} onChange={(e) => { setThreshold(+e.target.value); setManual({}); }} className="w-full" />
        </div>
        <p className="text-sm">{scanning ? `Scanning… ${Math.round(progress * 100)}%` : <><b>{blanks.length}</b> of {pages.length} pages marked blank</>}</p>
        <button className="btn-ghost h-9 text-xs" onClick={() => { scanId.current++; pdf.reset(); setPages([]); setManual({}); setProgress(0); setError(""); }}>Another PDF</button>
        <button className="btn-primary h-9" disabled={scanning || !blanks.length || blanks.length === pages.length} onClick={save}><Download className="size-4" /> Remove {blanks.length} and download</button>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <p className="text-xs text-muted">Click a page to mark or unmark it. Raise the slider for scanned pages with specks or shadows.</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
        {pages.map((p) => {
          const blank = isBlank(p);
          return (
            <button key={p.n} onClick={() => setManual((m) => ({ ...m, [p.n]: !blank }))} className={cn("relative rounded-lg border-2 p-1 text-left transition", blank ? "border-danger bg-danger/10" : "border-transparent hover:border-border-strong")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb} alt={`Page ${p.n}`} className={cn("w-full rounded bg-white", blank && "opacity-50")} />
              <span className="mt-1 flex justify-between text-[11px]"><span>{p.n}</span><span className="text-muted">{p.ink.toFixed(2)}%</span></span>
              {blank && <span className="absolute left-2 top-2 rounded bg-danger px-1.5 text-[10px] font-semibold text-white">Remove</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
