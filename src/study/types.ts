/**
 * DevyKit Study data model.
 *
 * All positions are stored in PDF user-space points (origin bottom-left, as in
 * the PDF itself), so annotations stay put at any zoom level and can be written
 * back into the PDF on export without any conversion guesswork.
 */

/** [x1, y1, x2, y2] in PDF points, with x1 < x2 and y1 < y2. */
export type Rect = [number, number, number, number];

export type ColorKey = "yellow" | "green" | "blue" | "pink" | "orange";

export const COLORS: Record<ColorKey, { label: string; hex: string; rgb: [number, number, number] }> = {
  yellow: { label: "Yellow", hex: "#fde047", rgb: [0.992, 0.878, 0.278] },
  green: { label: "Green", hex: "#86efac", rgb: [0.525, 0.937, 0.675] },
  blue: { label: "Blue", hex: "#93c5fd", rgb: [0.576, 0.773, 0.992] },
  pink: { label: "Pink", hex: "#f9a8d4", rgb: [0.976, 0.659, 0.831] },
  orange: { label: "Orange", hex: "#fdba74", rgb: [0.992, 0.729, 0.455] },
};
export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

export type MarkKind = "highlight" | "underline" | "strike";

export type Mark = {
  id: string;
  kind: MarkKind;
  page: number;
  rects: Rect[];
  color: ColorKey;
  text: string;
  comment?: string;
  /** Highlight opacity 0–1 (highlights only). */
  opacity?: number;
  /** True for box highlights drawn over images or handwriting (no text). */
  area?: boolean;
  createdAt: number;
};

export type Note = {
  id: string;
  page: number;
  /** Anchor point (top-left of the note icon) in PDF points. */
  x: number;
  y: number;
  text: string;
  color: ColorKey;
  createdAt: number;
};

export type Stroke = {
  id: string;
  page: number;
  points: [number, number][];
  /** Stroke colour as CSS hex (pens use their own palette). */
  color: string;
  /** Width in PDF points. */
  width: number;
  /** "highlighter" strokes are translucent and blend like a real marker. */
  kind?: "pen" | "highlighter";
  opacity?: number;
  createdAt: number;
};

export type TextBox = {
  id: string;
  page: number;
  /** Top-left corner in PDF points. */
  x: number;
  y: number;
  text: string;
  /** Font size in PDF points. */
  size: number;
  color: string;
  createdAt: number;
};

export type Theme = "light" | "sepia" | "night";

export type DocState = {
  marks: Mark[];
  notes: Note[];
  strokes: Stroke[];
  texts: TextBox[];
  bookmarks: number[];
  lastPage: number;
  /** Pages that have been on screen; used for reading progress. */
  visited: number[];
  zoom: number;
  theme: Theme;
};

export const emptyState = (): DocState => ({ marks: [], notes: [], strokes: [], texts: [], bookmarks: [], lastPage: 1, visited: [], zoom: 1, theme: "light" });

export type DocMeta = {
  id: string;
  name: string;
  size: number;
  pages: number;
  addedAt: number;
  openedAt: number;
  /** Denormalised for the library view. */
  lastPage: number;
  visitedCount: number;
  annotationCount: number;
};

export type Tool = "select" | "highlight" | "area" | "marker" | "underline" | "strike" | "note" | "text" | "pen" | "eraser";

export type EraserMode = "all" | "highlights";

export const DEFAULT_OPACITY = 0.45;

/** Approximate box of a text annotation (Helvetica-like metrics), in PDF points. */
export function textBounds(t: TextBox) {
  const lines = (t.text || " ").split("\n");
  const w = Math.max(...lines.map((l) => l.length), 1) * t.size * 0.55;
  const h = lines.length * t.size * 1.25;
  return { x1: t.x, y1: t.y - h, x2: t.x + w, y2: t.y };
}

export const PEN_COLORS = ["#ef4444", "#2563eb", "#16a34a", "#111827", "#a855f7"];

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));
