"use client";

import { useEffect, useRef, useState } from "react";
import { FileWarning } from "lucide-react";
import { renderPage } from "@/lib/pdfPreview";
import { cn } from "@/lib/utils";

type Props = {
  file: Blob;
  /** 1-based page number. */
  page: number;
  /** Width in CSS px to render at (the canvas then scales to its container). */
  renderWidth?: number;
  /** Extra clockwise rotation on top of the page's own rotation. */
  rotation?: number;
  className?: string;
  /** Only render once scrolled into view (for long page grids). */
  lazy?: boolean;
};

/** One PDF page rendered with pdf.js, with a skeleton while it draws. */
export function PdfPage({ file, page, renderWidth = 220, rotation = 0, className, lazy = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(!lazy);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (visible || !wrap.current) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setVisible(true), { rootMargin: "300px" });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible || !canvas.current) return;
    const job = renderPage(file, page, canvas.current, renderWidth, rotation);
    job.promise.then(() => setState("ready"), () => setState("error"));
    return () => job.cancel();
  }, [visible, file, page, renderWidth, rotation]);

  return (
    <div ref={wrap} className={cn("relative overflow-hidden bg-white", state !== "ready" && "aspect-[3/4]", className)}>
      <canvas ref={canvas} className={cn("block h-auto w-full", state !== "ready" && "invisible absolute")} />
      {state === "loading" && <div className="absolute inset-0 animate-pulse bg-surface-2" />}
      {state === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-surface-2 p-2 text-center text-[10px] text-muted">
          <span><FileWarning className="mx-auto mb-1 size-4" />No preview</span>
        </div>
      )}
    </div>
  );
}
