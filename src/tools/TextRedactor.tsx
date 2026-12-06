"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";
import { Panel, Segmented, Toggle } from "./shared";

const RULES = [
  { id: "email", label: "Email addresses", re: /[\w.+-]+@[\w-]+\.[\w.-]+/g, tag: "EMAIL" },
  { id: "phone", label: "Phone numbers", re: /(?<![\w.])\+?\(?\d[\d\s().-]{7,}\d(?!\w)/g, tag: "PHONE" },
  { id: "card", label: "Card numbers", re: /\b(?:\d[ -]?){13,19}\b/g, tag: "CARD" },
  { id: "ip", label: "IP addresses", re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, tag: "IP" },
  { id: "url", label: "Links", re: /https?:\/\/[^\s)]+/g, tag: "URL" },
  { id: "secret", label: "API keys and tokens", re: /\b(?:sk|pk|rk|ghp|gho|xox[abp]|AKIA)[-_A-Za-z0-9]{12,}\b|\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, tag: "SECRET" },
  { id: "ssn", label: "US SSN", re: /\b\d{3}-\d{2}-\d{4}\b/g, tag: "SSN" },
  { id: "date", label: "Dates", re: /\b\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}\b/g, tag: "DATE" },
] as const;

const APPLY_ORDER = ["secret", "email", "url", "ssn", "card", "ip", "date", "phone"];

const SAMPLE = `Hi team, please contact Priya at priya.k@example.com or +1 (415) 555-0132.
Server 10.0.4.17 was rotated on 2024-03-18. New key: sk_live_51Hx9QpLmT8vYb2KzA
Card on file: 4242 4242 4242 4242. Docs: https://internal.example.com/runbook`;

export default function TextRedactor() {
  const [text, setText] = useState(SAMPLE);
  const [on, setOn] = useState<Record<string, boolean>>({ email: true, phone: true, card: true, ip: true, url: false, secret: true, ssn: true, date: false });
  const [custom, setCustom] = useState("Priya");
  const [style, setStyle] = useState<"tag" | "block" | "stars">("tag");

  const counts: Record<string, number> = {};
  const mask = (m: string, tag: string) => (style === "tag" ? `[${tag}]` : style === "block" ? "█".repeat(Math.min(m.length, 12)) : m.replace(/[^\s]/g, "*"));
  let out = text;
  // Most specific patterns first, so a card number or IP isn't mistaken for a phone number.
  for (const id of APPLY_ORDER) {
    const r = RULES.find((x) => x.id === id)!;
    if (!on[id]) continue;
    out = out.replace(r.re, (m) => {
      if (id === "phone" && (m.match(/\d/g)?.length ?? 0) < 9) return m; // too short to be a phone number (e.g. a date)
      counts[id] = (counts[id] ?? 0) + 1;
      return mask(m, r.tag);
    });
  }
  const words = custom.split(/[\n,]/).map((w) => w.trim()).filter(Boolean);
  let customCount = 0;
  for (const w of words) {
    out = out.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => { customCount++; return mask(m, "REDACTED"); });
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0) + customCount;

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="space-y-4">
        <Panel title="Find and hide">
          <div className="divide-y divide-border">
            {RULES.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <div className="flex-1"><Toggle checked={!!on[r.id]} onChange={(v) => setOn({ ...on, [r.id]: v })} label={r.label} /></div>
                {counts[r.id] ? <span className="chip">{counts[r.id]}</span> : null}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Custom words">
          <textarea className="textarea h-20" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Names, project codes… one per line or comma-separated" />
          {customCount > 0 && <p className="mt-1 text-xs text-muted">{customCount} matches</p>}
        </Panel>
        <Panel title="Replace with"><Segmented value={style} onChange={setStyle} options={[{ value: "tag", label: "[LABEL]" }, { value: "block", label: "████" }, { value: "stars", label: "****" }]} /></Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Original"><textarea className="textarea h-44 font-mono text-[13px]" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} /></Panel>
        <Panel title={<span>Redacted <span className={cn("ml-1 text-xs font-normal", total ? "text-success" : "text-muted")}>{total} item{total === 1 ? "" : "s"} hidden</span></span>} actions={<CopyButton value={out} iconOnly />}>
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px]">{out}</pre>
        </Panel>
        <p className="text-xs text-muted">Pattern matching catches common formats, not everything. Read the result before you share it.</p>
      </div>
    </div>
  );
}
