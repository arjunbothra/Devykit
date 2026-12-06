"use client";
/* eslint-disable @next/next/no-img-element -- local blob previews */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Eye, File as FileIcon, FileText, Minus, Plus, X } from "lucide-react";
import { isPdf, pageAspect, pageCount } from "@/lib/pdfPreview";
import { cn, formatBytes } from "@/lib/utils";
import { PdfPage } from "./PdfPage";

type AnyFile = Blob & { name?: string };

/** Object URL for a blob, revoked automatically. */
export function useObjectUrl(blob: Blob | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    const id = requestAnimationFrame(() => setUrl(u));
    return () => { cancelAnimationFrame(id); URL.revokeObjectURL(u); setUrl(null); };
  }, [blob]);
  return url;
}

const isImage = (f: AnyFile) => f.type.startsWith("image/");
const isText = (f: AnyFile) => f.type.startsWith("text/") || /json|xml|javascript|csv|yaml/.test(f.type) || /\.(txt|md|csv|json|xml|ya?ml|log|css|html?|js|ts|sql)$/i.test(f.name ?? "");

/** Small square-ish thumbnail for any file: image, first PDF page, or a type icon. */
export function FileThumb({ file, className, onClick }: { file: AnyFile; className?: string; onClick?: () => void }) {
  const url = useObjectUrl(isImage(file) ? file : null);
  const inner = isImage(file) ? (
    url ? <img src={url} alt="" className="size-full object-cover" /> : <span className="size-full animate-pulse bg-surface-2" />
  ) : isPdf(file) ? (
    <PdfPage file={file} page={1} renderWidth={120} className="size-full [&_canvas]:h-full [&_canvas]:object-cover [&_canvas]:object-top" />
  ) : (
    <span className="grid size-full place-items-center bg-surface-2 text-muted">{isText(file) ? <FileText className="size-1/2" /> : <FileIcon className="size-1/2" />}</span>
  );
  const cls = cn("checker relative block shrink-0 overflow-hidden rounded-lg border border-border", className ?? "size-10");
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, "group cursor-zoom-in outline-none focus-visible:ring-4 focus-visible:ring-[var(--ring)]")} aria-label="Preview file">
      {inner}
      <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 transition group-hover:opacity-100"><Eye className="size-4" /></span>
    </button>
  ) : <span className={cls}>{inner}</span>;
}

/** A thumbnail that opens the full preview when clicked. */
export function PreviewThumb({ file, className, page }: { file: AnyFile; className?: string; page?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <FileThumb file={file} className={className} onClick={() => setOpen(true)} />
      {open && <PreviewDialog file={file} initialPage={page} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Button that opens the full preview for a file. */
export function PreviewButton({ file, label = "Preview", page, className }: { file: AnyFile; label?: string; page?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={cn("btn-ghost h-8 text-xs", className)} onClick={() => setOpen(true)}><Eye className="size-3.5" /> {label}</button>
      {open && <PreviewDialog file={file} initialPage={page} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Full-screen preview: PDFs page by page with zoom, images, or text. */
export function PreviewDialog({ file, onClose, initialPage = 1 }: { file: AnyFile; onClose: () => void; initialPage?: number }) {
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(1 / 1.414);
  const [viewport, setViewport] = useState({ w: 1200, h: 800 });
  const [text, setText] = useState<string | null>(null);
  const url = useObjectUrl(isImage(file) ? file : null);
  const pdf = isPdf(file);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pdf) pageCount(file).then(setPages, () => setPages(0));
    else if (!isImage(file) && isText(file)) file.slice(0, 200_000).text().then(setText);
  }, [file, pdf]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (pdf && (e.key === "ArrowRight" || e.key === "PageDown")) setPage((p) => Math.min(p + 1, pages || p));
      if (pdf && (e.key === "ArrowLeft" || e.key === "PageUp")) setPage((p) => Math.max(1, p - 1));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose, pdf, pages]);

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [page]);
  useEffect(() => { if (pdf) pageAspect(file, page).then(setAspect, () => {}); }, [file, page, pdf]);
  useEffect(() => {
    const measure = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    const id = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(id); window.removeEventListener("resize", measure); };
  }, []);

  // 100% = the whole page fits on screen (header, page strip and padding excluded).
  const availH = viewport.h - 56 - (pdf && pages > 1 ? 82 : 0) - 48;
  const fitWidth = Math.max(200, Math.min(viewport.w - 48, availH * aspect, 1100));
  const width = Math.round(fitWidth * zoom);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Preview of ${file.name ?? "file"}`}>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 bg-zinc-950/80 px-4 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{file.name ?? "Preview"} <span className="ml-2 text-xs font-normal text-white/50">{formatBytes(file.size)}</span></p>
        {pdf && pages > 0 && (
          <div className="flex items-center gap-1 text-sm">
            <button className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
            <span className="min-w-20 text-center font-mono text-xs">{page} / {pages}</span>
            <button className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="size-4" /></button>
          </div>
        )}
        {(pdf || isImage(file)) && (
          <div className="flex items-center gap-1">
            <button className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label="Zoom out"><Minus className="size-4" /></button>
            <button className="min-w-12 rounded-lg px-1 font-mono text-xs hover:bg-white/10" onClick={() => setZoom(1)} title="Fit to screen">{zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}</button>
            <button className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label="Zoom in"><Plus className="size-4" /></button>
          </div>
        )}
        <button className="grid size-9 place-items-center rounded-lg hover:bg-white/10" onClick={onClose} aria-label="Close preview"><X className="size-5" /></button>
      </header>
      <div ref={scroller} className="flex-1 overflow-auto p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {pdf ? (
          <div className="mx-auto shadow-2xl" style={{ width }}>
            <PdfPage key={page} file={file} page={page} renderWidth={width} lazy={false} className="rounded-sm" />
          </div>
        ) : isImage(file) ? (
          url && <img src={url} alt="" className="checker mx-auto rounded-lg shadow-2xl" style={{ maxWidth: zoom === 1 ? "100%" : undefined, width: zoom === 1 ? undefined : `${zoom * 100}%`, maxHeight: zoom === 1 ? "100%" : undefined }} />
        ) : text !== null ? (
          <pre className="mx-auto max-w-4xl whitespace-pre-wrap break-words rounded-xl bg-zinc-950 p-5 font-mono text-[13px] leading-relaxed text-zinc-100">{text}{file.size > 200_000 && "\n\n… (preview shows the first 200 KB)"}</pre>
        ) : (
          <div className="grid h-full place-items-center text-center text-white/70">
            <div><FileIcon className="mx-auto mb-3 size-10" />No preview for this file type.<p className="mt-1 text-sm text-white/40">{file.type || "Unknown type"} · {formatBytes(file.size)}</p></div>
          </div>
        )}
      </div>
      {pdf && pages > 1 && (
        <footer className="flex shrink-0 gap-2 overflow-x-auto border-t border-white/10 bg-zinc-950/80 p-2">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} className={cn("w-12 shrink-0 overflow-hidden rounded border-2 transition", page === i + 1 ? "border-accent" : "border-transparent opacity-60 hover:opacity-100")} aria-label={`Page ${i + 1}`}>
              <PdfPage file={file} page={i + 1} renderWidth={60} />
            </button>
          ))}
        </footer>
      )}
    </div>,
    document.body,
  );
}
