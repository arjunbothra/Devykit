"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { FileDrop } from "./FileDrop";
import { TOOLS, getCategory, toolHref, type Tool } from "@/lib/tools";
import { setPendingFile } from "@/lib/store";
import { PreviewThumb } from "@/components/preview/FilePreview";
import { cn, formatBytes } from "@/lib/utils";

/** Drop any file and get pointed at the tools that can handle it. */
export function UniversalDrop() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const matches: Tool[] = file ? TOOLS.filter((t) => t.accepts?.(file)) : [];

  const open = (slug: string) => {
    if (!file) return;
    setPendingFile(file);
    router.push(toolHref(TOOLS.find((t) => t.slug === slug)!));
  };

  if (!file) {
    return (
      <FileDrop
        onFiles={(f) => setFile(f[0])}
        title="Drop anything — we’ll suggest the right tool"
        hint="Images, PDFs, JSON or text · nothing leaves this device"
        className="h-full min-h-56"
      />
    );
  }

  return (
    <div className="card flex h-full min-h-56 flex-col p-5">
      <div className="flex items-center gap-3">
        <PreviewThumb file={file} className="size-14 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted">{formatBytes(file.size)} · {file.type || "unknown type"}</p>
        </div>
        <button className="btn-ghost h-8 text-xs" onClick={() => setFile(null)}>Clear</button>
      </div>
      <div className="mt-4 flex-1 space-y-1.5">
        {matches.length === 0 && <p className="text-sm text-muted">No tool handles this file type yet.</p>}
        {matches.map((t) => {
          const cat = getCategory(t.category)!;
          return (
            <button
              key={t.slug}
              onClick={() => open(t.slug)}
              className="group flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-left transition hover:border-accent hover:bg-accent-soft"
            >
              <span className={cn("grid size-7 place-items-center rounded-lg", cat.tint)}>
                <t.icon className="size-3.5" />
              </span>
              <span className="flex-1 text-sm font-medium">{t.name}</span>
              <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
