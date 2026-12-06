"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

type Kind = "json" | "js" | "unicode" | "regex" | "csv" | "sql";

const ESCAPE: Record<Kind, (s: string) => string> = {
  json: (s) => JSON.stringify(s).slice(1, -1),
  js: (s) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/`/g, "\\`").replace(/\$\{/g, "\\${").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t"),
  unicode: (s) => [...s].map((c) => { const n = c.codePointAt(0)!; return n < 128 ? c : n > 0xffff ? `\\u{${n.toString(16)}}` : `\\u${n.toString(16).padStart(4, "0")}`; }).join(""),
  regex: (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"),
  csv: (s) => `"${s.replace(/"/g, '""')}"`,
  sql: (s) => `'${s.replace(/'/g, "''")}'`,
};

const UNESCAPE: Record<Kind, (s: string) => string> = {
  json: (s) => JSON.parse(`"${s.replace(/(^|[^\\])"/g, '$1\\"')}"`),
  js: (s) => s.replace(/\\(u\{[0-9a-f]+\}|u[0-9a-f]{4}|x[0-9a-f]{2}|[\s\S])/gi, (_, e: string) => {
    if (e[0] === "u") return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ""), 16));
    if (e[0] === "x") return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0" } as Record<string, string>)[e] ?? e;
  }),
  unicode: (s) => s.replace(/\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})/gi, (_, a, b) => String.fromCodePoint(parseInt(a ?? b, 16))),
  regex: (s) => s.replace(/\\([.*+?^${}()|[\]\\/])/g, "$1"),
  csv: (s) => s.replace(/^"|"$/g, "").replace(/""/g, '"'),
  sql: (s) => s.replace(/^'|'$/g, "").replace(/''/g, "'"),
};

export default function StringEscape() {
  const [kind, setKind] = useState<Kind>("json");
  const [dir, setDir] = useState<"esc" | "unesc">("esc");
  const [input, setInput] = useState('She said "hi"\nand left — café ✓');

  const out = useMemo(() => {
    try {
      return { text: (dir === "esc" ? ESCAPE : UNESCAPE)[kind](input) };
    } catch {
      return { text: "", error: "This isn’t a valid escaped string for this format." };
    }
  }, [input, kind, dir]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={kind} onChange={setKind} options={[{ value: "json", label: "JSON" }, { value: "js", label: "JavaScript" }, { value: "unicode", label: "Unicode" }, { value: "regex", label: "Regex" }, { value: "csv", label: "CSV" }, { value: "sql", label: "SQL" }]} />
        <Segmented value={dir} onChange={setDir} options={[{ value: "esc", label: "Escape" }, { value: "unesc", label: "Unescape" }]} />
        <button className="btn-ghost" onClick={() => { if (!out.error) { setInput(out.text); setDir(dir === "esc" ? "unesc" : "esc"); } }}><ArrowDownUp className="size-4" /> Swap</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Input"><textarea className="textarea h-72 resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} /></Panel>
        <Panel title={dir === "esc" ? "Escaped" : "Unescaped"} actions={<CopyButton value={out.text} iconOnly />}>
          {out.error ? <p className="h-72 text-sm text-danger">{out.error}</p> : <textarea readOnly className="textarea h-72 resize-none bg-surface-2/50" value={out.text} />}
        </Panel>
      </div>
    </div>
  );
}
