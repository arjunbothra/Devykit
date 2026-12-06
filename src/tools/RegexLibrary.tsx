"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

type P = { name: string; group: string; pattern: string; flags: string; desc: string; sample: string };

const PATTERNS: P[] = [
  { name: "Email address", group: "Web", pattern: String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`, flags: "g", desc: "Practical email matcher (not full RFC 5322).", sample: "Write to ada@example.com or ops+alerts@mail.example.co.uk" },
  { name: "URL", group: "Web", pattern: String.raw`https?:\/\/[^\s/$.?#].[^\s]*`, flags: "gi", desc: "http and https links.", sample: "Docs at https://example.com/docs?id=1 and http://test.dev" },
  { name: "Domain name", group: "Web", pattern: String.raw`\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b`, flags: "gi", desc: "Hostnames like example.co.uk.", sample: "Visit devykit.site or api.example.co.uk" },
  { name: "IPv4 address", group: "Network", pattern: String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b`, flags: "g", desc: "0.0.0.0 to 255.255.255.255.", sample: "Server 192.168.1.20, gateway 10.0.0.1, bad 300.1.1.1" },
  { name: "IPv6 address", group: "Network", pattern: String.raw`\b(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}\b|\b(?:[0-9a-f]{1,4}:){1,7}:|::(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4}`, flags: "gi", desc: "Full and compressed IPv6.", sample: "2001:0db8:85a3:0000:0000:8a2e:0370:7334 and ::1" },
  { name: "MAC address", group: "Network", pattern: String.raw`\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b`, flags: "gi", desc: "Colon or hyphen separated.", sample: "Device 00:1A:2B:3C:4D:5E" },
  { name: "ISO date (YYYY-MM-DD)", group: "Date and time", pattern: String.raw`\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b`, flags: "g", desc: "Validates month and day ranges.", sample: "Due 2026-03-14, not 2026-13-40" },
  { name: "Date (DD/MM/YYYY)", group: "Date and time", pattern: String.raw`\b(?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])\/\d{4}\b`, flags: "g", desc: "Day first, slashes.", sample: "Born 25/12/1999" },
  { name: "Time (24h)", group: "Date and time", pattern: String.raw`\b(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\b`, flags: "g", desc: "HH:MM or HH:MM:SS.", sample: "Meet at 09:30 or 23:59:59" },
  { name: "Phone (E.164)", group: "Contact", pattern: String.raw`\+[1-9]\d{6,14}\b`, flags: "g", desc: "International format, e.g. +14155552671.", sample: "Call +14155552671 or +919876543210" },
  { name: "US ZIP code", group: "Contact", pattern: String.raw`\b\d{5}(?:-\d{4})?\b`, flags: "g", desc: "12345 or 12345-6789.", sample: "Beverly Hills 90210-1234" },
  { name: "UK postcode", group: "Contact", pattern: String.raw`\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}\b`, flags: "gi", desc: "Most UK postcode formats.", sample: "London SW1A 1AA and M1 1AE" },
  { name: "UUID", group: "Identifiers", pattern: String.raw`\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b`, flags: "gi", desc: "Versions 1–8.", sample: "id 3f2b8c1e-4d5a-4b6c-9d7e-1f2a3b4c5d6e" },
  { name: "Semantic version", group: "Identifiers", pattern: String.raw`\bv?\d+\.\d+\.\d+(?:-[\w.]+)?(?:\+[\w.]+)?\b`, flags: "g", desc: "1.2.3, v2.0.0-beta.1.", sample: "Upgrade from 1.4.2 to v2.0.0-rc.1" },
  { name: "Slug", group: "Identifiers", pattern: String.raw`^[a-z0-9]+(?:-[a-z0-9]+)*$`, flags: "gm", desc: "lowercase-words-with-hyphens, one per line.", sample: "my-first-post\nBad Slug\nanother-one" },
  { name: "Hex colour", group: "Design", pattern: String.raw`#(?:[0-9a-f]{3,4}){1,2}\b`, flags: "gi", desc: "#rgb, #rgba, #rrggbb, #rrggbbaa.", sample: "Brand #6d5efc, text #111, overlay #00000080" },
  { name: "RGB / RGBA colour", group: "Design", pattern: String.raw`rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)`, flags: "gi", desc: "CSS rgb() and rgba().", sample: "color: rgb(109, 94, 252); bg: rgba(0,0,0,.5)" },
  { name: "Credit card number", group: "Finance", pattern: String.raw`\b(?:\d[ -]?){13,19}\b`, flags: "g", desc: "13–19 digits with optional spaces (check with Luhn too).", sample: "Card 4111 1111 1111 1111" },
  { name: "Currency amount", group: "Finance", pattern: String.raw`[$€£₹]\s?\d{1,3}(?:[,.]\d{3})*(?:[.,]\d{2})?`, flags: "g", desc: "Symbol then amount.", sample: "Costs $1,299.99, €45 or ₹2,50,000" },
  { name: "Strong password", group: "Validation", pattern: String.raw`^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{12,}$`, flags: "gm", desc: "12+ chars with upper, lower, digit and symbol. One per line.", sample: "weakpass\nStrong#Passw0rd!" },
  { name: "Username", group: "Validation", pattern: String.raw`^[a-zA-Z][\w.]{2,19}$`, flags: "gm", desc: "3–20 chars, starts with a letter. One per line.", sample: "ada_l\n9lives\nok.user" },
  { name: "HTML tag", group: "Code", pattern: String.raw`<\/?([a-z][\w-]*)\b[^>]*>`, flags: "gi", desc: "Opening and closing tags.", sample: "<div class=\"x\"><b>hi</b></div>" },
  { name: "JWT", group: "Code", pattern: String.raw`\beyJ[\w-]+\.[\w-]+\.[\w-]*\b`, flags: "g", desc: "Three base64url parts.", sample: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123" },
  { name: "Markdown link", group: "Code", pattern: String.raw`\[([^\]]+)\]\(([^)\s]+)\)`, flags: "g", desc: "[text](url), with capture groups.", sample: "See [the docs](https://example.com) and [home](/)" },
  { name: "Duplicate words", group: "Text", pattern: String.raw`\b(\w+)\s+\1\b`, flags: "gi", desc: "Catches typos like “the the”.", sample: "This is the the best idea idea" },
  { name: "Trailing whitespace", group: "Text", pattern: String.raw`[ \t]+$`, flags: "gm", desc: "Spaces at the end of lines.", sample: "line one   \nline two\t\nclean" },
];

export default function RegexLibrary() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(PATTERNS[0].name);
  const p = PATTERNS.find((x) => x.name === active)!;
  const [text, setText] = useState(p.sample);
  const groups = [...new Set(PATTERNS.map((x) => x.group))];
  const list = PATTERNS.filter((x) => !q || `${x.name} ${x.group} ${x.desc}`.toLowerCase().includes(q.toLowerCase()));

  const matches = useMemo(() => {
    try {
      return [...text.matchAll(new RegExp(p.pattern, p.flags.includes("g") ? p.flags : p.flags + "g"))].map((m) => m[0]).filter(Boolean);
    } catch {
      return [];
    }
  }, [p, text]);

  const pick = (x: P) => { setActive(x.name); setText(x.sample); };

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <div className="card flex max-h-[40rem] flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="size-4 text-muted" />
          <input className="h-11 flex-1 bg-transparent text-sm outline-none" placeholder="Search patterns" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="overflow-y-auto p-2">
          {groups.map((g) => {
            const items = list.filter((x) => x.group === g);
            if (!items.length) return null;
            return (
              <div key={g} className="mb-2">
                <p className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-muted">{g}</p>
                {items.map((x) => (
                  <button key={x.name} onClick={() => pick(x)} className={cn("block w-full rounded-lg px-2 py-1.5 text-left text-sm", active === x.name ? "bg-accent-soft font-medium text-accent" : "hover:bg-surface-2")}>{x.name}</button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="space-y-4">
        <Panel title={p.name} actions={<CopyButton value={p.pattern} label="Copy pattern" />}>
          <p className="mb-3 text-sm text-muted">{p.desc}</p>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/50 px-3 py-2 font-mono text-sm">
            <span className="text-muted">/</span><code className="flex-1 break-all">{p.pattern}</code><span className="text-muted">/{p.flags}</span>
          </div>
          <div className="mt-2 flex gap-2">
            <CopyButton value={`/${p.pattern}/${p.flags}`} label="Copy as JS literal" />
            <CopyButton value={`new RegExp(${JSON.stringify(p.pattern)}, "${p.flags}")`} label="Copy as RegExp()" />
          </div>
        </Panel>
        <Panel title={`Try it · ${matches.length} match${matches.length === 1 ? "" : "es"}`}>
          <textarea className="textarea h-28 resize-y" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {matches.map((m, i) => <code key={i} className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-xs text-accent">{m}</code>)}
            {!matches.length && <p className="text-sm text-muted">No matches.</p>}
          </div>
        </Panel>
      </div>
    </div>
  );
}
