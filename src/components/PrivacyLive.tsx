"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Trash2 } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { clearStudyLibrary, libraryStats } from "@/study/db";

const KEYS: { key: string; what: string }[] = [
  { key: "dk:favorites", what: "Tools you starred (tool names only)" },
  { key: "dk:recents", what: "The last few tools you opened (tool names only)" },
  { key: "dk:theme", what: "Your theme choice (light, dark or glass)" },
];

type Row = { key: string; what: string; bytes: number | null };

function readRows(): Row[] {
  return KEYS.map(({ key, what }) => {
    try {
      const v = localStorage.getItem(key);
      return { key, what, bytes: v === null ? null : new Blob([key + v]).size };
    } catch {
      return { key, what, bytes: null };
    }
  });
}

/** What DevyKit keeps in this browser, with a one-click erase. */
export function LocalData() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [erased, setErased] = useState(false);
  const [study, setStudy] = useState<{ count: number; bytes: number } | null>(null);

  useEffect(() => {
    // localStorage and IndexedDB only exist in the browser, so read them after mount.
    const id = requestAnimationFrame(() => setRows(readRows()));
    libraryStats().then(setStudy);
    return () => cancelAnimationFrame(id);
  }, []);

  const erase = async () => {
    try {
      KEYS.forEach(({ key }) => localStorage.removeItem(key));
    } catch {
      /* storage blocked: nothing to erase */
    }
    await clearStudyLibrary();
    setRows(readRows());
    setStudy({ count: 0, bytes: 0 });
    setErased(true);
    // Reload so open tabs of the app pick up the cleared favorites/theme.
    setTimeout(() => location.reload(), 900);
  };

  const total = (rows?.reduce((s, r) => s + (r.bytes ?? 0), 0) ?? 0) + (study?.bytes ?? 0);

  return (
    <div className="card overflow-hidden">
      <ul className="divide-y divide-border">
        {(rows ?? KEYS.map((k) => ({ ...k, bytes: null }))).map((r) => (
          <li key={r.key} className="flex items-center gap-3 px-4 py-3 text-sm">
            <code className="w-28 shrink-0 font-mono text-xs text-accent">{r.key}</code>
            <span className="flex-1 text-muted">{r.what}</span>
            <span className="font-mono text-xs">{r.bytes === null ? "not set" : formatBytes(r.bytes)}</span>
          </li>
        ))}
        <li className="flex items-center gap-3 px-4 py-3 text-sm">
          <code className="w-28 shrink-0 font-mono text-xs text-accent">Study library</code>
          <span className="flex-1 text-muted">PDFs you opened in DevyKit Study, plus your highlights, notes and bookmarks (IndexedDB)</span>
          <span className="font-mono text-xs">{!study ? "…" : study.count ? `${study.count} doc${study.count === 1 ? "" : "s"} · ${formatBytes(study.bytes)}` : "empty"}</span>
        </li>
      </ul>
      <div className="flex flex-wrap items-center gap-3 border-t border-border bg-surface-2/60 px-4 py-3">
        <span className="flex-1 text-sm text-muted">
          {rows ? `${formatBytes(total)} stored in this browser profile only. Never synced, never sent anywhere.` : "Checking…"}
        </span>
        <button className="btn-secondary text-danger" onClick={erase} disabled={!rows || total === 0 || erased}>
          <Trash2 className="size-4" /> {erased ? "Erased" : "Erase local data"}
        </button>
      </div>
    </div>
  );
}

type Cap = { name: string; why: string; ok: boolean | null };

async function canEncode(type: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new Promise<boolean>((r) => c.toBlob((b) => r(!!b && b.type === type), type));
}

/** Feature-detect what this browser supports, so people know why a tool may differ. */
export function Capabilities() {
  const [caps, setCaps] = useState<Cap[]>([
    { name: "Web Crypto", why: "Hashes, UUIDs, passwords and secret keys", ok: null },
    { name: "Canvas", why: "Compressing, converting, resizing and rotating images", ok: null },
    { name: "WebP encoding", why: "Saving images as WebP", ok: null },
    { name: "AVIF encoding", why: "Saving images as AVIF (optional)", ok: null },
    { name: "Clipboard", why: "One-click copy buttons", ok: null },
    { name: "EyeDropper", why: "Picking colors from your screen (optional)", ok: null },
  ]);

  useEffect(() => {
    (async () => {
      const results = [
        !!globalThis.crypto?.subtle && typeof crypto.getRandomValues === "function",
        !!document.createElement("canvas").getContext,
        await canEncode("image/webp"),
        await canEncode("image/avif"),
        !!navigator.clipboard?.writeText,
        "EyeDropper" in window,
      ];
      setCaps((c) => c.map((x, i) => ({ ...x, ok: results[i] })));
    })();
  }, []);

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {caps.map((c) => (
        <li key={c.name} className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3">
          <span
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
              c.ok === null ? "bg-surface-2" : c.ok ? "bg-success/15 text-success" : "bg-surface-2 text-muted",
            )}
          >
            {c.ok ? <Check className="size-3" /> : <Minus className="size-3" />}
          </span>
          <span>
            <span className="block text-sm font-medium">{c.name}</span>
            <span className="block text-xs text-muted">{c.ok === false ? "Not supported here: " : ""}{c.why}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
