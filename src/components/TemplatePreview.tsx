"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { FullscreenViewer } from "./FullscreenViewer";

/** "Preview" button that opens a template's page image full screen. */
export function TemplatePreview({ name, src, aspect, pdf }: { name: string; src: string; aspect: number; pdf: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn-secondary h-10 px-3" onClick={() => setOpen(true)} title="Preview full screen">
        <Eye className="size-4" /> Preview
      </button>
      {open && (
        <FullscreenViewer
          title={`${name} resume template`}
          onClose={() => setOpen(false)}
          onDownload={() => { const a = document.createElement("a"); a.href = pdf; a.download = `${name.toLowerCase().replace(/\s+/g, "-")}-template.pdf`; a.click(); }}
        >
          {(zoom) => (
            <div className="h-full overflow-auto">
              <div className="flex min-h-full p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${name} resume template, full page`}
                  className="m-auto max-w-none rounded-sm bg-white shadow-2xl"
                  style={{ width: `calc(min(100vw - 32px, (100dvh - 88px) * ${aspect}) * ${zoom})` }}
                />
              </div>
            </div>
          )}
        </FullscreenViewer>
      )}
    </>
  );
}
