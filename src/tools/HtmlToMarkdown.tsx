"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, usePendingFile } from "./shared";

const SAMPLE = `<h1>Release notes</h1>
<p>DevyKit now has <strong>90+ tools</strong> and a <a href="https://devykit.site/study">study mode</a>.</p>
<h2>What's new</h2>
<ul>
  <li>Liquid Glass theme</li>
  <li>PDF previews
    <ul><li>Page thumbnails</li><li>Full-screen viewer</li></ul>
  </li>
</ul>
<blockquote>Everything runs in your browser.</blockquote>
<p>Run <code>npm run dev</code> to start:</p>
<pre><code class="language-bash">npm install
npm run dev</code></pre>
<table><tr><th>Tool</th><th>Category</th></tr><tr><td>Merge PDF</td><td>PDF</td></tr><tr><td>Regex Tester</td><td>Developer</td></tr></table>
<p><img src="/logo.png" alt="DevyKit logo"></p>`;

/** Convert a DOM tree to GitHub-flavoured Markdown. */
function toMd(node: Node, ctx: { list?: { ordered: boolean; index: number; depth: number } } = {}): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/\s+/g, " ");
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const kids = (c = ctx) => [...el.childNodes].map((n) => toMd(n, c)).join("");
  switch (tag) {
    case "h1": case "h2": case "h3": case "h4": case "h5": case "h6": return `\n\n${"#".repeat(+tag[1])} ${kids().trim()}\n\n`;
    case "p": case "div": case "section": case "article": case "header": case "footer": case "main": return `\n\n${kids().trim()}\n\n`;
    case "br": return "  \n";
    case "hr": return "\n\n---\n\n";
    case "strong": case "b": { const t = kids().trim(); return t ? `**${t}**` : ""; }
    case "em": case "i": { const t = kids().trim(); return t ? `*${t}*` : ""; }
    case "del": case "s": case "strike": return `~~${kids().trim()}~~`;
    case "code": return el.parentElement?.tagName.toLowerCase() === "pre" ? el.textContent ?? "" : `\`${el.textContent ?? ""}\``;
    case "pre": {
      const code = el.querySelector("code");
      const lang = (code?.className.match(/language-([\w+-]+)/) ?? [])[1] ?? "";
      return `\n\n\`\`\`${lang}\n${(code ?? el).textContent?.replace(/\n$/, "")}\n\`\`\`\n\n`;
    }
    case "a": { const href = el.getAttribute("href") ?? ""; const t = kids().trim(); return href ? `[${t || href}](${href}${el.title ? ` "${el.title}"` : ""})` : t; }
    case "img": return `![${el.getAttribute("alt") ?? ""}](${el.getAttribute("src") ?? ""})`;
    case "blockquote": return `\n\n${kids().trim().split("\n").map((l) => `> ${l}`).join("\n")}\n\n`;
    case "ul": case "ol": {
      const depth = ctx.list ? ctx.list.depth + 1 : 0;
      let i = 0;
      const items = [...el.children].filter((c) => c.tagName === "LI").map((li) => toMd(li, { list: { ordered: tag === "ol", index: ++i, depth } }));
      return `${depth ? "\n" : "\n\n"}${items.join("\n")}${depth ? "" : "\n\n"}`;
    }
    case "li": {
      const l = ctx.list!;
      const marker = l.ordered ? `${l.index}.` : "-";
      const body = kids({ list: l }).trim().replace(/\n{2,}/g, "\n");
      return `${"  ".repeat(l.depth)}${marker} ${body}`;
    }
    case "table": {
      const rows = [...el.querySelectorAll("tr")].map((tr) => [...tr.children].map((c) => toMd(c).trim().replace(/\|/g, "\\|").replace(/\n/g, " ")));
      if (!rows.length) return "";
      const w = Math.max(...rows.map((r) => r.length));
      const line = (r: string[]) => `| ${Array.from({ length: w }, (_, i) => r[i] ?? "").join(" | ")} |`;
      return `\n\n${line(rows[0])}\n| ${Array(w).fill("---").join(" | ")} |\n${rows.slice(1).map(line).join("\n")}\n\n`;
    }
    case "script": case "style": case "head": case "noscript": return "";
    default: return kids();
  }
}

export default function HtmlToMarkdown() {
  const [html, setHtml] = useState(SAMPLE);
  usePendingFile(async (f) => setHtml(await f.text()));
  const md = useMemo(() => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return toMd(doc.body).replace(/[ \t]+\n/g, (m) => (m.startsWith("  ") ? "  \n" : "\n")).replace(/\n{3,}/g, "\n\n").trim();
  }, [html]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="HTML" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setHtml("")}>Clear</button>}>
        <textarea className="textarea h-[30rem] resize-none" value={html} onChange={(e) => setHtml(e.target.value)} spellCheck={false} />
      </Panel>
      <Panel title="Markdown" actions={<CopyButton value={md} iconOnly />}>
        <pre className="h-[30rem] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{md}</pre>
      </Panel>
    </div>
  );
}
