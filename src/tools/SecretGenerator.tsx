"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

type Enc = "hex" | "base64" | "base64url" | "alnum";
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function encode(bytes: Uint8Array, enc: Enc) {
  if (enc === "hex") return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (enc === "alnum") return [...bytes].filter((b) => b < 248).map((b) => ALNUM[b % 62]).join("");
  const b64 = btoa(String.fromCharCode(...bytes));
  return enc === "base64" ? b64 : b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export default function SecretGenerator() {
  const [bits, setBits] = useState(256);
  const [enc, setEnc] = useState<Enc>("hex");
  const [prefix, setPrefix] = useState("");
  const [count, setCount] = useState(3);
  const [nonce, setNonce] = useState(0);

  const keys = useMemo(
    () =>
      Array.from({ length: count }, () => {
        // Over-draw for alnum so rejection sampling still leaves enough characters.
        const need = enc === "alnum" ? Math.ceil(bits / Math.log2(62)) : bits / 8;
        let out = "";
        while (out.length < (enc === "alnum" ? need : 1)) out += encode(crypto.getRandomValues(new Uint8Array(enc === "alnum" ? need + 8 : need)), enc);
        return prefix + (enc === "alnum" ? out.slice(0, need) : out);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bits, enc, prefix, count, nonce],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel title="Options">
        <div className="space-y-4">
          <div>
            <span className="label">Strength</span>
            <Segmented value={String(bits)} onChange={(v) => setBits(+v)} options={[{ value: "128", label: "128-bit" }, { value: "256", label: "256-bit" }, { value: "512", label: "512-bit" }]} />
          </div>
          <div>
            <span className="label">Encoding</span>
            <Segmented value={enc} onChange={setEnc} options={[{ value: "hex", label: "Hex" }, { value: "base64", label: "Base64" }, { value: "base64url", label: "URL-safe" }, { value: "alnum", label: "A–z 0–9" }]} />
          </div>
          <label className="block">
            <span className="label">Prefix (optional)</span>
            <input className="input font-mono" placeholder="sk_live_" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">How many</span>
            <input type="number" min={1} max={50} className="input font-mono" value={count} onChange={(e) => setCount(Math.min(50, Math.max(1, +e.target.value || 1)))} />
          </label>
          <button className="btn-primary h-10 w-full" onClick={() => setNonce((n) => n + 1)}><RefreshCw className="size-4" /> Regenerate</button>
        </div>
      </Panel>
      <Panel title="Keys" actions={<CopyButton value={keys.join("\n")} label="Copy all" />}>
        <ul className="space-y-2">
          {keys.map((k, i) => (
            <li key={i} className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/50 py-2 pl-3 pr-1.5">
              <code className="flex-1 break-all font-mono text-[13px]">{k}</code>
              <CopyButton value={k} iconOnly />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Generated with the Web Crypto API. Keys exist only in this tab until you copy them.</p>
      </Panel>
    </div>
  );
}
