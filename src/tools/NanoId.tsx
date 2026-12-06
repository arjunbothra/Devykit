"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const ALPHABETS = [
  { id: "url", label: "URL-safe", chars: "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict" },
  { id: "alnum", label: "Letters + digits", chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz" },
  { id: "lower", label: "Lowercase + digits", chars: "0123456789abcdefghijklmnopqrstuvwxyz" },
  { id: "hex", label: "Hex", chars: "0123456789abcdef" },
  { id: "digits", label: "Digits", chars: "0123456789" },
  { id: "nolook", label: "No look-alikes", chars: "346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz" },
];

/** Unbiased random string from an alphabet (rejection sampling via a bitmask). */
function nanoid(alphabet: string, size: number) {
  const mask = (2 << Math.log2(alphabet.length - 1)) - 1;
  const step = Math.ceil((1.6 * mask * size) / alphabet.length);
  let id = "";
  while (id.length < size) {
    const bytes = crypto.getRandomValues(new Uint8Array(step));
    for (let i = 0; i < step && id.length < size; i++) {
      const c = alphabet[bytes[i] & mask];
      if (c) id += c;
    }
  }
  return id;
}

export default function NanoId() {
  const [alpha, setAlpha] = useState("url");
  const [custom, setCustom] = useState("");
  const [size, setSize] = useState(21);
  const [count, setCount] = useState(8);
  const [prefix, setPrefix] = useState("");
  const [nonce, setNonce] = useState(0);

  const chars = alpha === "custom" ? [...new Set(custom)].join("") : ALPHABETS.find((a) => a.id === alpha)!.chars;
  const ids = useMemo(
    () => (chars.length >= 2 ? Array.from({ length: count }, () => prefix + nanoid(chars, size)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chars, size, count, prefix, nonce],
  );

  // IDs needed for a 1% chance of a collision (birthday bound).
  const bits = size * Math.log2(Math.max(2, chars.length));
  const safe = Math.sqrt(2 * 2 ** bits * 0.01);
  const human = safe > 1e15 ? "more than a quadrillion" : safe > 1e12 ? `${(safe / 1e12).toFixed(1)} trillion` : safe > 1e9 ? `${(safe / 1e9).toFixed(1)} billion` : safe > 1e6 ? `${(safe / 1e6).toFixed(1)} million` : Math.round(safe).toLocaleString();

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Panel title="Options">
        <div className="space-y-4">
          <div>
            <span className="label">Alphabet</span>
            <div className="flex flex-wrap gap-1.5">
              {[...ALPHABETS, { id: "custom", label: "Custom", chars: "" }].map((a) => (
                <button key={a.id} onClick={() => setAlpha(a.id)} className={cn("rounded-full border px-2.5 py-1 text-xs transition", alpha === a.id ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}>{a.label}</button>
              ))}
            </div>
            {alpha === "custom" && <input className="input mt-2 font-mono" placeholder="Characters to use" value={custom} onChange={(e) => setCustom(e.target.value)} />}
          </div>
          <div>
            <div className="flex justify-between"><span className="label">Length</span><span className="font-mono text-xs">{size}</span></div>
            <input type="range" min={4} max={64} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label><span className="label">How many</span><input type="number" min={1} max={500} className="input font-mono" value={count} onChange={(e) => setCount(Math.max(1, Math.min(500, +e.target.value || 1)))} /></label>
            <label><span className="label">Prefix</span><input className="input font-mono" placeholder="usr_" value={prefix} onChange={(e) => setPrefix(e.target.value)} /></label>
          </div>
          <button className="btn-primary h-10 w-full" onClick={() => setNonce((n) => n + 1)}><RefreshCw className="size-4" /> Regenerate</button>
          <p className="text-xs leading-relaxed text-muted">{Math.round(bits)} bits of randomness. You’d need about <span className="font-medium text-fg">{human}</span> IDs for a 1% chance of any two matching.</p>
        </div>
      </Panel>
      <Panel title={`${ids.length} IDs`} actions={<CopyButton value={ids.join("\n")} label="Copy all" />}>
        {chars.length < 2 ? <p className="text-sm text-danger">Use at least 2 different characters.</p> : (
          <ul className="max-h-[28rem] space-y-1 overflow-auto">
            {ids.map((id, i) => (
              <li key={i} className="group flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-surface-2">
                <code className="flex-1 break-all font-mono text-sm">{id}</code>
                <CopyButton value={id} iconOnly className="opacity-0 group-hover:opacity-100" />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
