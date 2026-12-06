"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { formatBytes } from "@/lib/utils";
import { Panel, Segmented, usePendingFile } from "./shared";

const SAMPLE = `<!doctype html><html><head><meta charset="utf-8"><title>Demo</title><style>body{margin:0}</style></head><body><!-- main --><header class="top"><h1>Hello <em>world</em></h1><nav><a href="/">Home</a> <a href="/about">About</a></nav></header><main><p>Some <strong>bold</strong> text.<br>New line.</p><ul><li>One</li><li>Two</li></ul><img src="a.png" alt="A"><pre>  keep   this
   spacing</pre></main><script>console.log("hi")</script></body></html>`;

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "!doctype"]);
const INLINE = new Set(["a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "kbd", "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var", "br", "img", "label"]);
const RAW = new Set(["pre", "textarea", "script", "style"]);

/** Split HTML into tags, comments, raw blocks and text. */
function tokenize(html: string) {
  const out: { type: "tag" | "close" | "text" | "comment" | "raw"; value: string; name?: string }[] = [];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z!][\w:-]*)[^>]*>/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m.index > last) out.push({ type: "text", value: html.slice(last, m.index) });
    const tag = m[0];
    if (tag.startsWith("<!--")) out.push({ type: "comment", value: tag });
    else {
      const name = m[1].toLowerCase();
      if (tag.startsWith("</")) out.push({ type: "close", value: tag, name });
      else {
        out.push({ type: "tag", value: tag, name });
        // Keep raw content (pre, script, style…) exactly as written.
        if (RAW.has(name) && !tag.endsWith("/>")) {
          const end = html.toLowerCase().indexOf(`</${name}`, re.lastIndex);
          if (end > -1) {
            out.push({ type: "raw", value: html.slice(re.lastIndex, end) });
            re.lastIndex = end;
          }
        }
      }
    }
    last = re.lastIndex;
  }
  if (last < html.length) out.push({ type: "text", value: html.slice(last) });
  return out;
}

function beautify(html: string, ind: string) {
  let depth = 0;
  const lines: string[] = [];
  let line = "";
  const flush = () => { if (line.trim()) lines.push(ind.repeat(Math.max(0, depth)) + line.trim()); line = ""; };
  for (const t of tokenize(html)) {
    if (t.type === "text") { const s = t.value.replace(/\s+/g, " "); if (s.trim()) line += s; else if (line) line += " "; continue; }
    if (t.type === "raw") { line += t.value; continue; }
    if (t.type === "comment") { flush(); lines.push(ind.repeat(depth) + t.value); continue; }
    const inline = INLINE.has(t.name!);
    if (t.type === "close") {
      if (inline || RAW.has(t.name!)) { line += t.value; if (RAW.has(t.name!)) flush(); continue; }
      flush(); depth--; lines.push(ind.repeat(Math.max(0, depth)) + t.value); continue;
    }
    if (inline) { line += t.value; continue; }
    flush();
    if (RAW.has(t.name!)) { line = t.value; continue; }
    lines.push(ind.repeat(depth) + t.value);
    if (!VOID.has(t.name!) && !t.value.endsWith("/>")) depth++;
  }
  flush();
  return lines.join("\n");
}

function minify(html: string, keepComments: boolean) {
  return tokenize(html)
    .map((t) => (t.type === "comment" ? (keepComments ? t.value : "") : t.type === "text" ? t.value.replace(/\s+/g, " ") : t.type === "raw" ? t.value : t.value.replace(/\s+/g, " ")))
    .join("")
    .replace(/>\s+</g, "><")
    .trim();
}

export default function HtmlFormatter() {
  const [html, setHtml] = useState(SAMPLE);
  const [mode, setMode] = useState<"pretty" | "min">("pretty");
  const [indent, setIndent] = useState("2");
  const [comments, setComments] = useState<"keep" | "drop">("drop");
  usePendingFile(async (f) => setHtml(await f.text()));

  const out = useMemo(() => (mode === "pretty" ? beautify(html, indent === "tab" ? "\t" : " ".repeat(+indent)) : minify(html, comments === "keep")), [html, mode, indent, comments]);
  const a = new Blob([html]).size, b = new Blob([out]).size;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "pretty", label: "Beautify" }, { value: "min", label: "Minify" }]} />
        {mode === "pretty" ? <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }]} /> : <Segmented value={comments} onChange={setComments} options={[{ value: "drop", label: "Drop comments" }, { value: "keep", label: "Keep comments" }]} />}
        {mode === "min" && <span className="chip text-success">{formatBytes(a)} → {formatBytes(b)} · −{Math.max(0, Math.round((1 - b / a) * 100))}%</span>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="HTML" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setHtml("")}>Clear</button>}>
          <textarea className="textarea h-[28rem] resize-none" value={html} onChange={(e) => setHtml(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={mode === "pretty" ? "Beautified" : "Minified"} actions={<CopyButton value={out} iconOnly />}>
          <pre className="h-[28rem] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{out}</pre>
        </Panel>
      </div>
      <p className="text-xs text-muted">Contents of &lt;pre&gt;, &lt;textarea&gt;, &lt;script&gt; and &lt;style&gt; are kept exactly as written.</p>
    </div>
  );
}
