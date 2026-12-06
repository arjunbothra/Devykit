"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PdfPage } from "./PdfPage";
import { PreviewDialog } from "./FilePreview";

type Props = {
  file: File;
  /** 1-based page number. */
  page: number;
  tone?: "none" | "accent" | "danger";
  /** Small caption under the page, e.g. "file 2" or "+90°". */
  caption?: string;
  /** Visual-only rotation (degrees) applied with CSS, e.g. pending rotations. */
  turn?: number;
  onClick?: () => void;
  title?: string;
  children?: React.ReactNode;
};

/** A real rendered PDF page in a selectable grid, with an enlarge button. */
export function PageTile({ file, page, tone = "none", caption, turn = 0, onClick, title, children }: Props) {
  const [open, setOpen] = useState(false);
  const sideways = turn % 180 !== 0;

  return (
    <div className="group relative flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={cn(
          "relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-lg border-2 bg-surface-2/60 p-1 transition outline-none focus-visible:ring-4 focus-visible:ring-[var(--ring)]",
          tone === "accent" ? "border-accent" : tone === "danger" ? "border-danger" : "border-transparent hover:border-border-strong",
          !onClick && "cursor-default",
        )}
      >
        <div className="w-full transition-transform duration-300" style={{ transform: `rotate(${turn}deg) scale(${sideways ? 0.75 : 1})` }}>
          <PdfPage file={file} page={page} renderWidth={160} className="rounded-sm shadow-sm ring-1 ring-black/5" />
        </div>
        {tone === "danger" && <span className="absolute inset-0 bg-danger/25" />}
        {tone === "accent" && <span className="absolute inset-0 bg-accent/10" />}
        {children}
        <span className={cn("absolute bottom-1.5 left-1.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium shadow-sm", tone === "accent" ? "bg-accent text-accent-fg" : tone === "danger" ? "bg-danger text-white" : "bg-zinc-900/75 text-white")}>{page}</span>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-zinc-900/75 text-white opacity-0 shadow transition hover:bg-zinc-900 focus:opacity-100 group-hover:opacity-100"
        aria-label={`Enlarge page ${page}`}
        title="Enlarge"
      >
        <Maximize2 className="size-3.5" />
      </button>
      {caption !== undefined && <span className="h-3.5 font-mono text-[10px] text-muted">{caption}</span>}
      {open && <PreviewDialog file={file} initialPage={page} onClose={() => setOpen(false)} />}
    </div>
  );
}
