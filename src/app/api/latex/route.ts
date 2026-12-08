/**
 * LaTeX compile proxy.
 *
 * The browser can't call texlive.net directly (no CORS), so the editor posts its
 * project here and we forward it. Nothing is stored or logged: the request is
 * relayed and the PDF (or TeX log on failure) is streamed straight back.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

const UPSTREAM = "https://texlive.net/cgi-bin/latexcgi";
const ENGINES = new Set(["pdflatex", "xelatex", "lualatex"]);
const MAX_FILES = 40;
const MAX_BYTES = 4_000_000; // stays under Vercel's 4.5 MB request limit
const NAME = /^(?:[\w.-]+\/)*[\w.-]+\.(?:tex|bib|bst|cls|sty|eps|txt|csv|dat|tikz|def|cfg|clo|ltx)$/i;

// Light per-instance rate limit so one visitor can't hammer the free upstream service.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 20;
}

type Body = { engine?: string; main?: string; files?: { name: string; content: string }[] };

const text = (msg: string, status: number) => new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return text("Too many compiles in a minute. Wait a few seconds and try again.", 429);

  const raw = await req.text();
  if (raw.length > MAX_BYTES) return text("Project is too large to compile online (4 MB limit). Use smaller or fewer images.", 413);

  let body: Body;
  try { body = JSON.parse(raw); } catch { return text("Bad request.", 400); }

  const engine = ENGINES.has(body.engine ?? "") ? body.engine! : "pdflatex";
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length || files.length > MAX_FILES) return text(`A project needs 1–${MAX_FILES} files.`, 400);
  for (const f of files) {
    if (typeof f?.name !== "string" || typeof f?.content !== "string" || !NAME.test(f.name) || f.name.includes("..")) {
      return text(`“${String(f?.name)}” isn’t an allowed file name.`, 400);
    }
  }
  const main = files.find((f) => f.name === body.main) ?? files[0];

  // texlive.net compiles the first file, which it expects to be called document.tex.
  const form = new FormData();
  form.append("filecontents[]", main.content);
  form.append("filename[]", "document.tex");
  for (const f of files) {
    if (f === main) continue;
    form.append("filecontents[]", f.content);
    form.append("filename[]", f.name);
  }
  form.append("engine", engine);
  form.append("return", "pdf");

  let upstream: Response;
  try {
    upstream = await fetch(UPSTREAM, { method: "POST", body: form, redirect: "follow", headers: { "user-agent": "DevyKit LaTeX editor" }, signal: AbortSignal.timeout(55_000) });
  } catch {
    return text("The compile server didn’t respond. It may be busy; try again in a moment.", 504);
  }
  if (!upstream.ok) return text(`The compile server returned an error (${upstream.status}). Try again in a moment.`, 502);

  const type = upstream.headers.get("content-type") ?? "";
  const bytes = await upstream.arrayBuffer();
  if (type.includes("application/pdf")) {
    return new Response(bytes, { status: 200, headers: { "content-type": "application/pdf", "cache-control": "no-store" } });
  }
  // On a failed compile texlive.net sends the TeX log instead of a PDF.
  return new Response(bytes, { status: 422, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
