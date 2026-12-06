import { textBounds, type DocState, type EraserMode } from "./types";

/** Shortest distance from point p to the segment a–b. */
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Remove whatever the eraser touches at (x, y) on `page`. `tol` is the eraser
 * radius in PDF points. In "highlights" mode only highlights (text, area and
 * marker strokes) are erased; pen ink, notes and text stay.
 */
export function eraseAt(s: DocState, page: number, x: number, y: number, tol: number, mode: EraserMode): DocState | null {
  const marks = s.marks.filter((m) => {
    if (m.page !== page) return true;
    if (mode === "highlights" && m.kind !== "highlight") return true;
    return !m.rects.some(([x1, y1, x2, y2]) => x >= x1 - tol && x <= x2 + tol && y >= y1 - tol && y <= y2 + tol);
  });
  const strokes = s.strokes.filter((st) => {
    if (st.page !== page) return true;
    if (mode === "highlights" && st.kind !== "highlighter") return true;
    const reach = st.width / 2 + tol;
    for (let i = 0; i < st.points.length; i++) {
      const a = st.points[Math.max(0, i - 1)], b = st.points[i];
      if (segDist(x, y, a[0], a[1], b[0], b[1]) <= reach) return false;
    }
    return true;
  });
  const notes = mode === "highlights" ? s.notes : s.notes.filter((n) => n.page !== page || Math.hypot(n.x + 8 - x, n.y - 8 - y) > 12 + tol);
  const texts = mode === "highlights" ? s.texts : s.texts.filter((t) => {
    if (t.page !== page) return true;
    const b = textBounds(t);
    return !(x >= b.x1 - tol && x <= b.x2 + tol && y >= b.y1 - tol && y <= b.y2 + tol);
  });
  const changed = marks.length !== s.marks.length || strokes.length !== s.strokes.length || notes.length !== s.notes.length || texts.length !== s.texts.length;
  return changed ? { ...s, marks, strokes, notes, texts } : null;
}
