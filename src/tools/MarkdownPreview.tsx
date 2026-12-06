"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { renderMarkdown } from "@/lib/markdown";
import { downloadBlob } from "@/lib/utils";
import { Panel, Segmented, usePendingFile } from "./shared";

const SAMPLE = `# Project title

A short description with **bold**, *italic*, \`inline code\` and a [link](https://example.com).

## Features

- Runs in your browser
- [x] Safe preview: raw HTML is escaped
- [ ] Your next idea

> Markdown is a lightweight markup language.

| Tool | Category | Local |
| :--- | :------: | ----: |
| JSON Formatter | Data | ✓ |
| Regex Tester | Developer | ✓ |

\`\`\`js
console.log("hello, DevyKit");
\`\`\`
`;

export default function MarkdownPreview() {
  const [md, setMd] = useState(SAMPLE);
  const [view, setView] = useState<"split" | "preview" | "html">("split");
  usePendingFile(async (f) => setMd(await f.text()));
  const html = useMemo(() => renderMarkdown(md), [md]);
  const words = md.match(/\S+/g)?.length ?? 0;

  const doc = `<!doctype html>\n<html><head><meta charset="utf-8"><title>Document</title></head>\n<body>\n${html}\n</body></html>`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={view} onChange={setView} options={[{ value: "split", label: "Split" }, { value: "preview", label: "Preview" }, { value: "html", label: "HTML" }]} />
        <span className="text-xs text-muted">{words} words</span>
        <div className="ml-auto flex gap-2">
          <CopyButton value={html} label="Copy HTML" />
          <button className="btn-secondary" onClick={() => downloadBlob(new Blob([md], { type: "text/markdown" }), "document.md")}><Download className="size-4" /> .md</button>
          <button className="btn-secondary" onClick={() => downloadBlob(new Blob([doc], { type: "text/html" }), "document.html")}><Download className="size-4" /> .html</button>
        </div>
      </div>
      <div className={`grid gap-4 ${view === "split" ? "lg:grid-cols-2" : ""}`}>
        {view !== "preview" && view !== "html" && (
          <Panel title="Markdown">
            <textarea className="textarea h-[34rem] resize-none" value={md} onChange={(e) => setMd(e.target.value)} spellCheck={false} />
          </Panel>
        )}
        {view === "html" ? (
          <Panel title="HTML">
            <pre className="h-[34rem] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{html}</pre>
          </Panel>
        ) : (
          <Panel title="Preview">
            <div className="md-preview h-[34rem] overflow-auto px-1" dangerouslySetInnerHTML={{ __html: html }} />
          </Panel>
        )}
      </div>
    </div>
  );
}
