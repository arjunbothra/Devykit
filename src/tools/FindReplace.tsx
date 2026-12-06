"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Toggle, usePendingFile } from "./shared";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function FindReplace() {
  const [text, setText] = useState("The colour of the sky is grey.\nMy favourite colour is blue.\nColour me impressed.");
  const [find, setFind] = useState("colour");
  const [repl, setRepl] = useState("color");
  const [useRegex, setUseRegex] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [preserveCase, setPreserveCase] = useState(true);
  usePendingFile(async (f) => setText(await f.text()));

  const res = useMemo(() => {
    if (!find) return { out: text, count: 0 };
    try {
      let src = useRegex ? find : escapeRe(find);
      if (wholeWord) src = `\\b(?:${src})\\b`;
      const re = new RegExp(src, matchCase ? "g" : "gi");
      let count = 0;
      const out = text.replace(re, (m, ...args) => {
        count++;
        // Expand $1-style groups when using regex.
        let r = useRegex ? repl.replace(/\$(\d+)/g, (_, n) => (typeof args[+n - 1] === "string" ? args[+n - 1] : "")) : repl;
        if (preserveCase && !matchCase) {
          if (m === m.toUpperCase() && m !== m.toLowerCase()) r = r.toUpperCase();
          else if (m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase()) r = r.charAt(0).toUpperCase() + r.slice(1);
        }
        return r;
      });
      return { out, count };
    } catch (e) {
      return { out: "", count: 0, error: (e as Error).message };
    }
  }, [text, find, repl, useRegex, matchCase, wholeWord, preserveCase]);

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">Find</span><input className="input h-10 font-mono" value={find} onChange={(e) => setFind(e.target.value)} placeholder={useRegex ? "regex, e.g. (\\d+)px" : "text to find"} /></label>
          <label><span className="label">Replace with</span><input className="input h-10 font-mono" value={repl} onChange={(e) => setRepl(e.target.value)} placeholder={useRegex ? "use $1 for groups" : "replacement"} /></label>
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Toggle checked={matchCase} onChange={setMatchCase} label="Match case" />
          <Toggle checked={wholeWord} onChange={setWholeWord} label="Whole words" />
          <Toggle checked={useRegex} onChange={setUseRegex} label="Regular expression" />
          <Toggle checked={preserveCase} onChange={setPreserveCase} label="Preserve case" />
        </div>
        {res.error && <p className="text-sm text-danger">{res.error}</p>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Text"><textarea className="textarea h-80 resize-none font-sans text-[15px]" value={text} onChange={(e) => setText(e.target.value)} /></Panel>
        <Panel
          title={<span className="flex items-center gap-2">Result <span className="chip">{res.count} replaced</span></span>}
          actions={<><button className="btn-ghost h-8 text-xs" disabled={!res.count} onClick={() => setText(res.out)}>Apply</button><CopyButton value={res.out} iconOnly /></>}
        >
          <textarea readOnly className="textarea h-80 resize-none bg-surface-2/50 font-sans text-[15px]" value={res.out} />
        </Panel>
      </div>
    </div>
  );
}
