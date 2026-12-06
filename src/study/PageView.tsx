"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { StickyNote, Trash2Icon } from "lucide-react";
import { pdfjs } from "@/lib/pdfPreview";
import { cn } from "@/lib/utils";
import { COLORS, COLOR_KEYS, DEFAULT_OPACITY, type ColorKey, type Mark, type Note, type Rect, type Stroke, type TextBox, type Tool, uid } from "./types";

export type Viewport = ReturnType<PDFPageProxy["getViewport"]>;

type Props = {
  doc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  /** Size at scale 1 (already rotated), used to reserve space before render. */
  base: { w: number; h: number };
  root: HTMLElement | null;
  tool: Tool;
  color: ColorKey;
  opacity: number;
  markerWidth: number;
  penColor: string;
  penWidth: number;
  textColor: string;
  textSize: number;
  searchTerm: string;
  marks: Mark[];
  notes: Note[];
  strokes: Stroke[];
  texts: TextBox[];
  openNoteId: string | null;
  setOpenNoteId: (id: string | null) => void;
  editTextId: string | null;
  setEditTextId: (id: string | null) => void;
  registerViewport: (page: number, vp: Viewport | null) => void;
  onAddStroke: (s: Stroke) => void;
  onAddMark: (m: Mark) => void;
  onAddNote: (n: Note) => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onDeleteNote: (id: string) => void;
  onAddText: (t: TextBox) => void;
  onUpdateText: (id: string, patch: Partial<TextBox>, record?: boolean) => void;
  onDeleteText: (id: string) => void;
  onErase: (page: number, x: number, y: number, tol: number, first: boolean) => void;
  onMarkClick: (m: Mark, clientX: number, clientY: number) => void;
};

/** Convert a PDF-space rect to a CSS box in this page's viewport. */
export function rectToBox(vp: Viewport, r: Rect) {
  const [ax, ay] = vp.convertToViewportPoint(r[0], r[1]);
  const [bx, by] = vp.convertToViewportPoint(r[2], r[3]);
  return { left: Math.min(ax, bx), top: Math.min(ay, by), width: Math.abs(bx - ax), height: Math.abs(by - ay) };
}

const round = (v: number) => Math.round(v * 10) / 10;

/** Keep receiving pointer events while dragging; harmless if the browser refuses. */
const capturePointer = (e: React.PointerEvent) => {
  try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
};

function PageViewInner(p: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const textLayer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [rendered, setRendered] = useState(false);
  /** In-progress pen / marker stroke, or area box corners. */
  const [draft, setDraft] = useState<[number, number][] | null>(null);
  const gesture = useRef<{ pts: [number, number][]; start: [number, number] } | null>(null);
  const [eraserAt, setEraserAt] = useState<{ x: number; y: number } | null>(null);
  const dragText = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  const vp = page ? page.getViewport({ scale: p.scale }) : null;
  const W = p.base.w * p.scale, H = p.base.h * p.scale;

  // Only keep pages near the viewport rendered, so long documents stay light.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: p.root, rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [p.root]);

  useEffect(() => {
    if (!near || page) return;
    let cancelled = false;
    p.doc.getPage(p.pageNumber).then((pg) => !cancelled && setPage(pg));
    return () => { cancelled = true; };
  }, [near, page, p.doc, p.pageNumber]);

  const { registerViewport, pageNumber } = p;
  useEffect(() => {
    registerViewport(pageNumber, vp);
    return () => registerViewport(pageNumber, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, p.scale, registerViewport, pageNumber]);

  // Render the canvas and the selectable text layer.
  useEffect(() => {
    if (!page || !near || !canvas.current || !textLayer.current) return;
    let cancelled = false;
    const viewport = page.getViewport({ scale: p.scale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const off = document.createElement("canvas");
    off.width = Math.floor(viewport.width * dpr);
    off.height = Math.floor(viewport.height * dpr);
    const task = page.render({ canvas: off, viewport, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
    let tl: { cancel: () => void } | null = null;
    task.promise
      .then(async () => {
        if (cancelled || !canvas.current || !textLayer.current) return;
        const c = canvas.current;
        c.width = off.width;
        c.height = off.height;
        c.getContext("2d")!.drawImage(off, 0, 0);
        setRendered(true);
        const { TextLayer } = await pdfjs();
        if (cancelled || !textLayer.current) return;
        textLayer.current.replaceChildren();
        const layer = new TextLayer({ textContentSource: page.streamTextContent(), container: textLayer.current, viewport });
        tl = layer;
        await layer.render();
        if (!cancelled) textLayer.current?.dispatchEvent(new Event("study:textlayer"));
      })
      .catch(() => {});
    return () => { cancelled = true; task.cancel(); tl?.cancel(); };
  }, [page, near, p.scale]);

  // Free memory for pages far off screen.
  useEffect(() => {
    if (near || !canvas.current) return;
    canvas.current.width = canvas.current.height = 0;
    textLayer.current?.replaceChildren();
    const id = requestAnimationFrame(() => setRendered(false));
    return () => cancelAnimationFrame(id);
  }, [near]);

  // Search: mark matching text spans.
  useEffect(() => {
    const el = textLayer.current;
    if (!el) return;
    const apply = () => {
      const term = p.searchTerm.trim().toLowerCase();
      el.querySelectorAll("span").forEach((s) => s.classList.toggle("study-hit", !!term && term.length > 1 && (s.textContent ?? "").toLowerCase().includes(term)));
    };
    apply();
    el.addEventListener("study:textlayer", apply);
    return () => el.removeEventListener("study:textlayer", apply);
  }, [p.searchTerm]);

  /** Client point → PDF point on this page. */
  const toPdf = (clientX: number, clientY: number): [number, number] | null => {
    if (!vp || !wrap.current) return null;
    const r = wrap.current.getBoundingClientRect();
    const [x, y] = vp.convertToPdfPoint(clientX - r.left, clientY - r.top);
    return [x, y];
  };

  const hitMark = (clientX: number, clientY: number) => {
    if (!vp || !wrap.current) return null;
    const r = wrap.current.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    return [...p.marks].reverse().find((m) => m.rects.some((rc) => {
      const b = rectToBox(vp, rc);
      return x >= b.left - 2 && x <= b.left + b.width + 2 && y >= b.top - 3 && y <= b.top + b.height + 3;
    })) ?? null;
  };

  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-note], [data-textbox]")) return;
    // A click outside an open text box just closes it.
    if (p.editTextId) { p.setEditTextId(null); return; }
    if (p.tool === "note" || p.tool === "text") {
      const pt = toPdf(e.clientX, e.clientY);
      if (!pt) return;
      if (p.tool === "note") {
        const n: Note = { id: uid(), page: p.pageNumber, x: pt[0], y: pt[1], text: "", color: p.color, createdAt: Date.now() };
        p.onAddNote(n);
        p.setOpenNoteId(n.id);
      } else {
        const t: TextBox = { id: uid(), page: p.pageNumber, x: round(pt[0]), y: round(pt[1] + p.textSize * 0.6), text: "", size: p.textSize, color: p.textColor, createdAt: Date.now() };
        p.onAddText(t);
        p.setEditTextId(t.id);
      }
      return;
    }
    if (window.getSelection()?.toString()) return;
    const m = hitMark(e.clientX, e.clientY);
    if (m) p.onMarkClick(m, e.clientX, e.clientY);
  };

  // ---------- drawing gestures: pen, marker, area, eraser ----------
  const eraserTol = 10 / p.scale;
  const onDown = (e: React.PointerEvent) => {
    const pt = toPdf(e.clientX, e.clientY);
    if (!pt) return;
    capturePointer(e);
    if (p.tool === "eraser") {
      p.onErase(p.pageNumber, pt[0], pt[1], eraserTol, true);
      gesture.current = { pts: [pt], start: pt };
      return;
    }
    gesture.current = { pts: [pt], start: pt };
    setDraft([pt]);
  };
  const onMove = (e: React.PointerEvent) => {
    if (p.tool === "eraser" && wrap.current) {
      const r = wrap.current.getBoundingClientRect();
      setEraserAt({ x: e.clientX - r.left, y: e.clientY - r.top });
    }
    const g = gesture.current;
    if (!g) return;
    const pt = toPdf(e.clientX, e.clientY);
    if (!pt) return;
    if (p.tool === "eraser") {
      // Fast drags skip pixels, so erase along the whole segment since the last point.
      const [lx, ly] = g.pts[g.pts.length - 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(pt[0] - lx, pt[1] - ly) / (eraserTol * 0.75)));
      for (let i = 1; i <= steps; i++) p.onErase(p.pageNumber, lx + ((pt[0] - lx) * i) / steps, ly + ((pt[1] - ly) * i) / steps, eraserTol, false);
      g.pts = [pt];
      return;
    }
    if (p.tool === "area" || (p.tool === "marker" && e.shiftKey)) {
      // Area boxes and Shift-straightened marker lines only need two points.
      g.pts = [g.start, pt];
    } else {
      const last = g.pts[g.pts.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 1.2 / p.scale) return;
      g.pts = [...g.pts, pt];
    }
    setDraft(g.pts);
  };
  const onUp = () => {
    const g = gesture.current;
    gesture.current = null;
    setDraft(null);
    if (!g || p.tool === "eraser") return;
    const now = Date.now();
    if (p.tool === "area") {
      const [a, b] = [g.start, g.pts[g.pts.length - 1]];
      if (Math.abs(a[0] - b[0]) * p.scale < 6 || Math.abs(a[1] - b[1]) * p.scale < 6) return;
      const rect: Rect = [round(Math.min(a[0], b[0])), round(Math.min(a[1], b[1])), round(Math.max(a[0], b[0])), round(Math.max(a[1], b[1]))];
      p.onAddMark({ id: uid(), kind: "highlight", area: true, page: p.pageNumber, rects: [rect], color: p.color, opacity: p.opacity, text: "Area highlight", createdAt: now });
      return;
    }
    if (g.pts.length < 2) return;
    const points = g.pts.map(([x, y]) => [round(x), round(y)] as [number, number]);
    if (p.tool === "marker") p.onAddStroke({ id: uid(), page: p.pageNumber, points, color: COLORS[p.color].hex, width: p.markerWidth, kind: "highlighter", opacity: p.opacity, createdAt: now });
    else p.onAddStroke({ id: uid(), page: p.pageNumber, points, color: p.penColor, width: p.penWidth, kind: "pen", createdAt: now });
  };

  // ---------- text box dragging ----------
  const onTextDown = (t: TextBox) => (e: React.PointerEvent) => {
    if (p.editTextId === t.id || !(p.tool === "select" || p.tool === "text")) return;
    e.stopPropagation();
    capturePointer(e);
    dragText.current = { id: t.id, sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, moved: false };
  };
  const onTextMove = (e: React.PointerEvent) => {
    const d = dragText.current;
    if (!d) return;
    const dx = (e.clientX - d.sx) / p.scale, dy = (e.clientY - d.sy) / p.scale;
    if (!d.moved && Math.hypot(dx, dy) * p.scale < 3) return;
    p.onUpdateText(d.id, { x: round(d.ox + dx), y: round(d.oy - dy) }, !d.moved);
    d.moved = true;
  };
  const onTextUp = () => {
    const d = dragText.current;
    dragText.current = null;
    if (d && !d.moved) p.setEditTextId(d.id);
  };

  const path = (pts: [number, number][]) => {
    if (!vp) return "";
    return pts.map(([x, y], i) => { const [a, b] = vp.convertToViewportPoint(x, y); return `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`; }).join(" ");
  };

  const textActive = ["select", "highlight", "underline", "strike"].includes(p.tool);
  const capture = ["pen", "marker", "area", "eraser"].includes(p.tool);
  const highlighters = p.strokes.filter((s) => s.kind === "highlighter");
  const pens = p.strokes.filter((s) => s.kind !== "highlighter");

  return (
    <div
      ref={wrap}
      data-study-page={p.pageNumber}
      className={cn("study-page relative mx-auto bg-white shadow-[0_1px_3px_rgba(0,0,0,.12),0_8px_24px_rgba(0,0,0,.06)]", (p.tool === "note" || p.tool === "text") && "cursor-copy")}
      style={{ width: W, height: H, ["--scale-factor" as string]: p.scale }}
      onClick={onClick}
    >
      <canvas ref={canvas} className="study-canvas absolute inset-0 size-full" />
      {!rendered && <div className="absolute inset-0 animate-pulse bg-zinc-100" />}

      {/* Highlights: text, area and freehand marker, blended like real ink */}
      {vp && (
        <div className="study-marks pointer-events-none absolute inset-0">
          {p.marks.flatMap((m) =>
            m.rects.map((rc, i) => {
              const b = rectToBox(vp, rc);
              const hex = COLORS[m.color].hex;
              if (m.kind === "highlight") return <div key={m.id + i} className={cn("absolute", m.area ? "rounded-sm" : "rounded-[2px]")} style={{ ...b, background: hex, opacity: m.opacity ?? DEFAULT_OPACITY }} />;
              const t = Math.max(1.5, b.height * 0.09);
              return <div key={m.id + i} className="absolute" style={{ left: b.left, width: b.width, top: m.kind === "underline" ? b.top + b.height - t : b.top + b.height * 0.5 - t / 2, height: t, background: hex, filter: "brightness(0.65) saturate(1.6)" }} />;
            }),
          )}
          <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`}>
            {highlighters.map((s) => (
              <path key={s.id} d={path(s.points)} fill="none" stroke={s.color} strokeOpacity={s.opacity ?? DEFAULT_OPACITY} strokeWidth={s.width * p.scale} strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {draft && p.tool === "marker" && <path d={path(draft)} fill="none" stroke={COLORS[p.color].hex} strokeOpacity={p.opacity} strokeWidth={p.markerWidth * p.scale} strokeLinecap="round" strokeLinejoin="round" />}
            {draft && p.tool === "area" && draft.length > 1 && (() => {
              const b = rectToBox(vp, [Math.min(draft[0][0], draft[1][0]), Math.min(draft[0][1], draft[1][1]), Math.max(draft[0][0], draft[1][0]), Math.max(draft[0][1], draft[1][1])]);
              return <rect x={b.left} y={b.top} width={b.width} height={b.height} rx={2} fill={COLORS[p.color].hex} fillOpacity={p.opacity} />;
            })()}
          </svg>
        </div>
      )}

      {/* Pen ink */}
      {vp && (
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`}>
          {pens.map((s) => <path key={s.id} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={s.width * p.scale} strokeLinecap="round" strokeLinejoin="round" />)}
          {draft && p.tool === "pen" && <path d={path(draft)} fill="none" stroke={p.penColor} strokeWidth={p.penWidth * p.scale} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />}
        </svg>
      )}

      {/* Selectable text */}
      <div ref={textLayer} className="textLayer" style={{ pointerEvents: textActive ? "auto" : "none" }} />

      {/* Typed text */}
      {vp && p.texts.map((t) => {
        const [x, y] = vp.convertToViewportPoint(t.x, t.y);
        const editing = p.editTextId === t.id;
        const style: React.CSSProperties = { left: x, top: y, color: t.color, fontSize: t.size * p.scale, lineHeight: 1.25, fontFamily: "Helvetica, Arial, sans-serif" };
        if (editing) {
          const lines = (t.text || "").split("\n");
          return (
            <textarea
              key={t.id}
              data-textbox
              autoFocus
              className="absolute z-20 resize-none overflow-hidden rounded-sm border border-dashed border-accent bg-white/70 p-0 outline-none"
              style={{ ...style, minWidth: 40, width: `${Math.max(4, ...lines.map((l) => l.length)) * 0.6 + 1}em`, height: `${Math.max(1, lines.length) * 1.25 + 0.2}em` }}
              value={t.text}
              placeholder="Type…"
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => p.onUpdateText(t.id, { text: e.target.value }, false)}
              onBlur={() => { if (!t.text.trim()) p.onDeleteText(t.id); p.setEditTextId(null); }}
              onKeyDown={(e) => { if (e.key === "Escape") (e.target as HTMLTextAreaElement).blur(); }}
            />
          );
        }
        return (
          <div
            key={t.id}
            data-textbox
            className={cn("absolute z-10 whitespace-pre rounded-sm", (p.tool === "select" || p.tool === "text") && "cursor-move hover:outline hover:outline-1 hover:outline-dashed hover:outline-accent/60")}
            style={style}
            onPointerDown={onTextDown(t)}
            onPointerMove={onTextMove}
            onPointerUp={onTextUp}
            onClick={(e) => e.stopPropagation()}
            title="Drag to move · click to edit"
          >
            {t.text}
          </div>
        );
      })}

      {/* Sticky notes */}
      {vp && p.notes.map((n) => {
        const [x, y] = vp.convertToViewportPoint(n.x, n.y);
        const open = p.openNoteId === n.id;
        return (
          <div key={n.id} data-note className="absolute z-10" style={{ left: x, top: y }}>
            <button
              onClick={(e) => { e.stopPropagation(); p.setOpenNoteId(open ? null : n.id); }}
              className="grid size-7 -translate-x-1 -translate-y-1 place-items-center rounded-md border border-black/10 shadow-md transition hover:scale-110"
              style={{ background: COLORS[n.color].hex }}
              aria-label="Open note"
              title={n.text || "Empty note"}
            >
              <StickyNote className="size-4 text-black/70" />
            </button>
            {open && (
              <div className="absolute left-0 top-8 w-64 rounded-xl border border-border bg-surface p-2 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <textarea
                  autoFocus
                  className="textarea h-28 resize-none font-sans text-sm"
                  placeholder="Write a note…"
                  value={n.text}
                  onChange={(e) => p.onUpdateNote(n.id, { text: e.target.value })}
                  onKeyDown={(e) => e.key === "Escape" && p.setOpenNoteId(null)}
                />
                <div className="mt-2 flex items-center gap-1.5">
                  {COLOR_KEYS.map((c) => (
                    <button key={c} onClick={() => p.onUpdateNote(n.id, { color: c })} className={cn("size-5 rounded-full border border-black/10", n.color === c && "ring-2 ring-accent ring-offset-1 ring-offset-surface")} style={{ background: COLORS[c].hex }} aria-label={COLORS[c].label} />
                  ))}
                  <button className="btn-ghost ml-auto size-7 px-0 text-danger" onClick={() => p.onDeleteNote(n.id)} aria-label="Delete note"><Trash2Icon className="size-4" /></button>
                  <button className="btn-secondary h-7 px-2 text-xs" onClick={() => p.setOpenNoteId(null)}>Done</button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Gesture surface for pen, marker, area and eraser */}
      {capture && (
        <div
          className={cn("absolute inset-0 z-30 touch-none", p.tool === "eraser" ? "cursor-none" : "cursor-crosshair")}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => setEraserAt(null)}
        >
          {p.tool === "eraser" && eraserAt && (
            <span className="pointer-events-none absolute rounded-full border-2 border-zinc-700/70 bg-white/40" style={{ left: eraserAt.x - 10, top: eraserAt.y - 10, width: 20, height: 20 }} />
          )}
        </div>
      )}
    </div>
  );
}

export const PageView = memo(PageViewInner);
