"use client";

import { BlendMode, LineCapStyle, PDFDocument, PDFHexString, type PDFPage, StandardFonts, rgb } from "pdf-lib";
import { baseName, downloadBlob } from "@/lib/utils";
import { COLORS, DEFAULT_OPACITY, type DocState } from "./types";

const hexRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Add a real PDF sticky-note annotation, so comments show up in any PDF reader. */
function addTextAnnot(pdf: PDFDocument, page: PDFPage, x: number, y: number, text: string, color: [number, number, number]) {
  const annot = pdf.context.obj({
    Type: "Annot",
    Subtype: "Text",
    Rect: [x, y - 18, x + 18, y],
    Contents: PDFHexString.fromText(text),
    T: PDFHexString.fromText("DevyKit Study"),
    Name: "Comment",
    C: color,
    F: 4,
    Open: false,
  });
  page.node.addAnnot(pdf.context.register(annot));
}

/** Write highlights, underlines, strikes, pen strokes and notes into a copy of the PDF. */
export async function exportAnnotatedPdf(file: Blob, name: string, s: DocState) {
  const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const pages = pdf.getPages();

  for (const m of s.marks) {
    const page = pages[m.page - 1];
    if (!page) continue;
    const c = COLORS[m.color].rgb;
    for (const [x1, y1, x2, y2] of m.rects) {
      const h = y2 - y1;
      if (m.kind === "highlight") {
        page.drawRectangle({ x: x1, y: y1, width: x2 - x1, height: h, color: rgb(...c), opacity: m.opacity ?? DEFAULT_OPACITY, blendMode: BlendMode.Multiply });
      } else {
        // Lines use a deeper tone of the colour so they stay visible on white paper.
        const deep = rgb(c[0] * 0.65, c[1] * 0.65, c[2] * 0.65);
        const yy = m.kind === "underline" ? y1 + h * 0.08 : y1 + h * 0.45;
        page.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness: Math.max(0.8, h * 0.08), color: deep, lineCap: LineCapStyle.Round });
      }
    }
    if (m.comment?.trim() && m.rects[0]) addTextAnnot(pdf, page, m.rects[0][2], m.rects[0][3], m.comment, c);
  }

  for (const st of s.strokes) {
    const page = pages[st.page - 1];
    if (!page || st.points.length < 2) continue;
    // One path per stroke, so translucent marker ink doesn't darken where segments meet.
    // drawSvgPath flips Y around its origin, so feed it negated PDF y values.
    const d = st.points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${-y}`).join(" ");
    const marker = st.kind === "highlighter";
    page.drawSvgPath(d, {
      x: 0,
      y: 0,
      borderColor: hexRgb(st.color),
      borderWidth: st.width,
      borderOpacity: marker ? st.opacity ?? DEFAULT_OPACITY : 1,
      borderLineCap: LineCapStyle.Round,
      ...(marker ? { blendMode: BlendMode.Multiply } : {}),
    });
  }

  if (s.texts.length) {
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    // Standard PDF fonts only cover Latin characters; swap anything else for "?".
    const safe = (t: string) => t.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
    for (const t of s.texts) {
      const page = pages[t.page - 1];
      if (!page || !t.text.trim()) continue;
      t.text.split("\n").forEach((line, i) => {
        page.drawText(safe(line), { x: t.x, y: t.y - t.size * (0.9 + i * 1.25), size: t.size, font, color: hexRgb(t.color) });
      });
    }
  }

  for (const n of s.notes) {
    const page = pages[n.page - 1];
    if (page && n.text.trim()) addTextAnnot(pdf, page, n.x, n.y, n.text, COLORS[n.color].rgb);
  }

  const bytes = await pdf.save();
  downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(name)}-annotated.pdf`);
}

/** All highlights, comments and notes as a Markdown study sheet. */
export function notesMarkdown(name: string, s: DocState) {
  const pages = [...new Set([...s.marks.filter((m) => !m.area || m.comment?.trim()).map((m) => m.page), ...s.notes.map((n) => n.page), ...s.texts.map((t) => t.page)])].sort((a, b) => a - b);
  const lines = [`# ${baseName(name)}: study notes`, ""];
  if (s.bookmarks.length) lines.push(`Bookmarked pages: ${[...s.bookmarks].sort((a, b) => a - b).join(", ")}`, "");
  for (const p of pages) {
    lines.push(`## Page ${p}`, "");
    const items = [
      ...s.marks.filter((m) => m.page === p && (!m.area || m.comment?.trim())).map((m) => ({ y: -m.rects[0]?.[3] || 0, md: `- ${m.area ? "(area highlight)" : `${m.kind === "highlight" ? "" : `(${m.kind}) `}"${m.text.replace(/\s+/g, " ").trim()}"`}${m.comment?.trim() ? `\n  - ${m.comment.trim()}` : ""}` })),
      ...s.notes.filter((n) => n.page === p && n.text.trim()).map((n) => ({ y: -n.y, md: `- Note: ${n.text.trim().replace(/\n/g, "\n  ")}` })),
      ...s.texts.filter((t) => t.page === p && t.text.trim()).map((t) => ({ y: -t.y, md: `- Text: ${t.text.trim().replace(/\n/g, "\n  ")}` })),
    ].sort((a, b) => a.y - b.y);
    lines.push(...items.map((i) => i.md), "");
  }
  if (!pages.length) lines.push("_No highlights or notes yet._");
  return lines.join("\n");
}

export function downloadMarkdown(name: string, s: DocState) {
  downloadBlob(new Blob([notesMarkdown(name, s)], { type: "text/markdown" }), `${baseName(name)}-notes.md`);
}
