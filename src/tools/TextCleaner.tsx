"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";

type Opts = {
  trim: boolean;
  collapse: boolean;
  removeEmpty: boolean;
  dedupe: boolean;
  ignoreCase: boolean;
  stripHtml: boolean;
  smartQuotes: boolean;
  sort: "none" | "az" | "za" | "length" | "reverse";
};

function clean(text: string, o: Opts) {
  let t = text;
  if (o.stripHtml) t = t.replace(/<[^>]*>/g, "");
  if (o.smartQuotes) t = t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...");
  let lines = t.split(/\r?\n/);
  if (o.trim) lines = lines.map((l) => l.trim());
  if (o.collapse) lines = lines.map((l) => l.replace(/[ \t]+/g, " "));
  if (o.removeEmpty) lines = lines.filter((l) => l.trim() !== "");
  if (o.dedupe) {
    const seen = new Set<string>();
    lines = lines.filter((l) => {
      const k = o.ignoreCase ? l.toLowerCase() : l;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  if (o.sort === "az") lines.sort(collator.compare);
  if (o.sort === "za") lines.sort((a, b) => collator.compare(b, a));
  if (o.sort === "length") lines.sort((a, b) => a.length - b.length);
  if (o.sort === "reverse") lines.reverse();
  return lines.join("\n");
}

export default function TextCleaner() {
  const [input, setInput] = useState("  banana\napple  \n\nCherry\napple\n   banana   \n<b>date</b>\n“quoted”  —  text");
  const [o, setO] = useState<Opts>({ trim: true, collapse: true, removeEmpty: true, dedupe: true, ignoreCase: false, stripHtml: false, smartQuotes: false, sort: "none" });
  usePendingFile(async (f) => setInput(await f.text()));

  const output = useMemo(() => clean(input, o), [input, o]);
  const set = <K extends keyof Opts>(k: K) => (v: Opts[K]) => setO({ ...o, [k]: v });
  const inLines = input.split(/\r?\n/).length;
  const outLines = output ? output.split("\n").length : 0;

  return (
    <div className="space-y-4">
      <div className="card grid gap-x-8 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Toggle checked={o.trim} onChange={set("trim")} label="Trim lines" />
        <Toggle checked={o.collapse} onChange={set("collapse")} label="Collapse spaces" />
        <Toggle checked={o.removeEmpty} onChange={set("removeEmpty")} label="Remove empty lines" />
        <Toggle checked={o.dedupe} onChange={set("dedupe")} label="Remove duplicates" />
        <Toggle checked={o.ignoreCase} onChange={set("ignoreCase")} label="…ignoring case" />
        <Toggle checked={o.stripHtml} onChange={set("stripHtml")} label="Strip HTML tags" />
        <Toggle checked={o.smartQuotes} onChange={set("smartQuotes")} label="Plain quotes & dashes" />
        <div className="flex items-center justify-between gap-2 py-1 text-sm lg:col-span-1">
          Sort
          <Segmented value={o.sort} onChange={set("sort")} options={[{ value: "none", label: "—" }, { value: "az", label: "A→Z" }, { value: "za", label: "Z→A" }, { value: "length", label: "Len" }, { value: "reverse", label: "Rev" }]} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Input · ${inLines} lines`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setInput("")}>Clear</button>}>
          <textarea className="textarea h-80 resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={`Output · ${outLines} lines${inLines - outLines > 0 ? ` (−${inLines - outLines})` : ""}`} actions={<CopyButton value={output} iconOnly />}>
          <textarea readOnly className="textarea h-80 resize-none bg-surface-2/50" value={output} />
        </Panel>
      </div>
    </div>
  );
}
