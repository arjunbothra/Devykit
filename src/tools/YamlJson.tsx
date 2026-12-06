"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import YAML from "yaml";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, usePendingFile } from "./shared";

const SAMPLE = `# Service config
name: devykit
version: 2
features:
  - local-processing
  - no-uploads
server:
  port: 3000
  tls: false
owners:
  - name: Ada
    role: maintainer
`;

export default function YamlJson() {
  const [dir, setDir] = useState<"y2j" | "j2y">("y2j");
  const [input, setInput] = useState(SAMPLE);
  const [indent, setIndent] = useState("2");
  usePendingFile(async (f) => {
    setDir(f.name.toLowerCase().endsWith(".json") ? "j2y" : "y2j");
    setInput(await f.text());
  });

  const out = useMemo(() => {
    if (!input.trim()) return { text: "" };
    try {
      if (dir === "y2j") {
        const docs = YAML.parseAllDocuments(input);
        const err = docs.flatMap((d) => d.errors)[0];
        if (err) throw new Error(err.message);
        const values = docs.map((d) => d.toJS());
        return { text: JSON.stringify(values.length === 1 ? values[0] : values, null, indent === "min" ? undefined : +indent) };
      }
      return { text: YAML.stringify(JSON.parse(input), { indent: indent === "min" ? 2 : +indent }) };
    } catch (e) {
      return { text: "", error: (e as Error).message };
    }
  }, [input, dir, indent]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={dir} onChange={setDir} options={[{ value: "y2j", label: "YAML → JSON" }, { value: "j2y", label: "JSON → YAML" }]} />
        <button className="btn-ghost" onClick={() => { if (!out.error) { setInput(out.text); setDir(dir === "y2j" ? "j2y" : "y2j"); } }}><ArrowLeftRight className="size-4" /> Swap</button>
        <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, ...(dir === "y2j" ? [{ value: "min", label: "Minify" }] : [])]} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={dir === "y2j" ? "YAML" : "JSON"}>
          <textarea className="textarea h-[28rem] resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={dir === "y2j" ? "JSON" : "YAML"} actions={<CopyButton value={out.text} iconOnly />}>
          {out.error ? <p className="h-[28rem] text-sm text-danger">{out.error}</p> : <pre className="h-[28rem] overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px]">{out.text}</pre>}
        </Panel>
      </div>
    </div>
  );
}
