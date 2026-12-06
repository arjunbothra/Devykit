"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { formatBytes } from "@/lib/utils";
import { Panel, Segmented, usePendingFile } from "./shared";

const SAMPLE = `/* Card component */
.card {
  display: flex;
  padding: 16px 24px;
  border-radius: 12px;
  background-color: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.card:hover { transform: translateY(-2px); }

@media (max-width: 640px) {
  .card { padding: 12px; }
}`;

/** Pull strings out first so minification never touches their contents. */
function protect(css: string) {
  const strings: string[] = [];
  const src = css.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, (m) => `\u0000${strings.push(m) - 1}\u0000`);
  return { src, restore: (s: string) => s.replace(/\u0000(\d+)\u0000/g, (_, i) => strings[+i]) };
}

function minify(css: string, keepLicense: boolean) {
  const { src, restore } = protect(css);
  const out = src
    .replace(/\/\*([\s\S]*?)\*\//g, (m, body) => (keepLicense && body.startsWith("!") ? m : ""))
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>+~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .replace(/\b0(px|em|rem|%|pt|vh|vw)\b/g, "0")
    .replace(/(:|\s)0\.(\d)/g, "$1.$2")
    .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3\b/gi, "#$1$2$3")
    .replace(/[^{}]+\{\}/g, "")
    .trim();
  return restore(out);
}

function beautify(css: string, ind: string) {
  const { src, restore } = protect(css);
  let depth = 0;
  let out = "";
  const flat = src.replace(/\s+/g, " ").replace(/\s*([{};])\s*/g, "$1");
  for (let i = 0; i < flat.length; i++) {
    const c = flat[i];
    if (c === "{") {
      out = out.trimEnd() + " {\n" + ind.repeat(++depth);
    } else if (c === "}") {
      out = out.trimEnd() + "\n" + ind.repeat(Math.max(0, --depth)) + "}\n" + (depth === 0 ? "\n" : "") + ind.repeat(depth);
    } else if (c === ";") {
      out += ";\n" + ind.repeat(depth);
    } else if (c === "/" && flat[i + 1] === "*") {
      const end = flat.indexOf("*/", i + 2);
      const comment = flat.slice(i, end + 2);
      out += comment + "\n" + ind.repeat(depth);
      i = end + 1;
    } else if (c === ":" && depth > 0) {
      // A colon is a declaration separator unless a "{" comes before the next ";" or "}" (then it's a selector like a:hover).
      const rest = flat.slice(i + 1);
      const brace = rest.indexOf("{");
      const stop = Math.min(...[rest.indexOf(";"), rest.indexOf("}")].map((x) => (x < 0 ? Infinity : x)));
      out += brace >= 0 && brace < stop ? ":" : ": ";
      if (flat[i + 1] === " ") i++;
    } else out += c;
  }
  return restore(out.replace(/\n\s*\n\s*\n/g, "\n\n").trim()) + "\n";
}

export default function CssMinifier() {
  const [css, setCss] = useState(SAMPLE);
  const [mode, setMode] = useState<"min" | "pretty">("min");
  const [indent, setIndent] = useState("2");
  usePendingFile(async (f) => setCss(await f.text()));

  const out = useMemo(() => (mode === "min" ? minify(css, true) : beautify(css, indent === "tab" ? "\t" : " ".repeat(+indent))), [css, mode, indent]);
  const before = new Blob([css]).size, after = new Blob([out]).size;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "min", label: "Minify" }, { value: "pretty", label: "Beautify" }]} />
        {mode === "pretty" && <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }]} />}
        {mode === "min" && css && <span className="chip text-success">{formatBytes(before)} → {formatBytes(after)} · −{Math.max(0, Math.round((1 - after / before) * 100))}%</span>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="CSS" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setCss("")}>Clear</button>}>
          <textarea className="textarea h-[28rem] resize-none" value={css} onChange={(e) => setCss(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={mode === "min" ? "Minified" : "Beautified"} actions={<CopyButton value={out} iconOnly />}>
          <pre className="h-[28rem] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{out}</pre>
        </Panel>
      </div>
    </div>
  );
}
