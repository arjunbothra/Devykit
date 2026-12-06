"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, usePendingFile } from "./shared";

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?><catalog><book id="bk101"><author>Gambardella, Matthew</author><title>XML Developer's Guide</title><price currency="USD">44.95</price><!-- first edition --><tags><tag>xml</tag><tag>reference</tag></tags></book><book id="bk102"><author>Ralls, Kim</author><title>Midnight Rain</title><price currency="USD">5.95</price></book></catalog>`;

const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => escText(s).replace(/"/g, "&quot;");

function serialize(node: Node, depth: number, ind: string): string {
  const pad = ind.repeat(depth);
  switch (node.nodeType) {
    case Node.ELEMENT_NODE: {
      const el = node as Element;
      const attrs = [...el.attributes].map((a) => ` ${a.name}="${escAttr(a.value)}"`).join("");
      const kids = [...el.childNodes].filter((c) => !(c.nodeType === Node.TEXT_NODE && !c.textContent!.trim()));
      if (!kids.length) return `${pad}<${el.tagName}${attrs}/>`;
      if (kids.length === 1 && kids[0].nodeType === Node.TEXT_NODE) return `${pad}<${el.tagName}${attrs}>${escText(kids[0].textContent!.trim())}</${el.tagName}>`;
      return `${pad}<${el.tagName}${attrs}>\n${kids.map((c) => serialize(c, depth + 1, ind)).join("\n")}\n${pad}</${el.tagName}>`;
    }
    case Node.TEXT_NODE: return pad + escText(node.textContent!.trim());
    case Node.CDATA_SECTION_NODE: return `${pad}<![CDATA[${node.textContent}]]>`;
    case Node.COMMENT_NODE: return `${pad}<!--${node.textContent}-->`;
    case Node.PROCESSING_INSTRUCTION_NODE: return `${pad}<?${(node as ProcessingInstruction).target} ${node.textContent}?>`;
    default: return "";
  }
}

export default function XmlFormatter() {
  const [xml, setXml] = useState(SAMPLE);
  const [indent, setIndent] = useState<"2" | "4" | "tab" | "min">("2");
  usePendingFile(async (f) => setXml(await f.text()));

  const res = useMemo(() => {
    if (!xml.trim()) return { text: "" };
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const err = doc.querySelector("parsererror");
    if (err) return { text: "", error: err.textContent?.replace(/\s+/g, " ").replace(/Below is a rendering.*$/, "").trim() };
    const decl = xml.trim().match(/^<\?xml[^>]*\?>/)?.[0];
    if (indent === "min") {
      const body = new XMLSerializer().serializeToString(doc).replace(/>\s+</g, "><");
      return { text: (decl && !body.startsWith("<?xml") ? decl : "") + body, nodes: doc.getElementsByTagName("*").length };
    }
    const ind = indent === "tab" ? "\t" : " ".repeat(+indent);
    const body = [...doc.childNodes].map((n) => serialize(n, 0, ind)).join("\n");
    return { text: (decl ? decl + "\n" : "") + body, nodes: doc.getElementsByTagName("*").length };
  }, [xml, indent]);

  return (
    <div className="space-y-4">
      <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }, { value: "min", label: "Minify" }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="XML" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setXml("")}>Clear</button>}>
          <textarea className="textarea h-[28rem] resize-none" value={xml} onChange={(e) => setXml(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel
          title={res.error ? <span className="text-danger">Invalid XML</span> : <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> Well-formed · {res.nodes ?? 0} elements</span>}
          actions={<CopyButton value={res.text} iconOnly />}
        >
          {res.error ? <p className="h-[28rem] text-sm text-danger">{res.error}</p> : <pre className="h-[28rem] overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed">{res.text}</pre>}
        </Panel>
      </div>
    </div>
  );
}
