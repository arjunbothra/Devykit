"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

/**
 * Lazy pdf.js loader for page previews. pdf.js (~1 MB) is only downloaded the
 * first time a PDF is previewed; the worker is served from this site.
 */
let lib: Promise<typeof import("pdfjs-dist")> | null = null;
export function pdfjs() {
  lib ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    return m;
  });
  return lib;
}

// One parsed document per Blob, shared by every thumbnail of that file.
const docs = new WeakMap<Blob, Promise<PDFDocumentProxy>>();

export function openPdf(file: Blob): Promise<PDFDocumentProxy> {
  let p = docs.get(file);
  if (!p) {
    p = (async () => {
      const { getDocument } = await pdfjs();
      // pdf.js transfers the buffer to its worker, so always hand it a fresh copy.
      const data = new Uint8Array(await file.arrayBuffer());
      return getDocument({ data, enableXfa: false, standardFontDataUrl: "/pdfjs/standard_fonts/", wasmUrl: "/pdfjs/wasm/" }).promise;
    })();
    p.catch(() => docs.delete(file));
    docs.set(file, p);
  }
  return p;
}

/**
 * Render one page (1-based) into `canvas` at `cssWidth` CSS pixels wide.
 * Returns a cancel function; a canvas may only run one render at a time, so
 * callers cancel the previous render before starting another.
 */
export function renderPage(file: Blob, pageNumber: number, canvas: HTMLCanvasElement, cssWidth: number, extraRotation = 0) {
  let cancelled = false;
  let cancelTask = () => {};
  const promise = (async () => {
    const doc = await openPdf(file);
    if (cancelled) return;
    const page = await doc.getPage(Math.min(Math.max(1, pageNumber), doc.numPages));
    if (cancelled) return;
    const rotation = (((page.rotate + extraRotation) % 360) + 360) % 360;
    const base = page.getViewport({ scale: 1, rotation });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr, rotation });
    // Draw offscreen, then copy, so the visible canvas never flashes blank mid-render.
    const off = document.createElement("canvas");
    off.width = Math.floor(viewport.width);
    off.height = Math.floor(viewport.height);
    const task = page.render({ canvas: off, viewport });
    cancelTask = () => task.cancel();
    await task.promise;
    if (cancelled) return;
    canvas.width = off.width;
    canvas.height = off.height;
    canvas.getContext("2d")!.drawImage(off, 0, 0);
  })().catch((e: Error) => {
    if (cancelled || e?.name === "RenderingCancelledException") return;
    throw e;
  });
  return { promise, cancel: () => { cancelled = true; cancelTask(); } };
}

export async function pageCount(file: Blob) {
  return (await openPdf(file)).numPages;
}

export const isPdf = (f: Blob & { name?: string }) => f.type === "application/pdf" || !!f.name?.toLowerCase().endsWith(".pdf");

/** Width ÷ height of a page as displayed (respects the page's own rotation). */
export async function pageAspect(file: Blob, pageNumber: number) {
  const page = await (await openPdf(file)).getPage(pageNumber);
  const v = page.getViewport({ scale: 1, rotation: page.rotate });
  return v.width / v.height;
}
