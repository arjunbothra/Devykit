"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Download, GripVertical, RotateCcw } from "lucide-react";
import { PDFDocument, rgb } from "pdf-lib";
import { zipSync } from "fflate";
import { CopyButton } from "@/components/CopyButton";
import { PdfPage } from "@/components/preview/PdfPage";
import { openPdf } from "@/lib/pdfPreview";
import { baseName, canvasToBlob, downloadBlob, formatBytes } from "@/lib/utils";
import { usePdf } from "./pdfShared";
import { ErrorNote, Panel, Segmented, Toggle } from "./shared";
import { cn } from "@/lib/utils";

/** Render one page (1-based) of a PDF to a canvas at `scale` × 72 dpi. */
async function pageCanvas(file: Blob, n: number, scale: number) {
  const doc = await openPdf(file);
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale });
  const c = document.createElement("canvas");
  c.width = Math.floor(vp.width);
  c.height = Math.floor(vp.height);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, viewport: vp }).promise;
  return { canvas: c, widthPt: vp.width / scale, heightPt: vp.height / scale };
}

// ---------------- Compress ----------------
const LEVELS = { strong: { scale: 1.1, q: 0.5, label: "Smallest" }, balanced: { scale: 1.5, q: 0.68, label: "Balanced" }, light: { scale: 2, q: 0.82, label: "Best quality" } };

export function CompressPdf() {
  const pdf = usePdf();
  const [level, setLevel] = useState<keyof typeof LEVELS>("balanced");
  const [gray, setGray] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to compress");
  const count = pdf.doc.getPageCount();

  const run = async () => {
    setError(""); setResult(null); setProgress(0);
    try {
      const { scale, q } = LEVELS[level];
      const out = await PDFDocument.create();
      for (let i = 1; i <= count; i++) {
        const { canvas, widthPt, heightPt } = await pageCanvas(pdf.file!, i, scale);
        if (gray) {
          const ctx = canvas.getContext("2d")!;
          ctx.globalCompositeOperation = "saturation";
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        const jpg = new Uint8Array(await (await canvasToBlob(canvas, "image/jpeg", q)).arrayBuffer());
        const img = await out.embedJpg(jpg);
        out.addPage([widthPt, heightPt]).drawImage(img, { x: 0, y: 0, width: widthPt, height: heightPt });
        setProgress(i / count);
      }
      setResult(new Blob([(await out.save()) as BlobPart], { type: "application/pdf" }));
    } catch (e) {
      setError((e as Error).message);
    }
    setProgress(null);
  };

  const saved = result ? 1 - result.size / pdf.file.size : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{pdf.file.name} · {count} pages · {formatBytes(pdf.file.size)}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { pdf.reset(); setResult(null); }}>Another PDF</button>}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {Array.from({ length: Math.min(count, 10) }, (_, i) => <PdfPage key={i} file={pdf.file!} page={i + 1} renderWidth={120} className="rounded border border-border" />)}
        </div>
        {count > 10 && <p className="mt-2 text-xs text-muted">…and {count - 10} more pages</p>}
      </Panel>
      <div className="space-y-4">
        <Panel title="Compression">
          <div className="space-y-4">
            <Segmented value={level} onChange={(v) => { setLevel(v); setResult(null); }} options={Object.entries(LEVELS).map(([k, v]) => ({ value: k as keyof typeof LEVELS, label: v.label }))} />
            <Toggle checked={gray} onChange={(v) => { setGray(v); setResult(null); }} label="Convert to grayscale" />
            <p className="text-xs leading-relaxed text-muted">Pages are re-drawn as images. Great for scans and photo-heavy PDFs; the text won’t be selectable afterwards.</p>
          </div>
        </Panel>
        <ErrorNote>{error}</ErrorNote>
        {result && (
          <div className={cn("rounded-xl border px-4 py-3 text-sm", saved > 0 ? "border-success/40 bg-success/10" : "border-amber-500/40 bg-amber-500/10")}>
            <p className="font-mono">{formatBytes(pdf.file.size)} → {formatBytes(result.size)}</p>
            <p className={saved > 0 ? "text-success" : "text-amber-600 dark:text-amber-400"}>{saved > 0 ? `${Math.round(saved * 100)}% smaller` : "This PDF is already compact. Try “Smallest”, or keep the original."}</p>
          </div>
        )}
        {result ? (
          <button className="btn-primary h-10 w-full" onClick={() => downloadBlob(result, `${baseName(pdf.file!.name)}-compressed.pdf`)}><Download className="size-4" /> Download</button>
        ) : (
          <button className="btn-primary h-10 w-full" disabled={progress !== null} onClick={run}>{progress !== null ? `Compressing ${Math.round(progress * 100)}%` : "Compress PDF"}</button>
        )}
      </div>
    </div>
  );
}

// ---------------- Reorder ----------------
export function ReorderPdf() {
  const pdf = usePdf();
  const [order, setOrder] = useState<number[]>([]);
  const [loadedFor, setLoadedFor] = useState<File | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to reorder its pages");
  if (loadedFor !== pdf.file) { setLoadedFor(pdf.file); setOrder(Array.from({ length: pdf.doc.getPageCount() }, (_, i) => i)); }

  const move = (from: number, to: number) => setOrder((o) => { if (to < 0 || to >= o.length) return o; const n = [...o]; const [x] = n.splice(from, 1); n.splice(to, 0, x); return n; });
  const changed = order.some((p, i) => p !== i);

  const save = async () => {
    setBusy(true);
    const src = await pdf.fresh();
    const out = await PDFDocument.create();
    (await out.copyPages(src, order)).forEach((p) => out.addPage(p));
    downloadBlob(new Blob([(await out.save()) as BlobPart], { type: "application/pdf" }), `${baseName(pdf.file!.name)}-reordered.pdf`);
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted">Drag pages into a new order, or use the arrows.</p>
        <button className="btn-ghost ml-auto h-9 text-xs" disabled={!changed} onClick={() => setOrder(order.map((_, i) => i))}><RotateCcw className="size-3.5" /> Reset</button>
        <button className="btn-ghost h-9 text-xs" onClick={() => setOrder([...order].reverse())}>Reverse</button>
        <button className="btn-primary h-9" disabled={!changed || busy} onClick={save}><Download className="size-4" /> {busy ? "Saving…" : "Download"}</button>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {order.map((p, i) => (
          <div
            key={p}
            draggable
            onDragStart={() => setDragging(i)}
            onDragOver={(e) => { e.preventDefault(); if (dragging !== null && dragging !== i) { move(dragging, i); setDragging(i); } }}
            onDragEnd={() => setDragging(null)}
            className={cn("group relative cursor-grab rounded-lg border-2 bg-surface-2/60 p-1 transition active:cursor-grabbing", dragging === i ? "border-accent opacity-60" : "border-transparent hover:border-border-strong")}
          >
            <PdfPage file={pdf.file!} page={p + 1} renderWidth={150} className="pointer-events-none rounded-sm" />
            <span className="absolute left-2 top-2 rounded-md bg-zinc-900/75 px-1.5 font-mono text-[10px] text-white">{i + 1}{p !== i ? ` ← p${p + 1}` : ""}</span>
            <GripVertical className="absolute right-2 top-2 size-4 text-zinc-500 opacity-0 group-hover:opacity-100" />
            <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-0 transition group-hover:opacity-100">
              <button className="grid size-7 place-items-center rounded-md bg-zinc-900/75 text-white disabled:opacity-30" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Move earlier"><ArrowLeft className="size-3.5" /></button>
              <button className="grid size-7 place-items-center rounded-md bg-zinc-900/75 text-white disabled:opacity-30" disabled={i === order.length - 1} onClick={() => move(i, i + 1)} aria-label="Move later"><ArrowRight className="size-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn-ghost text-xs" onClick={pdf.reset}>Choose another PDF</button>
    </div>
  );
}

// ---------------- PDF → images ----------------
export function PdfToImages() {
  const pdf = usePdf();
  const [fmt, setFmt] = useState<"png" | "jpeg">("png");
  const [dpi, setDpi] = useState("144");
  const [progress, setProgress] = useState<number | null>(null);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to turn its pages into images");
  const count = pdf.doc.getPageCount();
  const name = baseName(pdf.file.name);

  const one = async (n: number) => {
    const { canvas } = await pageCanvas(pdf.file!, n, +dpi / 72);
    return canvasToBlob(canvas, `image/${fmt}`, 0.92);
  };
  const all = async () => {
    setProgress(0);
    const files: Record<string, Uint8Array> = {};
    for (let i = 1; i <= count; i++) {
      files[`${name}-page-${String(i).padStart(String(count).length, "0")}.${fmt === "jpeg" ? "jpg" : "png"}`] = new Uint8Array(await (await one(i)).arrayBuffer());
      setProgress(i / count);
    }
    downloadBlob(count === 1 ? new Blob([Object.values(files)[0] as BlobPart], { type: `image/${fmt}` }) : new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), count === 1 ? Object.keys(files)[0] : `${name}-pages.zip`);
    setProgress(null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{pdf.file.name} · {count} pages</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={pdf.reset}>Another PDF</button>}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} className="group relative" onClick={async () => downloadBlob(await one(i + 1), `${name}-page-${i + 1}.${fmt === "jpeg" ? "jpg" : "png"}`)} title="Download this page">
              <PdfPage file={pdf.file!} page={i + 1} renderWidth={140} className="rounded border border-border" />
              <span className="absolute inset-0 grid place-items-center rounded bg-black/40 text-white opacity-0 transition group-hover:opacity-100"><Download className="size-5" /></span>
              <span className="mt-1 block text-center font-mono text-[10px] text-muted">{i + 1}</span>
            </button>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Output">
          <div className="space-y-4">
            <div><span className="label">Format</span><Segmented value={fmt} onChange={setFmt} options={[{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }]} /></div>
            <div><span className="label">Resolution</span><Segmented value={dpi} onChange={setDpi} options={[{ value: "72", label: "72 dpi" }, { value: "144", label: "144" }, { value: "216", label: "216" }, { value: "300", label: "300" }]} /></div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={progress !== null} onClick={all}><Download className="size-4" /> {progress !== null ? `Rendering ${Math.round(progress * 100)}%` : count === 1 ? "Download image" : `Download all ${count} (ZIP)`}</button>
        <p className="text-xs text-muted">Click any page to save just that one.</p>
      </div>
    </div>
  );
}

// ---------------- Sign ----------------
const INKS = ["#111827", "#1d4ed8", "#0f766e"];

function SignaturePad({ onChange, ink }: { onChange: (png: string | null) => void; ink: string }) {
  const c = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  useEffect(() => {
    const cv = c.current!;
    cv.width = 900; cv.height = 300;
  }, []);
  const pos = (e: React.PointerEvent) => { const r = c.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * 300]; };
  return (
    <div>
      <canvas
        ref={c}
        className="h-36 w-full touch-none rounded-xl border border-dashed border-border-strong bg-white"
        onPointerDown={(e) => { try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ } drawing.current = true; const ctx = c.current!.getContext("2d")!; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); }}
        onPointerMove={(e) => { if (!drawing.current) return; const ctx = c.current!.getContext("2d")!; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round"; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); dirty.current = true; }}
        onPointerUp={() => { drawing.current = false; if (dirty.current) onChange(c.current!.toDataURL("image/png")); }}
      />
      <button className="btn-ghost mt-1 h-7 text-xs" onClick={() => { c.current!.getContext("2d")!.clearRect(0, 0, 900, 300); dirty.current = false; onChange(null); }}>Clear</button>
    </div>
  );
}

function typedSignature(text: string, ink: string) {
  const c = document.createElement("canvas");
  c.width = 900; c.height = 300;
  const ctx = c.getContext("2d")!;
  let size = 130;
  ctx.font = `italic ${size}px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive`;
  while (ctx.measureText(text).width > 840 && size > 30) { size -= 6; ctx.font = `italic ${size}px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive`; }
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 30, 160);
  return c.toDataURL("image/png");
}

export function SignPdf() {
  const pdf = usePdf();
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [ink, setInk] = useState(INKS[0]);
  const [typed, setTyped] = useState("");
  const [drawn, setDrawn] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pos, setPos] = useState({ x: 0.55, y: 0.8, w: 0.32 });
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ dx: number; dy: number } | null>(null);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to sign");
  const count = pdf.doc.getPageCount();
  const sig = mode === "draw" ? drawn : typed.trim() ? typedSignature(typed.trim(), ink) : null;
  const pg = pdf.doc.getPage(Math.min(page, count) - 1);
  const { width: pw, height: ph } = pg.getSize();

  const save = async () => {
    if (!sig) return;
    setBusy(true);
    const d = await pdf.fresh();
    const png = await d.embedPng(sig);
    const target = d.getPage(page - 1);
    const { width, height } = target.getSize();
    const w = pos.w * width, h = (w * png.height) / png.width;
    target.drawImage(png, { x: pos.x * width, y: height - pos.y * height - h, width: w, height: h });
    await pdf.save(d, "signed");
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Panel title={`Page ${page} of ${count} · drag the signature into place`} actions={<div className="flex items-center gap-1"><button className="btn-ghost size-8 px-0" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ArrowLeft className="size-4" /></button><button className="btn-ghost size-8 px-0" disabled={page >= count} onClick={() => setPage(page + 1)} aria-label="Next page"><ArrowRight className="size-4" /></button></div>}>
        <div
          ref={box}
          className="relative mx-auto max-w-md touch-none overflow-hidden rounded-md border border-border"
          style={{ aspectRatio: `${pw} / ${ph}` }}
          onPointerMove={(e) => {
            if (!dragging.current || !box.current) return;
            const r = box.current.getBoundingClientRect();
            setPos((p) => ({ ...p, x: Math.max(0, Math.min(1 - p.w, (e.clientX - r.left) / r.width - dragging.current!.dx)), y: Math.max(0, Math.min(0.97, (e.clientY - r.top) / r.height - dragging.current!.dy)) }));
          }}
          onPointerUp={() => (dragging.current = null)}
        >
          <PdfPage key={page} file={pdf.file} page={page} renderWidth={460} lazy={false} />
          {sig && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={sig}
              alt="Your signature"
              draggable={false}
              className="absolute cursor-move rounded outline outline-1 outline-dashed outline-accent/70"
              style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, width: `${pos.w * 100}%` }}
              onPointerDown={(e) => {
                const r = box.current!.getBoundingClientRect();
                try { (e.currentTarget.parentElement as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ }
                dragging.current = { dx: (e.clientX - r.left) / r.width - pos.x, dy: (e.clientY - r.top) / r.height - pos.y };
              }}
            />
          )}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Your signature">
          <div className="space-y-3">
            <Segmented value={mode} onChange={setMode} options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }]} />
            {mode === "draw" ? <SignaturePad onChange={setDrawn} ink={ink} /> : <input className="input h-11" placeholder="Type your name" value={typed} onChange={(e) => setTyped(e.target.value)} />}
            <div className="flex items-center gap-2"><span className="text-xs text-muted">Ink</span>{INKS.map((c) => <button key={c} onClick={() => setInk(c)} className={cn("size-6 rounded-full", ink === c && "ring-2 ring-accent ring-offset-2 ring-offset-surface")} style={{ background: c }} aria-label={`Ink ${c}`} />)}</div>
            <div><div className="flex justify-between"><span className="label">Size</span><span className="font-mono text-xs">{Math.round(pos.w * 100)}% of page width</span></div><input type="range" min={0.1} max={0.7} step={0.01} value={pos.w} onChange={(e) => setPos({ ...pos, w: +e.target.value })} className="w-full" /></div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!sig || busy} onClick={save}><Download className="size-4" /> {busy ? "Signing…" : "Download signed PDF"}</button>
        <button className="btn-ghost w-full text-xs" onClick={pdf.reset}>Choose another PDF</button>
        <p className="text-xs text-muted">Adds a visible signature image. It isn’t a certificate-based digital signature.</p>
      </div>
    </div>
  );
}

// ---------------- PDF → text ----------------
export function PdfToText() {
  const pdf = usePdf();
  const [text, setText] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<File | null>(null);
  const [markers, setMarkers] = useState(true);

  useEffect(() => {
    if (!pdf.file || loadedFor === pdf.file) return;
    let cancelled = false;
    const f = pdf.file;
    (async () => {
      const doc = await openPdf(f);
      const pages: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const tc = await (await doc.getPage(i)).getTextContent();
        pages.push(tc.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : "") : "")).join("").replace(/[ \t]+\n/g, "\n").trim());
      }
      if (!cancelled) { setLoadedFor(f); setText(JSON.stringify(pages)); }
    })().catch(() => !cancelled && setText(JSON.stringify([])));
    return () => { cancelled = true; };
  }, [pdf.file, loadedFor]);

  if (!pdf.file) return pdf.drop("Drop a PDF to extract its text");
  const pages: string[] = text ? JSON.parse(text) : [];
  const out = pages.map((p, i) => (markers ? `--- Page ${i + 1} ---\n${p}` : p)).join("\n\n");
  const words = out.match(/\S+/g)?.length ?? 0;

  return (
    <Panel
      title={<span className="truncate">{pdf.file.name} · {pages.length} pages · {words.toLocaleString()} words</span>}
      actions={<><div className="w-40"><Toggle checked={markers} onChange={setMarkers} label="Page markers" /></div><CopyButton value={out} iconOnly /><button className="btn-ghost size-8 px-0" aria-label="Download .txt" onClick={() => downloadBlob(new Blob([out], { type: "text/plain" }), `${baseName(pdf.file!.name)}.txt`)}><Download className="size-4" /></button></>}
    >
      {text === null ? <div className="h-96 animate-pulse rounded-xl bg-surface-2" /> : words === 0 ? (
        <ErrorNote>No selectable text found. This PDF is probably a scan (images of text), which needs OCR.</ErrorNote>
      ) : (
        <textarea readOnly className="textarea h-[32rem] resize-none font-sans text-sm" value={out} />
      )}
      <button className="btn-ghost mt-3 text-xs" onClick={() => { pdf.reset(); setText(null); setLoadedFor(null); }}>Choose another PDF</button>
    </Panel>
  );
}

// ---------------- N-up / page size ----------------
const SHEETS = { a4: [595.28, 841.89], letter: [612, 792], a3: [841.89, 1190.55], legal: [612, 1008] } as const;

export function NupPdf() {
  const pdf = usePdf();
  const [per, setPer] = useState("2");
  const [sheet, setSheet] = useState<keyof typeof SHEETS>("a4");
  const [border, setBorder] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to put several pages on each sheet");
  const count = pdf.doc.getPageCount();
  const n = +per;
  const [c, r] = n === 1 ? [1, 1] : n === 2 ? [1, 2] : n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3];
  // 2-up reads best on a landscape sheet with pages side by side.
  const landscape = n === 2;

  const run = async () => {
    setBusy(true);
    const src = await pdf.fresh();
    const out = await PDFDocument.create();
    const [sw0, sh0] = SHEETS[sheet];
    const [SW, SH] = landscape ? [sh0, sw0] : [sw0, sh0];
    const [cols, rows] = landscape ? [2, 1] : [c, r];
    const margin = 18, gap = 10;
    const cellW = (SW - margin * 2 - gap * (cols - 1)) / cols, cellH = (SH - margin * 2 - gap * (rows - 1)) / rows;
    const embedded = await out.embedPages(src.getPages());
    for (let i = 0; i < embedded.length; i += cols * rows) {
      const page = out.addPage([SW, SH]);
      embedded.slice(i, i + cols * rows).forEach((ep, k) => {
        const s = Math.min(cellW / ep.width, cellH / ep.height);
        const w = ep.width * s, h = ep.height * s;
        const cx = margin + (k % cols) * (cellW + gap), cy = SH - margin - (Math.floor(k / cols) + 1) * cellH - Math.floor(k / cols) * gap;
        const x = cx + (cellW - w) / 2, y = cy + (cellH - h) / 2;
        page.drawPage(ep, { x, y, width: w, height: h });
        if (border) page.drawRectangle({ x, y, width: w, height: h, borderWidth: 0.5, borderColor: rgb(0.6, 0.6, 0.65) });
      });
    }
    await pdf.save(out, n === 1 ? sheet : `${n}-up`);
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{pdf.file.name} · {count} pages → {Math.ceil(count / n)} sheets</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={pdf.reset}>Another PDF</button>}>
        <div className="mx-auto grid max-w-md gap-2 rounded-lg border border-border bg-white p-3" style={{ aspectRatio: landscape ? "1.414" : "0.707", gridTemplateColumns: `repeat(${landscape ? 2 : c}, 1fr)`, gridTemplateRows: `repeat(${landscape ? 1 : r}, 1fr)` }}>
          {Array.from({ length: Math.min(n, count) }, (_, i) => <div key={i} className="grid min-h-0 place-items-center overflow-hidden"><PdfPage file={pdf.file!} page={i + 1} renderWidth={landscape ? 200 : 200 / c} className={cn("max-h-full", border && "outline outline-1 outline-zinc-300")} /></div>)}
        </div>
        <p className="mt-2 text-center text-xs text-muted">Preview of the first sheet</p>
      </Panel>
      <div className="space-y-4">
        <Panel title="Layout">
          <div className="space-y-4">
            <div><span className="label">Pages per sheet</span><Segmented value={per} onChange={setPer} options={["1", "2", "4", "6", "9"].map((x) => ({ value: x, label: x }))} /></div>
            <div><span className="label">Sheet size</span><Segmented value={sheet} onChange={setSheet} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "a3", label: "A3" }, { value: "legal", label: "Legal" }]} /></div>
            <Toggle checked={border} onChange={setBorder} label="Thin border around pages" />
            <p className="text-xs text-muted">Choose 1 per sheet to resize every page to the same paper size. Text stays sharp and selectable.</p>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={run}><Download className="size-4" /> {busy ? "Building…" : "Download PDF"}</button>
      </div>
    </div>
  );
}
