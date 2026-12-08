"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Maximize, Minimize, X, ZoomIn, ZoomOut } from "lucide-react";

const MIN = 0.5;
const MAX = 3;
const STEP = 0.25;

/**
 * A full-window, image-viewer style overlay for looking at a document page by
 * page: dark backdrop, zoom, optional browser full screen, Esc to close.
 * `children` gets the zoom (1 = whole page fits the screen) and renders the pages.
 */
export function FullscreenViewer({
  title, onClose, onDownload, children,
}: {
  title: string;
  onClose: () => void;
  onDownload?: () => void;
  children: (zoom: number) => React.ReactNode;
}) {
  const [zoom, setZoom] = useState(1);
  const [native, setNative] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Callers pass a new onClose each render; keep the latest without re-running setup
  // (re-running would drop browser full screen whenever the page behind re-renders).
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  const zoomBy = (d: number) => setZoom((z) => Math.min(MAX, Math.max(MIN, +(z + d).toFixed(2))));

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Take focus from whatever was behind (e.g. the code editor) so keys don't type into it.
    const before = document.activeElement as HTMLElement | null;
    root.current?.focus();
    const key = (e: KeyboardEvent) => {
      // While in browser full screen, the browser's own Esc exits that first.
      if (e.key === "Escape" && !document.fullscreenElement) close.current();
      else if (e.key === "+" || e.key === "=") zoomBy(STEP);
      else if (e.key === "-") zoomBy(-STEP);
      else if (e.key === "0") setZoom(1);
    };
    const fs = () => setNative(!!document.fullscreenElement);
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      before?.focus?.();
    };
  }, []);

  const toggleNative = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.getElementById("fs-viewer")?.requestFullscreen().catch(() => {});
  };

  const btn = "grid size-9 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-30";

  return createPortal(
    <div ref={root} tabIndex={-1} id="fs-viewer" role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[200] flex flex-col bg-zinc-950/95 outline-none backdrop-blur-md">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-white/10 px-3 text-white">
        <p className="min-w-0 flex-1 truncate pl-1 text-sm font-medium">{title}</p>
        <button className={btn} onClick={() => zoomBy(-STEP)} disabled={zoom <= MIN} aria-label="Zoom out" title="Zoom out (−)"><ZoomOut className="size-4" /></button>
        <button className="h-9 w-14 rounded-lg text-xs tabular-nums text-white/80 hover:bg-white/10 hover:text-white" onClick={() => setZoom(1)} title="Fit to screen (0)">{Math.round(zoom * 100)}%</button>
        <button className={btn} onClick={() => zoomBy(STEP)} disabled={zoom >= MAX} aria-label="Zoom in" title="Zoom in (+)"><ZoomIn className="size-4" /></button>
        <span className="mx-1 h-5 w-px bg-white/15" />
        {onDownload && <button className={btn} onClick={onDownload} aria-label="Download PDF" title="Download PDF"><Download className="size-4" /></button>}
        <button className={btn} onClick={toggleNative} aria-label={native ? "Exit full screen" : "Full screen"} title={native ? "Exit full screen" : "Full screen"}>
          {native ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
        </button>
        <button className={btn} onClick={onClose} aria-label="Close preview" title="Close (Esc)"><X className="size-5" /></button>
      </div>
      <div className="min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {children(zoom)}
      </div>
    </div>,
    document.body,
  );
}
