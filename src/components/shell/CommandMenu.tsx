"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { getCategory, getTool, searchTools, toolHref } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function CommandMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <CommandDialog onClose={onClose} />;
}

function CommandDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listRef = useRef<HTMLDivElement>(null);
  const results = searchTools(query);

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (slug: string) => {
    onClose();
    router.push(toolHref(getTool(slug)!));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) go(results[active].slug);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 p-4 pt-[12vh] backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-4 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search tools — try “pdf”, “compress”, “uuid”…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-border bg-surface-2 px-1.5 font-mono text-[11px] text-muted">esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted">No tools match “{query}”.</p>}
          {results.map((t, i) => {
            const cat = getCategory(t.category)!;
            return (
              <button
                key={t.slug}
                data-idx={i}
                onMouseMove={() => setActive(i)}
                onClick={() => go(t.slug)}
                className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === active && "bg-surface-2")}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", cat.tint)}>
                  <t.icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{t.name}</span>
                  <span className="block truncate text-xs text-muted">{t.description}</span>
                </span>
                {i === active ? <CornerDownLeft className="size-3.5 text-muted" /> : <span className="text-[11px] text-muted">{cat.name}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
