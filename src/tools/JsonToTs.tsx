"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";

const SAMPLE = `{
  "id": 42,
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "active": true,
  "tags": ["math", "poetry"],
  "address": { "city": "London", "zip": null },
  "posts": [
    { "id": 1, "title": "Notes", "likes": 120 },
    { "id": 2, "title": "On engines", "draft": true }
  ]
}`;

const pascal = (s: string) => s.replace(/(^|[^a-zA-Z0-9]+)([a-zA-Z0-9])/g, (_, __, c) => c.toUpperCase()).replace(/^\d/, "_$&") || "Item";
const singular = (s: string) => (s.endsWith("ies") ? s.slice(0, -3) + "y" : s.endsWith("ses") ? s.slice(0, -2) : s.endsWith("s") && !s.endsWith("ss") ? s.slice(0, -1) : s + "Item");
const validKey = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

type Opts = { useType: boolean; optionalNull: boolean; readonly: boolean; exportIt: boolean };

function generate(root: unknown, rootName: string, o: Opts) {
  const decls = new Map<string, string>();
  const usedNames = new Set<string>();

  const uniqueName = (base: string) => {
    let n = base, i = 2;
    while (usedNames.has(n)) n = `${base}${i++}`;
    usedNames.add(n);
    return n;
  };

  const typeOf = (v: unknown, name: string): string => {
    if (v === null) return "null";
    if (Array.isArray(v)) {
      if (!v.length) return "unknown[]";
      // Merge all object items into one shape; mark keys missing from some items optional.
      if (v.every((x) => x && typeof x === "object" && !Array.isArray(x))) return `${objectType(v as Record<string, unknown>[], singular(name))}[]`;
      const types = [...new Set(v.map((x) => typeOf(x, singular(name))))];
      return types.length === 1 ? `${types[0]}[]` : `(${types.join(" | ")})[]`;
    }
    if (typeof v === "object") return objectType([v as Record<string, unknown>], name);
    return typeof v === "number" || typeof v === "string" || typeof v === "boolean" ? typeof v : "unknown";
  };

  const objectType = (items: Record<string, unknown>[], name: string) => {
    const iname = uniqueName(pascal(name));
    const keys = [...new Set(items.flatMap(Object.keys))];
    const fields = keys.map((k) => {
      const present = items.filter((it) => k in it);
      const types = [...new Set(present.map((it) => typeOf(it[k], k)))];
      let optional = present.length < items.length;
      let t = types.filter((x) => !(o.optionalNull && x === "null"));
      if (o.optionalNull && types.includes("null")) optional = true;
      if (!t.length) t = ["null"];
      return `  ${o.readonly ? "readonly " : ""}${validKey(k)}${optional ? "?" : ""}: ${t.join(" | ")};`;
    });
    const ex = o.exportIt ? "export " : "";
    decls.set(iname, o.useType ? `${ex}type ${iname} = {\n${fields.join("\n")}\n};` : `${ex}interface ${iname} {\n${fields.join("\n")}\n}`);
    return iname;
  };

  const top = typeOf(root, rootName);
  const blocks = [...decls.values()].reverse();
  if (!decls.has(top)) blocks.unshift(`${o.exportIt ? "export " : ""}type ${pascal(rootName)} = ${top};`);
  return blocks.join("\n\n");
}

export default function JsonToTs() {
  const [json, setJson] = useState(SAMPLE);
  const [name, setName] = useState("User");
  const [kind, setKind] = useState<"interface" | "type">("interface");
  const [optionalNull, setOptionalNull] = useState(false);
  const [readonly, setReadonly] = useState(false);
  const [exportIt, setExportIt] = useState(true);
  usePendingFile(async (f) => setJson(await f.text()));

  const out = useMemo(() => {
    try {
      return { text: generate(JSON.parse(json), name || "Root", { useType: kind === "type", optionalNull, readonly, exportIt }) };
    } catch (e) {
      return { text: "", error: (e as Error).message };
    }
  }, [json, name, kind, optionalNull, readonly, exportIt]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <label className="flex items-center gap-2 text-sm"><span className="text-muted">Root name</span><input className="input h-8 w-32 font-mono" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <Segmented value={kind} onChange={setKind} options={[{ value: "interface", label: "interface" }, { value: "type", label: "type" }]} />
        <div className="w-28"><Toggle checked={exportIt} onChange={setExportIt} label="export" /></div>
        <div className="w-32"><Toggle checked={readonly} onChange={setReadonly} label="readonly" /></div>
        <div className="w-48"><Toggle checked={optionalNull} onChange={setOptionalNull} label="null → optional" /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="JSON"><textarea className="textarea h-[28rem] resize-none" value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} /></Panel>
        <Panel title="TypeScript" actions={<CopyButton value={out.text} iconOnly />}>
          {out.error ? <p className="h-[28rem] text-sm text-danger">{out.error}</p> : <pre className="h-[28rem] overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed">{out.text}</pre>}
        </Panel>
      </div>
    </div>
  );
}
