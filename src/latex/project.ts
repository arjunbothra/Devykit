"use client";

import { RESUME_TEX } from "./resumeTemplate";

export type Engine = "pdflatex" | "xelatex" | "lualatex";
export type ProjectFile = { name: string; content: string; /** for images: the name the user uploaded */ origin?: string };
export type Project = { id: string; name: string; files: ProjectFile[]; main: string; engine: Engine; updated: number; template?: string; /** textHash of the template text this project started from */ base?: string };

// ---------------- Storage (IndexedDB, on this device only) ----------------
const DB = "devykit-latex";
const STORE = "projects";

function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const req = fn(d.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export const listProjects = async () => ((await tx("readonly", (s) => s.getAll())) as Project[]).sort((a, b) => b.updated - a.updated);
export const saveProject = (p: Project) => tx("readwrite", (s) => s.put(p));
export const deleteProject = (id: string) => tx("readwrite", (s) => s.delete(id));

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// ---------------- Templates ----------------
export type Template = { id: string; name: string; description: string; engine?: Engine; files: ProjectFile[] };

const ARTICLE = String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage[hidelinks]{hyperref}

\title{My Document}
\author{Your Name}
\date{\today}

\begin{document}
\maketitle

\section{Introduction}
Start writing here. Press \textbf{Compile} (or Ctrl/Cmd + S) to see the PDF.

\section{Some maths}
Inline maths like $e^{i\pi} + 1 = 0$, or a numbered equation:
\begin{equation}
  \int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
\end{equation}

\section{Lists}
\begin{itemize}
  \item First point
  \item Second point
\end{itemize}

\end{document}
`;

const HOMEWORK = String.raw`\documentclass[11pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath,amssymb,amsthm}
\usepackage{enumitem}

\newtheorem*{solution}{Solution}

\title{Assignment 1}
\author{Your Name \\ Course Name}
\date{\today}

\begin{document}
\maketitle

\section*{Problem 1}
Prove that $\sqrt{2}$ is irrational.

\begin{proof}
Suppose $\sqrt{2} = \frac{p}{q}$ in lowest terms. Then $p^2 = 2q^2$, so $p$ is even.
Write $p = 2k$; then $q^2 = 2k^2$, so $q$ is even too, a contradiction.
\end{proof}

\section*{Problem 2}
Solve $x^2 - 5x + 6 = 0$.

\begin{solution}
Factoring, $(x-2)(x-3) = 0$, so
\[
  x \in \{2, 3\}.
\]
\end{solution}

\end{document}
`;

const LETTER = String.raw`\documentclass[11pt]{letter}
\usepackage[margin=1in]{geometry}

\signature{Your Name}
\address{123 Main Street \\ City, Country \\ you@example.com}

\begin{document}
\begin{letter}{Hiring Manager \\ Company Name \\ Street Address \\ City, Country}

\opening{Dear Hiring Manager,}

I am writing to apply for the Software Engineer role at Company Name. In my current
role I build backend services in Python and work closely with product teams.

I would welcome the chance to discuss how I can contribute to your team.

\closing{Sincerely,}

\end{letter}
\end{document}
`;

const SLIDES = String.raw`\documentclass{beamer}
\usetheme{metropolis}

\title{My Presentation}
\subtitle{Made with DevyKit}
\author{Your Name}
\date{\today}

\begin{document}

\maketitle

\begin{frame}{Outline}
  \tableofcontents
\end{frame}

\section{Introduction}
\begin{frame}{Why this matters}
  \begin{itemize}
    \item<1-> A first point
    \item<2-> Revealed on the next click
  \end{itemize}
\end{frame}

\section{Results}
\begin{frame}{An equation}
  \[ E = mc^2 \]
\end{frame}

\end{document}
`;

/** What a new, empty project starts with (and what /latex opens by default). */
export const BLANK_TEX = `\\documentclass{article}
\\usepackage{graphicx} % Required for inserting images

\\title{Untitled}
\\author{Your Name}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}

\\end{document}
`;

export const TEMPLATES: Template[] = [
  { id: "resume", name: "ATS Resume", description: "Full one-page, ATS-friendly resume with editing instructions built in.", files: [{ name: "main.tex", content: RESUME_TEX }] },
  { id: "article", name: "Article", description: "Title, sections, maths and lists.", files: [{ name: "main.tex", content: ARTICLE }] },
  { id: "homework", name: "Homework", description: "Problems, proofs and solutions.", files: [{ name: "main.tex", content: HOMEWORK }] },
  { id: "letter", name: "Cover letter", description: "A formal letter layout.", files: [{ name: "main.tex", content: LETTER }] },
  { id: "slides", name: "Slides (Beamer)", description: "A presentation with the Metropolis theme.", engine: "xelatex", files: [{ name: "main.tex", content: SLIDES }] },
  { id: "blank", name: "Blank", description: "An empty document with a title and one section.", files: [{ name: "main.tex", content: BLANK_TEX }] },
];

export function projectFrom(t: Template, name = t.name): Project {
  return { id: newId(), name, files: t.files.map((f) => ({ ...f })), main: "main.tex", engine: t.engine ?? "pdflatex", updated: Date.now(), template: t.id, base: textHash(t.files[0].content) };
}

/** Short, stable fingerprint of a text (FNV-1a), used to tell if a template copy was edited. */
export function textHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * Fingerprints of earlier versions of each template. Copies saved before `base`
 * existed are treated as unedited if their text matches one of these.
 * When you change a template, add the old version's textHash here.
 */
const TEMPLATE_HISTORY: Record<string, string[]> = {
  resume: ["55294200", "f90dd3af"],
};

/**
 * If `proj` is an unedited copy of an older version of `t`, return it updated to
 * the current template (same id and name); otherwise return it unchanged.
 */
export function refreshFromTemplate(proj: Project, t: Template): Project {
  if (proj.files.length !== t.files.length) return proj;
  const now = textHash(t.files[0].content);
  const mine = textHash(proj.files.find((f) => f.name === proj.main)?.content ?? "");
  if (mine === now) return proj.base === now ? proj : { ...proj, base: now };
  const untouched = mine === proj.base || (!proj.base && TEMPLATE_HISTORY[t.id]?.includes(mine));
  if (!untouched) return proj;
  return { ...proj, files: t.files.map((f) => ({ ...f })), main: "main.tex", base: now, updated: Date.now() };
}

// ---------------- Images → EPS ----------------
// The compile server only accepts text files, so images travel as EPS:
// the JPEG bytes wrapped in PostScript with ASCII85, which pdflatex converts back to PDF.
function ascii85(bytes: Uint8Array) {
  let out = "", line = 0;
  const push = (s: string) => { for (const c of s) { out += c; if (++line === 76) { out += "\n"; line = 0; } } };
  for (let i = 0; i < bytes.length; i += 4) {
    const n = Math.min(4, bytes.length - i);
    const v = ((bytes[i] << 24) | ((bytes[i + 1] ?? 0) << 16) | ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0)) >>> 0;
    if (v === 0 && n === 4) { push("z"); continue; }
    const d: string[] = [];
    let x = v;
    for (let k = 0; k < 5; k++) { d.unshift(String.fromCharCode(33 + (x % 85))); x = Math.floor(x / 85); }
    push(d.slice(0, n + 1).join(""));
  }
  return out + "~>";
}

export async function imageToEps(file: File, maxSide = 1800): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("That image couldn’t be read.")); i.src = url; });
    const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.88));
    const data = ascii85(new Uint8Array(await blob.arrayBuffer()));
    // Bounding box in points at 150 dpi so \includegraphics without a width looks sensible.
    const bw = Math.round((w * 72) / 150), bh = Math.round((h * 72) / 150);
    return `%!PS-Adobe-3.0 EPSF-3.0
%%BoundingBox: 0 0 ${bw} ${bh}
%%Creator: DevyKit
%%EndComments
gsave
${bw} ${bh} scale
/DeviceRGB setcolorspace
<< /ImageType 1 /Width ${w} /Height ${h} /BitsPerComponent 8 /Decode [0 1 0 1 0 1]
   /ImageMatrix [${w} 0 0 -${h} 0 ${h}]
   /DataSource currentfile /ASCII85Decode filter /DCTDecode filter >> image
${data}
grestore
%%EOF
`;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Point \includegraphics{photo.png} at the photo.eps we actually send. */
export function rewriteImageRefs(src: string, files: ProjectFile[]) {
  let out = src;
  for (const f of files) {
    if (!f.origin) continue;
    const esc = f.origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(\\\\includegraphics\\s*(?:\\[[^\\]]*\\])?\\s*\\{)${esc}(\\})`, "g"), `$1${f.name}$2`);
  }
  return out;
}

// ---------------- Log parsing ----------------
export type LogIssue = { level: "error" | "warning"; message: string; line?: number; detail?: string };

export function parseLog(log: string): LogIssue[] {
  const lines = log.split(/\r?\n/);
  const issues: LogIssue[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith("! ")) {
      let line: number | undefined, detail = "";
      for (let j = i + 1; j < Math.min(lines.length, i + 12); j++) {
        const m = lines[j].match(/^l\.(\d+)\s?(.*)$/);
        if (m) { line = +m[1]; detail = (m[2] + " " + (lines[j + 1] ?? "").trim()).trim(); break; }
      }
      issues.push({ level: "error", message: l.slice(2).trim(), line, detail });
    } else {
      const w = l.match(/^(?:LaTeX|Package [\w-]+|Class [\w-]+) Warning: (.*)/);
      if (w) {
        let msg = w[1];
        for (let j = i + 1; j < lines.length && lines[j].startsWith("(") && !lines[j].startsWith("(./"); j++) msg += " " + lines[j].replace(/^\([\w-]+\)\s*/, "");
        const ln = msg.match(/on input line (\d+)/);
        issues.push({ level: "warning", message: msg.replace(/\s+/g, " ").trim(), line: ln ? +ln[1] : undefined });
      }
    }
  }
  // Errors first, drop exact duplicates and TeX's follow-on "giving up" messages.
  const seen = new Set<string>();
  const noise = /^(Emergency stop|==> Fatal error occurred)/;
  const real = issues.some((x) => x.level === "error" && !noise.test(x.message));
  return issues.filter((x) => { const k = x.level + x.message + x.line; if (seen.has(k) || (real && noise.test(x.message))) return false; seen.add(k); return true; }).sort((a, b) => (a.level === b.level ? 0 : a.level === "error" ? -1 : 1));
}

/** Rough word count of the prose in a .tex file. */
export function texWords(src: string) {
  const body = src.split(/\\begin\{document\}/)[1] ?? src;
  return (body
    .replace(/%.*$/gm, "")
    .replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$|\\\[[\s\S]*?\\\]/g, " ")
    .replace(/\\(?:begin|end|label|ref|cite|includegraphics|usepackage|documentclass)\s*(?:\[[^\]]*\])?\{[^}]*\}/g, " ")
    .replace(/\\[a-zA-Z@]+\*?/g, " ")
    .replace(/[{}[\]&~\\]/g, " ")
    .match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
}

/** sessionStorage key other pages use to open a project in the editor. */
export const IMPORT_KEY = "dk:latex-import";
