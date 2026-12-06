"use client";

import { useMemo, useState } from "react";
import { Bot, Cpu, Globe, Monitor, Smartphone } from "lucide-react";
import { Panel } from "./shared";

type Parsed = { browser: string; version: string; engine: string; os: string; osVersion: string; device: string; bot: boolean };

/** A compact, regex-based UA parser covering the browsers and OSes people actually use. */
export function parseUA(ua: string): Parsed {
  const pick = (re: RegExp) => ua.match(re)?.[1] ?? "";
  const bot = /bot|crawl|spider|slurp|facebookexternalhit|embedly|headless|lighthouse|preview/i.test(ua);

  const browsers: [string, RegExp][] = [
    ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ["Opera", /(?:OPR|Opera)\/([\d.]+)/],
    ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["Vivaldi", /Vivaldi\/([\d.]+)/],
    ["Brave", /Brave\/([\d.]+)/],
    ["Yandex", /YaBrowser\/([\d.]+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
    ["Internet Explorer", /(?:MSIE |rv:)([\d.]+)\) like Gecko|MSIE ([\d.]+)/],
  ];
  let browser = "Unknown", version = "";
  for (const [name, re] of browsers) {
    const m = ua.match(re);
    if (m) { browser = name; version = m[1] ?? m[2] ?? ""; break; }
  }

  const engine = /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? "Gecko" : /AppleWebKit/.test(ua) ? (/Chrome|CriOS|Edg|OPR/.test(ua) && !/iPhone|iPad/.test(ua) ? "Blink" : "WebKit") : /Trident/.test(ua) ? "Trident" : "Unknown";

  let os = "Unknown", osVersion = "";
  if (/Windows NT/.test(ua)) {
    os = "Windows";
    const v = pick(/Windows NT ([\d.]+)/);
    osVersion = ({ "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" } as Record<string, string>)[v] ?? v;
  } else if (/iPhone|iPad|iPod/.test(ua)) { os = /iPad/.test(ua) ? "iPadOS" : "iOS"; osVersion = pick(/OS ([\d_]+)/).replace(/_/g, "."); }
  else if (/Mac OS X/.test(ua)) { os = "macOS"; osVersion = pick(/Mac OS X ([\d_.]+)/).replace(/_/g, "."); }
  else if (/Android/.test(ua)) { os = "Android"; osVersion = pick(/Android ([\d.]+)/); }
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Linux/.test(ua)) os = "Linux";

  const device = bot ? "Bot" : /iPad|Tablet|Android(?!.*Mobile)/.test(ua) ? "Tablet" : /Mobi|iPhone|iPod|Android/.test(ua) ? "Mobile" : /SmartTV|TV;|AppleTV/.test(ua) ? "TV" : "Desktop";
  return { browser, version, engine, os, osVersion, device, bot };
}

const EXAMPLES = [
  ["Chrome · Mac", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"],
  ["Safari · iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"],
  ["Firefox · Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"],
  ["Samsung · Android", "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36"],
  ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
];

export default function UserAgent() {
  const [ua, setUa] = useState(() => (typeof navigator !== "undefined" ? navigator.userAgent : EXAMPLES[0][1]));
  const p = useMemo(() => parseUA(ua), [ua]);

  const cards = [
    { icon: Globe, label: "Browser", value: p.browser, sub: p.version && `Version ${p.version}` },
    { icon: Monitor, label: "Operating system", value: p.os, sub: p.osVersion && `Version ${p.osVersion}` },
    { icon: p.device === "Mobile" ? Smartphone : p.bot ? Bot : Monitor, label: "Device type", value: p.device },
    { icon: Cpu, label: "Rendering engine", value: p.engine },
  ];

  return (
    <div className="space-y-4">
      <Panel title="User agent string" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setUa(navigator.userAgent)}>Use mine</button>}>
        <textarea className="textarea h-24 resize-none" value={ua} onChange={(e) => setUa(e.target.value)} spellCheck={false} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLES.map(([n, s]) => <button key={n} onClick={() => setUa(s)} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted hover:text-fg">{n}</button>)}
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <c.icon className="size-5 text-accent" />
            <p className="mt-3 text-xs text-muted">{c.label}</p>
            <p className="text-lg font-semibold">{c.value}</p>
            {c.sub && <p className="font-mono text-xs text-muted">{c.sub}</p>}
          </div>
        ))}
      </div>
      {p.bot && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">This looks like a bot or crawler.</p>}
      <p className="text-xs text-muted">User agents can be faked and browsers increasingly reduce the detail they share, so treat the result as a best guess.</p>
    </div>
  );
}
