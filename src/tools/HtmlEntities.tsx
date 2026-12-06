"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle } from "./shared";

const BASIC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function encode(s: string, allNonAscii: boolean) {
  let out = s.replace(/[&<>"']/g, (c) => BASIC[c]);
  if (allNonAscii) out = out.replace(/[^\x00-\x7F]/gu, (c) => `&#x${c.codePointAt(0)!.toString(16).toUpperCase()};`);
  return out;
}

function decode(s: string) {
  // DOMParser decodes every named and numeric entity without executing anything.
  return new DOMParser().parseFromString(`<!doctype html><body>${s.replace(/</g, "&lt;")}`, "text/html").body.textContent ?? "";
}

export default function HtmlEntities() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState(`<a href="/docs?x=1&y=2">Café & “quotes”</a>`);
  const [all, setAll] = useState(false);
  const output = useMemo(() => (mode === "encode" ? encode(input, all) : decode(input)), [input, mode, all]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <Segmented value={mode} onChange={setMode} options={[{ value: "encode", label: "Escape" }, { value: "decode", label: "Unescape" }]} />
        {mode === "encode" && <div className="w-64"><Toggle checked={all} onChange={setAll} label="Also encode non-ASCII" /></div>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Input"><textarea className="textarea h-64 resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} /></Panel>
        <Panel title="Output" actions={<CopyButton value={output} iconOnly />}><textarea readOnly className="textarea h-64 resize-none bg-surface-2/50" value={output} /></Panel>
      </div>
    </div>
  );
}
