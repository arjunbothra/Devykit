"use client";

import { useEffect, useRef, useState } from "react";
import { openPdf, renderPage } from "@/lib/pdfPreview";

/** All pages of a PDF stacked vertically, re-rendered when the blob or width changes. */
export function PdfView({ blob, zoom }: { blob: Blob; zoom: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState<{ n: number; aspect: number }[]>([]);
  // Keep showing the previous PDF until the new one has rendered.
  const [shown, setShown] = useState<Blob | null>(null);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      const doc = await openPdf(blob);
      const list: { n: number; aspect: number }[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const v = (await doc.getPage(i)).getViewport({ scale: 1 });
        list.push({ n: i, aspect: v.width / v.height });
      }
      if (live) { setPages(list); setShown(blob); }
    })().catch(() => {});
    return () => { live = false; };
  }, [blob]);

  const w = Math.max(200, Math.round((width - 32) * zoom));

  return (
    <div ref={box} className="h-full overflow-auto">
      <div className="flex flex-col items-center gap-4 p-4" style={{ minWidth: w + 32 }}>
        {shown && width > 0 && pages.map((p) => <Page key={p.n} blob={shown} n={p.n} width={w} aspect={p.aspect} />)}
      </div>
    </div>
  );
}

function Page({ blob, n, width, aspect }: { blob: Blob; n: number; width: number; aspect: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const job = renderPage(blob, n, canvas.current!, width);
    job.promise.catch(() => {});
    return () => job.cancel();
  }, [blob, n, width]);
  return <canvas ref={canvas} className="rounded-sm bg-white shadow-lg" style={{ width, height: width / aspect }} />;
}
