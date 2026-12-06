"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Bookmark, Highlighter, Lock, PenLine, Search, StickyNote, Timer, Trash2Icon } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { PdfPage } from "@/components/preview/PdfPage";
import { openPdf } from "@/lib/pdfPreview";
import { takePendingFile, trackRecent } from "@/lib/store";
import { formatBytes } from "@/lib/utils";
import { deleteDoc, fileId, getFile, getMeta, listDocs, putFile, putMeta } from "./db";
import { Reader } from "./Reader";
import type { DocMeta } from "./types";

const FEATURES = [
  { icon: Highlighter, title: "Highlight in 5 colours", body: "Plus underline and strikethrough" },
  { icon: StickyNote, title: "Sticky notes and comments", body: "Anywhere on the page" },
  { icon: PenLine, title: "Pen and eraser", body: "Circle, underline, draw arrows" },
  { icon: Search, title: "Search and bookmarks", body: "Find and jump in seconds" },
  { icon: Timer, title: "Focus timer", body: "Pomodoro built in" },
  { icon: BookOpen, title: "Resume anywhere", body: "Progress and notes auto-saved" },
];

const ago = (t: number) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

function LibraryCard({ m, onOpen, onDelete }: { m: DocMeta; onOpen: () => void; onDelete: () => void }) {
  const [file, setFile] = useState<Blob | null>(null);
  useEffect(() => { getFile(m.id).then((f) => f && setFile(f)); }, [m.id]);
  const pct = Math.round((m.visitedCount / Math.max(1, m.pages)) * 100);
  return (
    <div className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg hover:shadow-black/[0.04]">
      <button onClick={onOpen} className="block text-left">
        <div className="relative h-44 overflow-hidden border-b border-border bg-surface-2 px-6 pt-5">
          {file ? <PdfPage file={file} page={1} renderWidth={220} className="rounded-t-md shadow-md" /> : <div className="h-full rounded-t-md bg-surface" />}
        </div>
        <div className="p-3.5">
          <p className="line-clamp-2 text-sm font-medium leading-snug" title={m.name}>{m.name}</p>
          <p className="mt-1 text-xs text-muted">{m.pages} pages · {formatBytes(m.size)} · {ago(m.openedAt)}</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
            <span className="font-mono text-[11px] text-muted">{pct}%</span>
          </div>
          <p className="mt-2 flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1"><Highlighter className="size-3" />{m.annotationCount}</span>
            <span className="flex items-center gap-1"><Bookmark className="size-3" />p. {m.lastPage}</span>
          </p>
        </div>
      </button>
      <button
        onClick={() => { if (confirm(`Remove “${m.name}” and its notes from this browser? This can’t be undone.`)) onDelete(); }}
        className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-surface/90 text-muted opacity-0 shadow-sm transition hover:text-danger group-hover:opacity-100"
        aria-label={`Remove ${m.name}`}
      >
        <Trash2Icon className="size-4" />
      </button>
    </div>
  );
}

export default function StudyApp() {
  const [docs, setDocs] = useState<DocMeta[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(() => listDocs().then(setDocs).catch(() => { setDocs([]); setError("Your browser blocked local storage, so documents can’t be saved here. Try a normal (non-private) window."); }), []);

  const open = useCallback((id: string | null, push = true) => {
    setOpenId(id);
    if (push) history.pushState({ study: id }, "", id ? `/study?doc=${id}` : "/study");
    if (!id) refresh();
  }, [refresh]);

  const add = useCallback(async (files: File[]) => {
    setError("");
    const pdfs = files.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (!pdfs.length) { setError("Choose a PDF file."); return; }
    setAdding(true);
    let last: string | null = null;
    for (const f of pdfs) {
      try {
        const id = await fileId(f);
        const existing = await getMeta(id);
        if (!existing) {
          const d = await openPdf(f);
          await putFile(id, f);
          await putMeta({ id, name: f.name, size: f.size, pages: d.numPages, addedAt: Date.now(), openedAt: Date.now(), lastPage: 1, visitedCount: 0, annotationCount: 0 });
        }
        last = id;
      } catch (e) {
        setError((e as Error)?.name === "PasswordException" ? `“${f.name}” is password-protected. Unlock it first.` : `Couldn’t open “${f.name}”.`);
      }
    }
    setAdding(false);
    await refresh();
    if (last && pdfs.length === 1) open(last);
  }, [open, refresh]);

  useEffect(() => {
    trackRecent("study");
    const fromUrl = new URLSearchParams(location.search).get("doc");
    // Load right away (not on an animation frame, which never fires in background tabs).
    let alive = true;
    Promise.resolve().then(() => {
      if (!alive) return;
      const pending = takePendingFile();
      if (pending) add([pending]);
      else if (fromUrl) open(fromUrl, false);
      refresh();
    });
    const onPop = () => setOpenId(new URLSearchParams(location.search).get("doc"));
    window.addEventListener("popstate", onPop);
    return () => { alive = false; window.removeEventListener("popstate", onPop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (openId) return <Reader key={openId} id={openId} onClose={() => open(null)} />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip w-fit"><BookOpen className="size-3" /> DevyKit Study</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Study your PDFs, privately.</h1>
          <p className="mt-2 max-w-2xl text-muted">Open lecture notes, papers or books, then highlight, annotate and draw on them. Everything is saved in this browser, so you can close the tab and pick up right where you left off.</p>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted"><Lock className="size-3.5" /> Files never leave this device</p>
      </div>

      <div className="mt-8">
        <FileDrop accept="application/pdf,.pdf" multiple onFiles={add} compact={!!docs?.length} title={adding ? "Adding to your library…" : docs?.length ? "Add another PDF" : "Drop a PDF to start studying"} hint="Lecture notes, textbooks, papers · stays on your device" />
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>

      {docs && docs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Your library</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {docs.map((m) => <LibraryCard key={m.id} m={m} onOpen={() => open(m.id)} onDelete={async () => { await deleteDoc(m.id); refresh(); }} />)}
          </div>
        </section>
      )}

      <section className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card flex items-start gap-3 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><f.icon className="size-4" /></span>
            <span><span className="block text-sm font-medium">{f.title}</span><span className="block text-xs text-muted">{f.body}</span></span>
          </div>
        ))}
      </section>
      <p className="mt-6 text-xs text-muted">Shortcuts: V select · H highlight · U underline · S strike · N note · P pen · E eraser · B bookmark · J/K next and previous page · F focus mode · ⌘Z undo · ⌘F search</p>
    </div>
  );
}
