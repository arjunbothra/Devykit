"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";
import { Panel, Toggle } from "./shared";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// ---------------- Meta tags ----------------
export function MetaTagGenerator() {
  const [m, setM] = useState({ title: "DevyKit · Free private browser tools", desc: "Compress images, merge PDFs, format JSON and 190+ more tools. Everything runs in your browser.", url: "https://devykit.site", image: "https://devykit.site/og.png", site: "DevyKit", twitter: "@arjunnnnn_b", theme: "#6d5efc", robots: true });
  const set = <K extends keyof typeof m>(k: K, v: (typeof m)[K]) => setM({ ...m, [k]: v });
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.desc)}" />`,
    `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
    m.url && `<link rel="canonical" href="${esc(m.url)}" />`,
    !m.robots && `<meta name="robots" content="noindex, nofollow" />`,
    m.theme && `<meta name="theme-color" content="${esc(m.theme)}" />`,
    "",
    "<!-- Open Graph -->",
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.desc)}" />`,
    m.url && `<meta property="og:url" content="${esc(m.url)}" />`,
    m.image && `<meta property="og:image" content="${esc(m.image)}" />`,
    m.site && `<meta property="og:site_name" content="${esc(m.site)}" />`,
    "",
    "<!-- Twitter / X -->",
    `<meta name="twitter:card" content="${m.image ? "summary_large_image" : "summary"}" />`,
    m.twitter && `<meta name="twitter:site" content="${esc(m.twitter)}" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.desc)}" />`,
    m.image && `<meta name="twitter:image" content="${esc(m.image)}" />`,
  ].filter((x) => x !== false && x !== null && x !== undefined).join("\n");
  const host = (() => { try { return new URL(m.url).hostname; } catch { return m.url; } })();
  const len = (s: string, lo: number, hi: number) => <span className={cn("font-mono text-[11px]", s.length > hi ? "text-danger" : s.length < lo ? "text-amber-500" : "text-success")}>{s.length}/{hi}</span>;

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Page">
        <div className="space-y-3">
          <label className="block"><span className="label flex justify-between">Title {len(m.title, 30, 60)}</span><input className="input" value={m.title} onChange={(e) => set("title", e.target.value)} /></label>
          <label className="block"><span className="label flex justify-between">Description {len(m.desc, 70, 160)}</span><textarea className="textarea h-20" value={m.desc} onChange={(e) => set("desc", e.target.value)} /></label>
          <label className="block"><span className="label">Page URL</span><input className="input" value={m.url} onChange={(e) => set("url", e.target.value)} /></label>
          <label className="block"><span className="label">Share image URL (1200×630)</span><input className="input" value={m.image} onChange={(e) => set("image", e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label><span className="label">Site name</span><input className="input" value={m.site} onChange={(e) => set("site", e.target.value)} /></label>
            <label><span className="label">X handle</span><input className="input" value={m.twitter} onChange={(e) => set("twitter", e.target.value)} /></label>
          </div>
          <div className="flex items-center gap-2"><input type="color" value={m.theme} onChange={(e) => set("theme", e.target.value)} className="size-9 rounded-md" aria-label="Theme colour" /><span className="text-sm">Theme colour</span></div>
          <Toggle checked={m.robots} onChange={(v) => set("robots", v)} label="Allow search engines" />
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Google preview">
          <div className="rounded-lg bg-white p-4 font-[arial,sans-serif]">
            <p className="text-xs text-zinc-600">{host}</p>
            <p className="truncate text-xl text-[#1a0dab]">{m.title}</p>
            <p className="line-clamp-2 text-sm text-zinc-600">{m.desc}</p>
          </div>
        </Panel>
        <Panel title="Social card preview">
          <div className="mx-auto max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900">
            <div className="grid aspect-[1.91] place-items-center bg-zinc-100 bg-cover bg-center text-xs text-zinc-400" style={m.image ? { backgroundImage: `url("${m.image.replace(/"/g, "")}")` } : undefined}>{!m.image && "No image"}</div>
            <div className="p-3"><p className="text-xs uppercase text-zinc-500">{host}</p><p className="truncate font-semibold">{m.title}</p><p className="line-clamp-1 text-sm text-zinc-500">{m.desc}</p></div>
          </div>
        </Panel>
        <Panel title="HTML" actions={<CopyButton value={tags} iconOnly />}><pre className="max-h-80 overflow-auto font-mono text-[12px]">{tags}</pre></Panel>
      </div>
    </div>
  );
}

// ---------------- UTM builder ----------------
const SOURCES = ["google", "newsletter", "instagram", "x", "linkedin", "facebook", "youtube", "tiktok", "reddit"];
const MEDIUMS = ["cpc", "email", "social", "organic", "referral", "display", "affiliate", "qr"];

export function UtmBuilder() {
  const [u, setU] = useState({ url: "https://devykit.site/study", source: "newsletter", medium: "email", campaign: "december_launch", term: "", content: "", lower: true });
  const set = <K extends keyof typeof u>(k: K, v: (typeof u)[K]) => setU({ ...u, [k]: v });
  let out = "", err = "";
  try {
    const url = new URL(u.url.trim());
    const norm = (s: string) => (u.lower ? s.trim().toLowerCase().replace(/\s+/g, "_") : s.trim());
    (["source", "medium", "campaign", "term", "content"] as const).forEach((k) => { if (u[k].trim()) url.searchParams.set(`utm_${k}`, norm(u[k])); else url.searchParams.delete(`utm_${k}`); });
    out = url.toString();
  } catch { err = "Enter a full URL, including https://"; }

  const field = (k: "source" | "medium" | "campaign" | "term" | "content", label: string, hint: string, opts?: string[]) => (
    <label className="block">
      <span className="label">{label} <span className="font-normal text-muted">· {hint}</span></span>
      <input className="input" list={opts ? `utm-${k}` : undefined} value={u[k]} onChange={(e) => set(k, e.target.value)} />
      {opts && <datalist id={`utm-${k}`}>{opts.map((o) => <option key={o} value={o} />)}</datalist>}
    </label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <Panel title="Campaign">
        <div className="space-y-3">
          <label className="block"><span className="label">Website URL</span><input className="input" value={u.url} onChange={(e) => set("url", e.target.value)} /></label>
          {field("source", "Source", "where the traffic comes from", SOURCES)}
          {field("medium", "Medium", "the type of channel", MEDIUMS)}
          {field("campaign", "Campaign", "promo or launch name")}
          {field("term", "Term", "optional, paid keywords")}
          {field("content", "Content", "optional, which link or ad")}
          <Toggle checked={u.lower} onChange={(v) => set("lower", v)} label="Lowercase and replace spaces" />
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Tracking link" actions={out ? <><CopyButton value={out} iconOnly /><a className="btn-ghost size-8 px-0" href={out} target="_blank" rel="noreferrer" aria-label="Open link"><ExternalLink className="size-4" /></a></> : undefined}>
          {err ? <p className="text-sm text-danger">{err}</p> : <p className="break-all rounded-lg bg-surface-2/60 p-3 font-mono text-sm">{out}</p>}
        </Panel>
        <p className="text-xs text-muted">Analytics tools (Google Analytics, Plausible, Vercel and others) read these utm_ tags to show which campaigns bring visitors. Keep names consistent: “Email” and “email” count as different sources.</p>
      </div>
    </div>
  );
}

// ---------------- WhatsApp link ----------------
export function WhatsappLink() {
  const [cc, setCc] = useState("91");
  const [num, setNum] = useState("98765 43210");
  const [msg, setMsg] = useState("Hi! I found you on DevyKit 👋");
  const digits = (cc + num).replace(/\D/g, "");
  const link = `https://wa.me/${digits}${msg.trim() ? `?text=${encodeURIComponent(msg)}` : ""}`;
  const valid = digits.length >= 8 && digits.length <= 15;
  const html = `<a href="${link}" target="_blank" rel="noopener">Chat on WhatsApp</a>`;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Details">
        <div className="space-y-3">
          <div className="grid grid-cols-[100px_1fr] gap-2">
            <label><span className="label">Country code</span><div className="flex items-center"><span className="pr-1 text-muted">+</span><input className="input font-mono" value={cc} onChange={(e) => setCc(e.target.value.replace(/\D/g, ""))} /></div></label>
            <label><span className="label">Phone number</span><input className="input font-mono" value={num} onChange={(e) => setNum(e.target.value)} placeholder="Without the leading 0" /></label>
          </div>
          <label className="block"><span className="label">Pre-filled message (optional)</span><textarea className="textarea h-28" value={msg} onChange={(e) => setMsg(e.target.value)} /></label>
          {!valid && <p className="text-xs text-danger">Phone numbers are 8–15 digits including the country code.</p>}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Link" actions={valid ? <><CopyButton value={link} iconOnly /><a className="btn-ghost size-8 px-0" href={link} target="_blank" rel="noreferrer" aria-label="Test link"><ExternalLink className="size-4" /></a></> : undefined}>
          <p className="break-all rounded-lg bg-surface-2/60 p-3 font-mono text-sm">{link}</p>
        </Panel>
        <Panel title="Button HTML" actions={<CopyButton value={html} iconOnly />}><pre className="overflow-auto font-mono text-[12px]">{html}</pre></Panel>
        <Panel title="Preview">
          <div className="max-w-xs rounded-2xl rounded-br-sm bg-[#d9fdd3] px-3 py-2 text-sm text-zinc-900 shadow-sm dark:bg-[#005c4b] dark:text-white">{msg || <span className="opacity-50">No message</span>}</div>
        </Panel>
      </div>
    </div>
  );
}
