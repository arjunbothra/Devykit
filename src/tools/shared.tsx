"use client";

import { useEffect, useRef } from "react";
import { takePendingFile } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Receive a file handed over from the home page's universal drop zone. */
export function usePendingFile(onFile: (f: File) => void) {
  const cb = useRef(onFile);
  useEffect(() => {
    cb.current = onFile;
  });
  useEffect(() => {
    const f = takePendingFile();
    if (f) cb.current(f);
  }, []);
}

export function Panel({ title, actions, children, className }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      {(title || actions) && (
        <div className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-2">
          <h2 className="text-sm font-medium">{title}</h2>
          <div className="flex items-center gap-1.5">{actions}</div>
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string }) {
  return (
    <div className={cn("seg inline-flex rounded-lg border border-border bg-surface-2 p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 rounded-md px-3 text-sm transition",
            value === o.value ? "seg-on bg-surface font-medium text-fg shadow-sm" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/60 px-3 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("mt-0.5 font-mono text-lg font-medium tabular-nums", tone === "good" && "text-success", tone === "bad" && "text-danger")}>{value}</p>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-sm">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-5 w-9 rounded-full transition", checked ? "bg-accent" : "bg-border-strong")}
      >
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </label>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{children}</p>;
}
