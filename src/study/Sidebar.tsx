"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Bookmark, FileText, Highlighter, Layers, Search, SquareDashed, StickyNote, Strikethrough, Trash2Icon, Type, Underline, X } from "lucide-react";
import { PdfPage } from "@/components/preview/PdfPage";
import { cn } from "@/lib/utils";
import { COLORS, COLOR_KEYS, type ColorKey, type DocState, type Note, type TextBox } from "./types";

export type SideTab = "pages" | "notes" | "bookmarks" | "search";

type Props = {
  file: Blob;
  doc: PDFDocumentProxy;
  state: DocState;
  pageCount: number;
  current: number;
  tab: SideTab;
  setTab: (t: SideTab) => void;
  searchTerm: string;
  setSearchTerm: (s: string) => void;
  goTo: (page: number) => void;
  onDeleteMark: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onOpenNote: (n: Note) => void;
  onDeleteText: (id: string) => void;
  onOpenText: (t: TextBox) => void;
  onExportMd: () => void;
  onRemoveBookmark: (page: number) => void;
};

const TABS: { id: SideTab; label: string; icon: typeof Layers }[] = [
  { id: "pages", label: "Pages", icon: Layers },
  { id: "notes", label: "Notes", icon: Highlighter },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { id: "search", label: "Search", icon: Search },
];

export function StudySidebar(p: Props) {
  const counts = { notes: p.state.marks.length + p.state.notes.length + p.state.texts.length, bookmarks: p.state.bookmarks.length };
  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-surface max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-20 max-md:shadow-xl">
      <div className="grid grid-cols-4 gap-0.5 border-b border-border p-1.5">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => p.setTab(t.id)} className={cn("relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] transition", p.tab === t.id ? "bg-surface-2 font-medium text-fg" : "text-muted hover:text-fg")}>
            <t.icon className="size-4" />
            {t.label}
            {t.id !== "pages" && t.id !== "search" && counts[t.id] > 0 && <span className="absolute right-2 top-1 rounded-full bg-accent px-1 font-mono text-[9px] leading-tight text-accent-fg">{counts[t.id]}</span>}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {p.tab === "pages" && <PagesTab {...p} />}
        {p.tab === "notes" && <NotesTab {...p} />}
        {p.tab === "bookmarks" && <BookmarksTab {...p} />}
        {p.tab === "search" && <SearchTab {...p} />}
      </div>
    </aside>
  );
}

function PagesTab({ file, pageCount, current, goTo, state }: Props) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector(`[data-thumb="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);
  const annotated = useMemo(() => new Set([...state.marks.map((m) => m.page), ...state.notes.map((n) => n.page), ...state.strokes.map((s) => s.page), ...state.texts.map((t) => t.page)]), [state]);
  return (
    <div ref={list} className="grid grid-cols-2 gap-3 p-3">
      {Array.from({ length: pageCount }, (_, i) => {
        const n = i + 1;
        return (
          <button key={n} data-thumb={n} onClick={() => goTo(n)} className="group flex flex-col items-center gap-1">
            <span className={cn("relative block w-full overflow-hidden rounded-md border-2 transition", n === current ? "border-accent" : "border-transparent group-hover:border-border-strong")}>
              <PdfPage file={file} page={n} renderWidth={120} className="shadow-sm" />
              {state.bookmarks.includes(n) && <Bookmark className="absolute right-1 top-1 size-4 fill-accent text-accent" />}
            </span>
            <span className={cn("flex items-center gap-1 font-mono text-[11px]", n === current ? "text-accent" : "text-muted")}>
              {n}{annotated.has(n) && <span className="size-1.5 rounded-full bg-amber-400" title="Has annotations" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function NotesTab({ state, goTo, onDeleteMark, onDeleteNote, onOpenNote, onDeleteText, onOpenText, onExportMd }: Props) {
  const [filter, setFilter] = useState<ColorKey | "all">("all");
  const items = useMemo(() => {
    const all = [
      ...state.marks.map((m) => ({ type: "mark" as const, page: m.page, y: m.rects[0]?.[3] ?? 0, color: m.color, m })),
      ...state.notes.map((n) => ({ type: "note" as const, page: n.page, y: n.y, color: n.color, n })),
      ...state.texts.map((t) => ({ type: "text" as const, page: t.page, y: t.y, color: null, t })),
    ].filter((x) => filter === "all" || x.color === filter);
    return all.sort((a, b) => a.page - b.page || b.y - a.y);
  }, [state.marks, state.notes, state.texts, filter]);

  if (!state.marks.length && !state.notes.length && !state.texts.length) {
    return (
      <div className="p-6 text-center text-sm text-muted">
        <Highlighter className="mx-auto mb-2 size-6" />
        <p className="font-medium text-fg">No highlights yet</p>
        <p className="mt-1">Select text on a page to highlight it, or press N and click to add a sticky note.</p>
      </div>
    );
  }

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center gap-1">
        <button onClick={() => setFilter("all")} className={cn("rounded-full px-2 py-0.5 text-xs", filter === "all" ? "bg-surface-2 font-medium" : "text-muted")}>All</button>
        {COLOR_KEYS.map((c) => <button key={c} onClick={() => setFilter(c)} aria-label={`Only ${COLORS[c].label}`} className={cn("size-4 rounded-full border border-black/10", filter === c && "ring-2 ring-accent ring-offset-1 ring-offset-surface")} style={{ background: COLORS[c].hex }} />)}
        <button onClick={onExportMd} className="btn-ghost ml-auto h-7 px-2 text-xs" title="Download as Markdown"><FileText className="size-3.5" /> .md</button>
      </div>
      <div className="space-y-2">
        {items.map((it, i) => {
          const header = i === 0 || items[i - 1].page !== it.page ? <p className="pt-2 text-[11px] font-medium uppercase tracking-wider text-muted">Page {it.page}</p> : null;
          if (it.type === "text") {
            return (
              <div key={it.t.id}>
                {header}
                <div className="group relative rounded-lg border border-border p-2.5 hover:border-border-strong">
                  <button className="flex w-full gap-2 text-left" onClick={() => onOpenText(it.t)}>
                    <Type className="mt-0.5 size-3.5 shrink-0" style={{ color: it.t.color }} />
                    <span className="line-clamp-4 whitespace-pre-wrap text-[13px] leading-snug">{it.t.text}</span>
                  </button>
                  <button className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded text-muted opacity-0 hover:text-danger group-hover:opacity-100" onClick={() => onDeleteText(it.t.id)} aria-label="Delete text"><Trash2Icon className="size-3.5" /></button>
                </div>
              </div>
            );
          }
          if (it.type === "mark") {
            const Icon = it.m.area ? SquareDashed : it.m.kind === "highlight" ? Highlighter : it.m.kind === "underline" ? Underline : Strikethrough;
            return (
              <div key={it.m.id}>
                {header}
                <div className="group relative rounded-lg border border-border p-2.5 hover:border-border-strong">
                  <button className="block w-full text-left" onClick={() => goTo(it.page)}>
                    <p className={cn("line-clamp-4 border-l-[3px] pl-2 text-[13px] leading-snug", it.m.area && "italic text-muted")} style={{ borderColor: COLORS[it.color!].hex }}>{it.m.area ? "Area highlight (handwriting or image)" : it.m.text}</p>
                    {it.m.comment?.trim() && <p className="mt-1.5 pl-2.5 text-xs text-muted">↳ {it.m.comment}</p>}
                  </button>
                  <span className="absolute right-1.5 top-1.5 flex gap-0.5 opacity-0 transition group-hover:opacity-100">
                    <Icon className="mt-1 size-3.5 text-muted" />
                    <button className="grid size-6 place-items-center rounded text-muted hover:text-danger" onClick={() => onDeleteMark(it.m.id)} aria-label="Delete highlight"><Trash2Icon className="size-3.5" /></button>
                  </span>
                </div>
              </div>
            );
          }
          return (
            <div key={it.n.id}>
              {header}
              <div className="group relative rounded-lg border border-border p-2.5 hover:border-border-strong" style={{ background: `${COLORS[it.color!].hex}22` }}>
                <button className="flex w-full gap-2 text-left" onClick={() => onOpenNote(it.n)}>
                  <StickyNote className="mt-0.5 size-3.5 shrink-0" style={{ color: COLORS[it.color!].hex }} />
                  <span className="line-clamp-4 whitespace-pre-wrap text-[13px] leading-snug">{it.n.text || <span className="text-muted">Empty note</span>}</span>
                </button>
                <button className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded text-muted opacity-0 hover:text-danger group-hover:opacity-100" onClick={() => onDeleteNote(it.n.id)} aria-label="Delete note"><Trash2Icon className="size-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BookmarksTab({ state, file, goTo, onRemoveBookmark }: Props) {
  if (!state.bookmarks.length) {
    return (
      <div className="p-6 text-center text-sm text-muted">
        <Bookmark className="mx-auto mb-2 size-6" />
        <p className="font-medium text-fg">No bookmarks</p>
        <p className="mt-1">Press B or use the bookmark button to save the page you’re on.</p>
      </div>
    );
  }
  return (
    <div className="space-y-2 p-3">
      {state.bookmarks.map((b) => (
        <div key={b} className="group flex items-center gap-3 rounded-lg border border-border p-2 hover:border-border-strong">
          <button className="flex flex-1 items-center gap-3 text-left" onClick={() => goTo(b)}>
            <span className="w-10 overflow-hidden rounded border border-border"><PdfPage file={file} page={b} renderWidth={60} /></span>
            <span className="text-sm font-medium">Page {b}</span>
          </button>
          <button className="grid size-7 place-items-center rounded text-muted opacity-0 hover:text-danger group-hover:opacity-100" onClick={() => onRemoveBookmark(b)} aria-label="Remove bookmark"><X className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}

function SearchTab({ doc, searchTerm, setSearchTerm, goTo, pageCount }: Props) {
  const texts = useRef<Map<number, string>>(new Map());
  const [results, setResults] = useState<{ page: number; snippet: [string, string, string] }[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const term = searchTerm.trim().toLowerCase();
    if (term.length < 2) {
      const id = requestAnimationFrame(() => setResults([]));
      return () => cancelAnimationFrame(id);
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setSearching(true);
      const out: typeof results = [];
      for (let i = 1; i <= pageCount; i++) {
        let text = texts.current.get(i);
        if (text === undefined) {
          const tc = await (await doc.getPage(i)).getTextContent();
          text = tc.items.map((it) => ("str" in it ? it.str : "") + ("hasEOL" in it && it.hasEOL ? " " : "")).join("").replace(/\s+/g, " ");
          texts.current.set(i, text);
        }
        if (cancelled) return;
        const lower = text.toLowerCase();
        let from = 0, idx: number, perPage = 0;
        while ((idx = lower.indexOf(term, from)) !== -1 && perPage < 5) {
          out.push({ page: i, snippet: [`${idx > 40 ? "…" : ""}${text.slice(Math.max(0, idx - 40), idx)}`, text.slice(idx, idx + term.length), `${text.slice(idx + term.length, idx + term.length + 50)}…`] });
          from = idx + term.length;
          perPage++;
        }
      }
      if (!cancelled) { setResults(out); setSearching(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [searchTerm, doc, pageCount]);

  return (
    <div className="p-3">
      <div className="flex items-center gap-2 rounded-lg border border-border px-2.5 focus-within:border-accent">
        <Search className="size-4 text-muted" />
        <input autoFocus className="h-9 flex-1 bg-transparent text-sm outline-none" placeholder="Search this document" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        {searchTerm && <button onClick={() => setSearchTerm("")} aria-label="Clear search"><X className="size-4 text-muted" /></button>}
      </div>
      <p className="mt-2 text-xs text-muted">{searching ? "Searching…" : searchTerm.trim().length >= 2 ? `${results.length}${results.length >= 5 ? "+" : ""} result${results.length === 1 ? "" : "s"}` : "Type at least 2 characters"}</p>
      <div className="mt-2 space-y-1.5">
        {results.map((r, i) => (
          <button key={i} onClick={() => goTo(r.page)} className="block w-full rounded-lg border border-border p-2 text-left text-xs hover:border-accent">
            <span className="mb-0.5 block font-mono text-[10px] text-muted">Page {r.page}</span>
            {r.snippet[0]}<mark className="rounded bg-amber-300/60 px-0.5 text-fg">{r.snippet[1]}</mark>{r.snippet[2]}
          </button>
        ))}
      </div>
    </div>
  );
}
