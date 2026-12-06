"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

export default function UrlEncoder() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [scope, setScope] = useState<"component" | "full">("component");
  const [input, setInput] = useState("https://example.com/search?q=hello world&lang=en&tags=a,b");

  const output = useMemo(() => {
    try {
      if (mode === "encode") return scope === "component" ? encodeURIComponent(input) : encodeURI(input);
      return scope === "component" ? decodeURIComponent(input.replace(/\+/g, " ")) : decodeURI(input);
    } catch {
      return null;
    }
  }, [input, mode, scope]);

  const parsed = useMemo(() => {
    const candidate = mode === "decode" && output ? output : input;
    try {
      const u = new URL(candidate.trim());
      return { u, params: [...u.searchParams.entries()] };
    } catch {
      return null;
    }
  }, [input, output, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }]} />
        <Segmented value={scope} onChange={setScope} options={[{ value: "component", label: "Component" }, { value: "full", label: "Full URL" }]} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Input">
          <textarea className="textarea h-40 resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title="Output" actions={<CopyButton value={output ?? ""} iconOnly />}>
          {output === null ? <p className="h-40 text-sm text-danger">Malformed percent-encoding.</p> : <textarea readOnly className="textarea h-40 resize-none bg-surface-2/50" value={output} />}
        </Panel>
      </div>
      {parsed && (
        <Panel title="URL breakdown">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[120px_1fr]">
            {[["Protocol", parsed.u.protocol], ["Host", parsed.u.host], ["Path", parsed.u.pathname], ["Hash", parsed.u.hash || "—"]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-all font-mono">{v}</dd></div>
            ))}
          </dl>
          {parsed.params.length > 0 && (
            <table className="mt-4 w-full text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="pb-1.5 font-medium">Parameter</th><th className="pb-1.5 font-medium">Value</th></tr></thead>
              <tbody className="divide-y divide-border">
                {parsed.params.map(([k, v], i) => <tr key={i}><td className="py-1.5 pr-4 font-mono text-accent">{k}</td><td className="break-all font-mono">{v}</td></tr>)}
              </tbody>
            </table>
          )}
        </Panel>
      )}
    </div>
  );
}
