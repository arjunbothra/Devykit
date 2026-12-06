"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  hint?: string;
  className?: string;
  compact?: boolean;
};

/** Click-or-drop file picker used by every file-based tool. */
export function FileDrop({ onFiles, accept, multiple, title = "Drop a file here", hint, className, compact }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const handle = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition outline-none focus-visible:ring-4 focus-visible:ring-[var(--ring)]",
        over ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong hover:bg-surface-2/50",
        compact ? "gap-1 px-4 py-6" : "gap-3 px-6 py-14",
        className,
      )}
    >
      {!compact && (
        <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
          <Upload className="size-5" />
        </span>
      )}
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted">{hint ?? "or click to browse · processed on your device"}</p>
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => {
        handle(e.target.files);
        e.target.value = "";
      }} />
    </div>
  );
}
