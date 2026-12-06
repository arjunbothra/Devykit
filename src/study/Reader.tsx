"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  ArrowLeft, Bookmark, BookmarkCheck, ChevronDown, Coffee, Copy, Download, Eraser, FileDown, FileText, Highlighter, Maximize2, Minimize2,
  Droplet, Moon, MousePointer2, Paintbrush, PanelLeft, PenLine, Search, SquareDashed, StickyNote, Strikethrough, Sun, Trash2Icon, Type, Underline, Undo2, ZoomIn, ZoomOut,
} from "lucide-react";
import { openPdf } from "@/lib/pdfPreview";
import { cn } from "@/lib/utils";
import { getFile, getMeta, getState, putMeta, putState } from "./db";
import { downloadMarkdown, exportAnnotatedPdf, notesMarkdown } from "./exportPdf";
import { PageView, type Viewport } from "./PageView";
import { StudySidebar, type SideTab } from "./Sidebar";
import { StudyTimer } from "./Timer";
import { eraseAt } from "./erase";
import { COLORS, COLOR_KEYS, DEFAULT_OPACITY, PEN_COLORS, type ColorKey, type DocMeta, type DocState, type EraserMode, type Mark, type MarkKind, type Note, type Rect, type Stroke, type TextBox, type Theme, type Tool, uid } from "./types";

const TOOLS: { id: Tool; label: string; key: string; icon: typeof Highlighter }[] = [
  { id: "select", label: "Select", key: "V", icon: MousePointer2 },
  { id: "highlight", label: "Highlight text", key: "H", icon: Highlighter },
  { id: "marker", label: "Marker (freehand highlight, Shift = straight)", key: "M", icon: Paintbrush },
  { id: "area", label: "Area highlight (drag a box)", key: "A", icon: SquareDashed },
  { id: "underline", label: "Underline", key: "U", icon: Underline },
  { id: "strike", label: "Strikethrough", key: "S", icon: Strikethrough },
  { id: "text", label: "Add text", key: "T", icon: Type },
  { id: "note", label: "Sticky note", key: "N", icon: StickyNote },
  { id: "pen", label: "Pen", key: "P", icon: PenLine },
  { id: "eraser", label: "Eraser", key: "E", icon: Eraser },
];
const THEMES: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "sepia", label: "Sepia", icon: Coffee },
  { id: "night", label: "Night", icon: Moon },
];
const ZOOMS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 2.5, 3];
const TEXT_COLORS = ["#111827", "#ef4444", "#2563eb", "#16a34a", "#a855f7"];

/** Merge per-span selection boxes into one box per line. */
function mergeRects(rects: Rect[]): Rect[] {
  const sorted = [...rects].sort((a, b) => b[3] - a[3] || a[0] - b[0]);
  const out: Rect[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last) {
      const overlap = Math.min(last[3], r[3]) - Math.max(last[1], r[1]);
      const minH = Math.min(last[3] - last[1], r[3] - r[1]);
      if (overlap > minH * 0.5 && r[0] <= last[2] + 4) {
        last[0] = Math.min(last[0], r[0]); last[1] = Math.min(last[1], r[1]);
        last[2] = Math.max(last[2], r[2]); last[3] = Math.max(last[3], r[3]);
        continue;
      }
    }
    out.push([...r] as Rect);
  }
  return out;
}

type Popover = { x: number; y: number };

export function Reader({ id, onClose }: { id: string; onClose: () => void }) {
  const [meta, setMeta] = useState<DocMeta | null>(null);
  const [file, setFile] = useState<Blob | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [st, setSt] = useState<DocState | null>(null);
  const [error, setError] = useState("");
  const history = useRef<DocState[]>([]);

  const [tool, setTool] = useState<Tool>("select");
  const [color, setColor] = useState<ColorKey>("yellow");
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [penWidth, setPenWidth] = useState(2);
  const [opacity, setOpacity] = useState(DEFAULT_OPACITY);
  const [markerWidth, setMarkerWidth] = useState(14);
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [textSize, setTextSize] = useState(14);
  const [eraserMode, setEraserMode] = useState<EraserMode>("all");
  const [editTextId, setEditTextId] = useState<string | null>(null);
  const erasedThisGesture = useRef(false);

  // Close the open text box when the tool changes.
  const [prevTool, setPrevTool] = useState(tool);
  if (prevTool !== tool) {
    setPrevTool(tool);
    if (editTextId) setEditTextId(null);
  }
  const [sidebar, setSidebar] = useState(true);
  const [tab, setTab] = useState<SideTab>("pages");
  const [searchTerm, setSearchTerm] = useState("");
  const [current, setCurrent] = useState(1);
  const [focus, setFocus] = useState(false);
  const [selPop, setSelPop] = useState<Popover | null>(null);
  const [markPop, setMarkPop] = useState<(Popover & { id: string }) | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState("");

  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [rootW, setRootW] = useState(900);
  const vps = useRef(new Map<number, Viewport>());

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [m, f, s] = await Promise.all([getMeta(id), getFile(id), getState(id)]);
        if (!m || !f) throw new Error("This document isn’t in your library anymore.");
        const d = await openPdf(f);
        const all = await Promise.all(Array.from({ length: d.numPages }, (_, i) => d.getPage(i + 1).then((p) => { const v = p.getViewport({ scale: 1 }); return { w: v.width, h: v.height }; })));
        if (cancelled) return;
        setMeta(m); setFile(f); setDoc(d); setSizes(all); setSt(s); setCurrent(s.lastPage);
        putMeta({ ...m, openedAt: Date.now() });
      } catch (e) {
        const msg = (e as Error)?.name === "PasswordException" ? "This PDF is password-protected. Unlock it first, then open it here." : (e as Error).message || "Couldn’t open this PDF.";
        if (!cancelled) setError(msg);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // ---------- save (debounced) ----------
  useEffect(() => {
    if (!st || !meta) return;
    const t = setTimeout(() => {
      putState(id, st);
      putMeta({ ...meta, lastPage: st.lastPage, visitedCount: st.visited.length, annotationCount: st.marks.length + st.notes.length + st.strokes.length + st.texts.length, openedAt: Date.now() });
    }, 400);
    return () => clearTimeout(t);
  }, [st, meta, id]);

  const update = useCallback((fn: (s: DocState) => DocState, record = true) => {
    setSt((s) => {
      if (!s) return s;
      const next = fn(s);
      if (next === s) return s;
      if (record) history.current = [...history.current.slice(-49), s];
      return next;
    });
  }, []);
  const undo = useCallback(() => {
    const prev = history.current.pop();
    if (prev) setSt((s) => (s ? { ...prev, lastPage: s.lastPage, visited: s.visited, zoom: s.zoom, theme: s.theme } : s));
  }, []);

  const toast = (m: string) => { setFlash(m); setTimeout(() => setFlash(""), 1600); };

  // ---------- layout ----------
  useEffect(() => {
    if (!root) return;
    const ro = new ResizeObserver(([e]) => setRootW(e.contentRect.width));
    ro.observe(root);
    return () => ro.disconnect();
  }, [root]);

  const maxW = useMemo(() => Math.max(1, ...sizes.map((s) => s.w)), [sizes]);
  const fit = Math.max(0.2, Math.min(4, (rootW - 48) / maxW));
  const zoom = st?.zoom ?? 1;
  const scale = +(fit * zoom).toFixed(3);

  const scrollToPage = useCallback((n: number, smooth = true) => {
    const el = root?.querySelector(`[data-study-page="${n}"]`);
    el?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, [root]);

  // Resume where you left off.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !root || !sizes.length || !st) return;
    resumed.current = true;
    requestAnimationFrame(() => scrollToPage(st.lastPage, false));
  }, [root, sizes, st, scrollToPage]);

  // Keep the current page in view when zooming.
  const lastScale = useRef(scale);
  useEffect(() => {
    if (lastScale.current === scale || !resumed.current) return;
    lastScale.current = scale;
    const n = current;
    requestAnimationFrame(() => scrollToPage(n, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  // Track the page in view → progress + resume point.
  useEffect(() => {
    if (!root) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = root.getBoundingClientRect().top + root.clientHeight * 0.35;
        let page = 1;
        root.querySelectorAll<HTMLElement>("[data-study-page]").forEach((el) => { if (el.getBoundingClientRect().top <= mid) page = +el.dataset.studyPage!; });
        setCurrent(page);
        update((s) => (s.lastPage === page && s.visited.includes(page) ? s : { ...s, lastPage: page, visited: s.visited.includes(page) ? s.visited : [...s.visited, page] }), false);
      });
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => { root.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [root, update, sizes.length]);

  const registerViewport = useCallback((page: number, vp: Viewport | null) => {
    if (vp) vps.current.set(page, vp); else vps.current.delete(page);
  }, []);

  // ---------- selection → marks ----------
  const createMarks = useCallback((kind: MarkKind, c: ColorKey) => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !root) return;
    const text = sel.toString().trim();
    const pages = [...root.querySelectorAll<HTMLElement>("[data-study-page]")].map((el) => ({ n: +el.dataset.studyPage!, box: el.getBoundingClientRect() }));
    const rects = [...sel.getRangeAt(0).getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    const heights = rects.map((r) => r.height).sort((a, b) => a - b);
    const median = heights[Math.floor(heights.length / 2)] || 0;
    const byPage = new Map<number, Rect[]>();
    for (const r of rects) {
      if (r.height > median * 2.5) continue; // skip the end-of-content filler box
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const pg = pages.find((p) => cx >= p.box.left && cx <= p.box.right && cy >= p.box.top && cy <= p.box.bottom);
      const vp = pg && vps.current.get(pg.n);
      if (!pg || !vp) continue;
      const [ax, ay] = vp.convertToPdfPoint(r.left - pg.box.left, r.top - pg.box.top);
      const [bx, by] = vp.convertToPdfPoint(r.right - pg.box.left, r.bottom - pg.box.top);
      const rect: Rect = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)].map((v) => Math.round(v * 100) / 100) as Rect;
      byPage.set(pg.n, [...(byPage.get(pg.n) ?? []), rect]);
    }
    if (!byPage.size) return;
    const now = Date.now();
    const created: Mark[] = [...byPage.entries()].map(([page, rs], i) => ({ id: uid(), kind, page, rects: mergeRects(rs), color: c, text: i === 0 ? text : `(continued) ${text}`, ...(kind === "highlight" ? { opacity } : {}), createdAt: now }));
    update((s) => ({ ...s, marks: [...s.marks, ...created] }));
    sel.removeAllRanges();
    setSelPop(null);
  }, [root, update, opacity]);

  useEffect(() => {
    if (!root) return;
    const onUp = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("[data-popover]")) return;
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.toString().trim() || !root.contains(sel.anchorNode)) { setSelPop(null); return; }
        if (tool === "highlight" || tool === "underline" || tool === "strike") { createMarks(tool, color); return; }
        if (tool === "select") {
          const r = sel.getRangeAt(0).getBoundingClientRect();
          setMarkPop(null);
          setSelPop({ x: r.left + r.width / 2, y: r.top });
        }
      }, 0);
    };
    root.addEventListener("mouseup", onUp);
    root.addEventListener("touchend", onUp as unknown as EventListener);
    return () => { root.removeEventListener("mouseup", onUp); root.removeEventListener("touchend", onUp as unknown as EventListener); };
  }, [root, tool, color, createMarks]);

  // ---------- annotation callbacks ----------
  const onAddStroke = useCallback((s: Stroke) => update((x) => ({ ...x, strokes: [...x.strokes, s] })), [update]);
  const onAddMark = useCallback((m: Mark) => update((x) => ({ ...x, marks: [...x.marks, m] })), [update]);
  const onAddText = useCallback((t: TextBox) => update((x) => ({ ...x, texts: [...x.texts, t] })), [update]);
  const onUpdateText = useCallback((tid: string, patch: Partial<TextBox>, record = false) => update((x) => ({ ...x, texts: x.texts.map((t) => (t.id === tid ? { ...t, ...patch } : t)) }), record), [update]);
  // Whenever a text box stops being edited, drop it if it was left empty.
  const lastEdit = useRef<string | null>(null);
  useEffect(() => {
    const prev = lastEdit.current;
    lastEdit.current = editTextId;
    if (prev && prev !== editTextId) update((x) => (x.texts.some((t) => t.id === prev && !t.text.trim()) ? { ...x, texts: x.texts.filter((t) => t.id !== prev) } : x), false);
  }, [editTextId, update]);
  const onDeleteText = useCallback((tid: string) => update((x) => (x.texts.some((t) => t.id === tid) ? { ...x, texts: x.texts.filter((t) => t.id !== tid) } : x)), [update]);
  const onErase = useCallback((page: number, x: number, y: number, tol: number, first: boolean) => {
    if (first) erasedThisGesture.current = false;
    setSt((s) => {
      if (!s) return s;
      const next = eraseAt(s, page, x, y, tol, eraserMode);
      if (!next) return s;
      // One undo step per eraser drag, however much it wipes.
      if (!erasedThisGesture.current) { history.current = [...history.current.slice(-49), s]; erasedThisGesture.current = true; }
      return next;
    });
  }, [eraserMode]);
  const onAddNote = useCallback((n: Note) => update((x) => ({ ...x, notes: [...x.notes, n] })), [update]);
  const onUpdateNote = useCallback((nid: string, patch: Partial<Note>) => update((x) => ({ ...x, notes: x.notes.map((n) => (n.id === nid ? { ...n, ...patch } : n)) }), false), [update]);
  const onDeleteNote = useCallback((nid: string) => { update((x) => ({ ...x, notes: x.notes.filter((n) => n.id !== nid) })); setOpenNoteId(null); }, [update]);
  const onMarkClick = useCallback((m: Mark, x: number, y: number) => { setSelPop(null); setMarkPop({ id: m.id, x, y }); }, []);
  const onEraseMark = useCallback((mid: string) => update((x) => ({ ...x, marks: x.marks.filter((m) => m.id !== mid) })), [update]);
  const patchMark = (mid: string, patch: Partial<Mark>, record = true) => update((x) => ({ ...x, marks: x.marks.map((m) => (m.id === mid ? { ...m, ...patch } : m)) }), record);

  const toggleBookmark = useCallback(() => update((s) => ({ ...s, bookmarks: s.bookmarks.includes(current) ? s.bookmarks.filter((b) => b !== current) : [...s.bookmarks, current].sort((a, b) => a - b) })), [current, update]);
  const setZoom = useCallback((z: number) => update((s) => ({ ...s, zoom: z }), false), [update]);
  const zoomStep = useCallback((dir: 1 | -1) => {
    const i = ZOOMS.findIndex((z) => z >= zoom - 0.001);
    setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? 3 : i) + dir))]);
  }, [zoom, setZoom]);

  // ---------- keyboard shortcuts ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [contenteditable]")) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
      if (mod && e.key.toLowerCase() === "f") { e.preventDefault(); setSidebar(true); setTab("search"); return; }
      if (mod) return;
      const k = e.key.toLowerCase();
      const found = TOOLS.find((x) => x.key.toLowerCase() === k);
      if (found) { setTool(found.id); return; }
      if (k === "b") toggleBookmark();
      else if (k === "[") setOpacity((o) => Math.max(0.1, +(o - 0.1).toFixed(2)));
      else if (k === "]") setOpacity((o) => Math.min(0.9, +(o + 0.1).toFixed(2)));
      else if (k === "+" || k === "=") zoomStep(1);
      else if (k === "-") zoomStep(-1);
      else if (k === "0") setZoom(1);
      else if (k === "j") scrollToPage(Math.min(sizes.length, current + 1));
      else if (k === "k") scrollToPage(Math.max(1, current - 1));
      else if (k === "f") setFocus((f) => !f);
      else if (k === "escape") { setSelPop(null); setMarkPop(null); setOpenNoteId(null); setEditTextId(null); setFocus(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, toggleBookmark, zoomStep, setZoom, scrollToPage, current, sizes.length]);

  // ---------- per-page annotation slices (stable for memoised pages) ----------
  const perPage = useMemo(() => {
    const map = new Map<number, { marks: Mark[]; notes: Note[]; strokes: Stroke[]; texts: TextBox[] }>();
    const get = (p: number) => { let v = map.get(p); if (!v) map.set(p, (v = { marks: [], notes: [], strokes: [], texts: [] })); return v; };
    st?.marks.forEach((m) => get(m.page).marks.push(m));
    st?.notes.forEach((n) => get(n.page).notes.push(n));
    st?.strokes.forEach((s) => get(s.page).strokes.push(s));
    st?.texts.forEach((t) => get(t.page).texts.push(t));
    return map;
  }, [st?.marks, st?.notes, st?.strokes, st?.texts]);
  const EMPTY = useMemo(() => ({ marks: [] as Mark[], notes: [] as Note[], strokes: [] as Stroke[], texts: [] as TextBox[] }), []);

  if (error) {
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="font-medium">{error}</p>
          <button className="btn-secondary mt-4" onClick={onClose}><ArrowLeft className="size-4" /> Back to library</button>
        </div>
      </div>
    );
  }
  if (!st || !doc || !meta || !file) return <div className="grid h-full place-items-center text-sm text-muted">Opening your document…</div>;

  const markPopMark = markPop && st.marks.find((m) => m.id === markPop.id);
  const bookmarked = st.bookmarks.includes(current);
  const theme = st.theme;
  const ThemeIcon = THEMES.find((t) => t.id === theme)!.icon;
  const progress = Math.round((st.visited.length / sizes.length) * 100);

  const doExportPdf = async () => {
    setExportOpen(false);
    setBusy(true);
    try { await exportAnnotatedPdf(file, meta.name, st); toast("Annotated PDF downloaded"); } catch { toast("Couldn’t export this PDF"); }
    setBusy(false);
  };

  return (
    <div className={cn("flex flex-col bg-bg", focus ? "fixed inset-0 z-50" : "h-[calc(100dvh-3.5rem)]", theme === "sepia" && "study-sepia", theme === "night" && "study-night")}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-border bg-surface px-3 py-2">
        <button className="btn-ghost h-8 px-2" onClick={onClose} title="Back to library"><ArrowLeft className="size-4" /></button>
        <button className={cn("btn-ghost h-8 px-2", sidebar && "bg-surface-2 text-fg")} onClick={() => setSidebar(!sidebar)} title="Toggle side panel"><PanelLeft className="size-4" /></button>
        <div className="mr-1 hidden min-w-0 max-w-56 md:block">
          <p className="truncate text-sm font-medium" title={meta.name}>{meta.name}</p>
          <p className="text-[11px] text-muted">{progress}% read · auto-saved</p>
        </div>

        <div className="flex items-center rounded-lg border border-border bg-surface-2/60 p-0.5">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              title={`${t.label} (${t.key})`}
              aria-label={t.label}
              aria-pressed={tool === t.id}
              className={cn("grid size-8 place-items-center rounded-md transition", tool === t.id ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-fg")}
            >
              <t.icon className="size-4" />
            </button>
          ))}
        </div>

        {tool === "pen" ? (
          <div className="flex items-center gap-1.5">
            {PEN_COLORS.map((c) => <button key={c} onClick={() => setPenColor(c)} aria-label={`Pen colour ${c}`} className={cn("size-5 rounded-full", penColor === c && "ring-2 ring-accent ring-offset-2 ring-offset-surface")} style={{ background: c }} />)}
            <select className="input h-8 w-20 px-2 text-xs" value={penWidth} onChange={(e) => setPenWidth(+e.target.value)} aria-label="Pen width">
              {[1, 2, 3, 5, 8].map((w) => <option key={w} value={w}>{w}pt</option>)}
            </select>
          </div>
        ) : tool === "text" ? (
          <div className="flex items-center gap-1.5">
            {TEXT_COLORS.map((c) => <button key={c} onClick={() => setTextColor(c)} aria-label={`Text colour ${c}`} className={cn("size-5 rounded-full", textColor === c && "ring-2 ring-accent ring-offset-2 ring-offset-surface")} style={{ background: c }} />)}
            <select className="input h-8 w-20 px-2 text-xs" value={textSize} onChange={(e) => setTextSize(+e.target.value)} aria-label="Text size">
              {[10, 12, 14, 18, 24, 32].map((w) => <option key={w} value={w}>{w}pt</option>)}
            </select>
            <span className="hidden text-xs text-muted lg:inline">Click the page to type</span>
          </div>
        ) : tool === "eraser" ? (
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs">
              {([["all", "Erase all"], ["highlights", "Highlights only"]] as [EraserMode, string][]).map(([m, label]) => (
                <button key={m} onClick={() => setEraserMode(m)} className={cn("h-7 rounded-md px-2.5 transition", eraserMode === m ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:text-fg")}>{label}</button>
              ))}
            </div>
            <span className="hidden text-xs text-muted lg:inline">Drag across anything to erase it</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            {COLOR_KEYS.map((c) => <button key={c} onClick={() => setColor(c)} aria-label={COLORS[c].label} title={COLORS[c].label} className={cn("size-5 rounded-full border border-black/10", color === c && "ring-2 ring-accent ring-offset-2 ring-offset-surface")} style={{ background: COLORS[c].hex }} />)}
            {(tool === "highlight" || tool === "marker" || tool === "area" || tool === "select") && (
              <label className="ml-1 flex items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-xs text-muted" title="Highlight opacity ( [ and ] )">
                <Droplet className="size-3.5" />
                <input type="range" min={0.1} max={0.9} step={0.05} value={opacity} onChange={(e) => setOpacity(+e.target.value)} className="w-20" aria-label="Highlight opacity" />
                <span className="w-8 text-right font-mono">{Math.round(opacity * 100)}%</span>
              </label>
            )}
            {tool === "marker" && (
              <select className="input h-8 w-20 px-2 text-xs" value={markerWidth} onChange={(e) => setMarkerWidth(+e.target.value)} aria-label="Marker width">
                {[[8, "Thin"], [14, "Medium"], [22, "Thick"], [32, "Wide"]].map(([w, l]) => <option key={w} value={w}>{l}</option>)}
              </select>
            )}
          </div>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button className="btn-ghost h-8 px-2" onClick={undo} title="Undo (⌘Z)" aria-label="Undo"><Undo2 className="size-4" /></button>
          <div className="flex items-center gap-1 rounded-lg border border-border px-1.5 text-xs">
            <input
              className="h-7 w-9 bg-transparent text-right font-mono outline-none"
              value={current}
              onChange={(e) => { const n = parseInt(e.target.value); if (n >= 1 && n <= sizes.length) scrollToPage(n); }}
              aria-label="Page number"
            />
            <span className="font-mono text-muted">/ {sizes.length}</span>
          </div>
          <button className="btn-ghost h-8 px-2" onClick={() => zoomStep(-1)} title="Zoom out (−)" aria-label="Zoom out"><ZoomOut className="size-4" /></button>
          <button className="btn-ghost h-8 min-w-12 px-1 font-mono text-xs" onClick={() => setZoom(1)} title="Fit width (0)">{zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}</button>
          <button className="btn-ghost h-8 px-2" onClick={() => zoomStep(1)} title="Zoom in (+)" aria-label="Zoom in"><ZoomIn className="size-4" /></button>
          <button className="btn-ghost h-8 px-2" onClick={() => update((s) => ({ ...s, theme: THEMES[(THEMES.findIndex((t) => t.id === s.theme) + 1) % THEMES.length].id }), false)} title={`Reading theme: ${theme}`} aria-label="Change reading theme"><ThemeIcon className="size-4" /></button>
          <button className={cn("btn-ghost h-8 px-2", bookmarked && "text-accent")} onClick={toggleBookmark} title="Bookmark this page (B)" aria-label="Bookmark page">{bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}</button>
          <button className="btn-ghost h-8 px-2" onClick={() => { setSidebar(true); setTab("search"); }} title="Search (⌘F)" aria-label="Search"><Search className="size-4" /></button>
          <StudyTimer />
          <div className={cn("relative", exportOpen && "z-50")} data-popover>
            <button className="btn-secondary h-8 gap-1 px-2.5 text-xs" onClick={() => setExportOpen(!exportOpen)} disabled={busy}><Download className="size-4" /> {busy ? "Saving…" : "Export"} <ChevronDown className="size-3" /></button>
            {exportOpen && (
              <div className="absolute right-0 top-10 z-30 w-60 rounded-xl border border-border bg-surface p-1 shadow-xl">
                <button className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left text-sm hover:bg-surface-2" onClick={doExportPdf}><FileDown className="mt-0.5 size-4 text-accent" /><span><span className="block font-medium">Annotated PDF</span><span className="text-xs text-muted">Highlights, ink and notes saved into the PDF</span></span></button>
                <button className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left text-sm hover:bg-surface-2" onClick={() => { setExportOpen(false); downloadMarkdown(meta.name, st); }}><FileText className="mt-0.5 size-4 text-accent" /><span><span className="block font-medium">Notes as Markdown</span><span className="text-xs text-muted">Every highlight and note, by page</span></span></button>
                <button className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left text-sm hover:bg-surface-2" onClick={() => { setExportOpen(false); navigator.clipboard?.writeText(notesMarkdown(meta.name, st)); toast("Notes copied"); }}><Copy className="mt-0.5 size-4 text-accent" /><span><span className="block font-medium">Copy notes</span><span className="text-xs text-muted">Paste into Notion, Docs or anywhere</span></span></button>
              </div>
            )}
          </div>
          <button className="btn-ghost h-8 px-2" onClick={() => setFocus(!focus)} title="Focus mode (F)" aria-label="Focus mode">{focus ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
        </div>
      </div>
      <div className="h-0.5 bg-surface-2"><div className="h-full bg-accent transition-[width]" style={{ width: `${progress}%` }} /></div>

      <div className="flex min-h-0 flex-1">
        {sidebar && (
          <StudySidebar
            file={file}
            doc={doc}
            state={st}
            pageCount={sizes.length}
            current={current}
            tab={tab}
            setTab={setTab}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            goTo={scrollToPage}
            onDeleteMark={onEraseMark}
            onDeleteNote={onDeleteNote}
            onDeleteText={onDeleteText}
            onOpenText={(t) => { scrollToPage(t.page); setTool("text"); setTimeout(() => setEditTextId(t.id), 350); }}
            onOpenNote={(n) => { scrollToPage(n.page); setTimeout(() => setOpenNoteId(n.id), 350); }}
            onExportMd={() => downloadMarkdown(meta.name, st)}
            onRemoveBookmark={(p) => update((s) => ({ ...s, bookmarks: s.bookmarks.filter((b) => b !== p) }))}
          />
        )}
        <div ref={setRoot} className={cn("relative min-w-0 flex-1 overflow-auto", theme === "night" ? "bg-zinc-900" : theme === "sepia" ? "bg-[#e9e0c9]" : "bg-surface-2")}>
          <div className="flex flex-col items-center gap-4 px-6 py-6">
            {sizes.map((size, i) => {
              const n = i + 1;
              const a = perPage.get(n) ?? EMPTY;
              return (
                <PageView
                  key={n}
                  doc={doc}
                  pageNumber={n}
                  scale={scale}
                  base={size}
                  root={root}
                  tool={tool}
                  color={color}
                  opacity={opacity}
                  markerWidth={markerWidth}
                  penColor={penColor}
                  penWidth={penWidth}
                  textColor={textColor}
                  textSize={textSize}
                  searchTerm={tab === "search" && sidebar ? searchTerm : ""}
                  marks={a.marks}
                  notes={a.notes}
                  strokes={a.strokes}
                  texts={a.texts}
                  openNoteId={openNoteId}
                  setOpenNoteId={setOpenNoteId}
                  editTextId={editTextId}
                  setEditTextId={setEditTextId}
                  registerViewport={registerViewport}
                  onAddStroke={onAddStroke}
                  onAddMark={onAddMark}
                  onAddNote={onAddNote}
                  onUpdateNote={onUpdateNote}
                  onDeleteNote={onDeleteNote}
                  onAddText={onAddText}
                  onUpdateText={onUpdateText}
                  onDeleteText={onDeleteText}
                  onErase={onErase}
                  onMarkClick={onMarkClick}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating menu for a fresh text selection */}
      {selPop && (
        <div data-popover className="fixed z-50 flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-xl" style={{ left: selPop.x, top: selPop.y - 8 }} onMouseDown={(e) => e.preventDefault()}>
          {COLOR_KEYS.map((c) => <button key={c} onClick={() => { setColor(c); createMarks("highlight", c); }} className="grid size-7 place-items-center rounded-md hover:bg-surface-2" title={`Highlight ${COLORS[c].label.toLowerCase()}`} aria-label={`Highlight ${COLORS[c].label}`}><span className="size-4 rounded-full border border-black/10" style={{ background: COLORS[c].hex }} /></button>)}
          <span className="mx-0.5 h-5 w-px bg-border" />
          <button className="grid size-7 place-items-center rounded-md hover:bg-surface-2" onClick={() => createMarks("underline", color)} title="Underline" aria-label="Underline"><Underline className="size-4" /></button>
          <button className="grid size-7 place-items-center rounded-md hover:bg-surface-2" onClick={() => createMarks("strike", color)} title="Strikethrough" aria-label="Strikethrough"><Strikethrough className="size-4" /></button>
          <button className="grid size-7 place-items-center rounded-md hover:bg-surface-2" onClick={() => { navigator.clipboard?.writeText(window.getSelection()?.toString() ?? ""); setSelPop(null); toast("Copied"); }} title="Copy" aria-label="Copy"><Copy className="size-4" /></button>
        </div>
      )}

      {/* Menu for an existing mark */}
      {markPop && markPopMark && (
        <div data-popover className="fixed z-50 w-72 -translate-x-1/2 rounded-xl border border-border bg-surface p-3 shadow-xl" style={{ left: Math.min(Math.max(markPop.x, 160), window.innerWidth - 160), top: markPop.y + 12 }}>
          <div className="flex items-center gap-1.5">
            {COLOR_KEYS.map((c) => <button key={c} onClick={() => patchMark(markPopMark.id, { color: c })} className={cn("size-5 rounded-full border border-black/10", markPopMark.color === c && "ring-2 ring-accent ring-offset-1 ring-offset-surface")} style={{ background: COLORS[c].hex }} aria-label={COLORS[c].label} />)}
            <span className="mx-1 h-5 w-px bg-border" />
            {!markPopMark.area && (["highlight", "underline", "strike"] as MarkKind[]).map((k) => {
              const Icon = k === "highlight" ? Highlighter : k === "underline" ? Underline : Strikethrough;
              return <button key={k} onClick={() => patchMark(markPopMark.id, { kind: k })} className={cn("grid size-7 place-items-center rounded-md", markPopMark.kind === k ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2")} aria-label={k}><Icon className="size-3.5" /></button>;
            })}
            <button className="ml-auto grid size-7 place-items-center rounded-md text-danger hover:bg-danger/10" onClick={() => { onEraseMark(markPopMark.id); setMarkPop(null); }} aria-label="Delete"><Trash2Icon className="size-4" /></button>
          </div>
          {markPopMark.kind === "highlight" && (
            <label className="mt-2.5 flex items-center gap-2 text-xs text-muted">
              <Droplet className="size-3.5" /> Opacity
              <input type="range" min={0.1} max={0.9} step={0.05} value={markPopMark.opacity ?? DEFAULT_OPACITY} onChange={(e) => patchMark(markPopMark.id, { opacity: +e.target.value }, false)} className="flex-1" aria-label="Highlight opacity" />
              <span className="w-8 text-right font-mono">{Math.round((markPopMark.opacity ?? DEFAULT_OPACITY) * 100)}%</span>
            </label>
          )}
          {!markPopMark.area && <p className="mt-2 line-clamp-3 border-l-2 pl-2 text-xs text-muted" style={{ borderColor: COLORS[markPopMark.color].hex }}>{markPopMark.text}</p>}
          <textarea className="textarea mt-2 h-20 resize-none font-sans text-sm" placeholder="Add a comment…" value={markPopMark.comment ?? ""} onChange={(e) => patchMark(markPopMark.id, { comment: e.target.value }, false)} />
          <div className="mt-2 flex justify-between">
            {markPopMark.area ? <span /> : <button className="btn-ghost h-7 px-2 text-xs" onClick={() => { navigator.clipboard?.writeText(markPopMark.text); toast("Copied"); }}><Copy className="size-3.5" /> Copy text</button>}
            <button className="btn-secondary h-7 px-3 text-xs" onClick={() => setMarkPop(null)}>Done</button>
          </div>
        </div>
      )}
      {(markPop || selPop || exportOpen) && <div className="fixed inset-0 z-40" onMouseDown={() => { setMarkPop(null); setSelPop(null); setExportOpen(false); }} />}

      {flash && <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-sm text-bg shadow-lg">{flash}</div>}
    </div>
  );
}
