"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { formatBytes } from "@/lib/utils";
import { Panel, Segmented, Toggle } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
type Algo = (typeof ALGOS)[number];

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function digest(algo: Algo, data: BufferSource, hmacKey?: string) {
  if (hmacKey) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(hmacKey), { name: "HMAC", hash: algo }, false, ["sign"]);
    return hex(await crypto.subtle.sign("HMAC", key, data));
  }
  return hex(await crypto.subtle.digest(algo, data));
}

export default function HashGenerator() {
  const [source, setSource] = useState<"text" | "file">("text");
  const [text, setText] = useState("hello world");
  const [file, setFile] = useState<File | null>(null);
  const [useHmac, setUseHmac] = useState(false);
  const [secret, setSecret] = useState("");
  const [upper, setUpper] = useState(false);
  const [hashes, setHashes] = useState<Partial<Record<Algo, string>>>({});
  const [compare, setCompare] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = source === "text" ? new TextEncoder().encode(text) : file ? new Uint8Array(await file.arrayBuffer()) : null;
      if (!data) return setHashes({});
      const out: Partial<Record<Algo, string>> = {};
      for (const a of ALGOS) out[a] = await digest(a, data, useHmac ? secret : undefined);
      if (!cancelled) setHashes(out);
    })();
    return () => {
      cancelled = true;
    };
  }, [source, text, file, useHmac, secret]);

  const cmp = compare.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <Panel title="Input" actions={<Segmented value={source} onChange={setSource} options={[{ value: "text", label: "Text" }, { value: "file", label: "File" }]} />}>
        {source === "text" ? (
          <textarea className="textarea h-32 resize-y" value={text} onChange={(e) => setText(e.target.value)} />
        ) : file ? (
          <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
            <span className="flex min-w-0 items-center gap-3"><PreviewThumb file={file} className="size-10" /><span className="truncate">{file.name} · {formatBytes(file.size)}</span></span>
            <button className="btn-ghost h-8 text-xs" onClick={() => setFile(null)}>Change</button>
          </div>
        ) : (
          <FileDrop compact onFiles={(f) => setFile(f[0])} title="Drop a file to checksum it" />
        )}
        <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
          <Toggle checked={useHmac} onChange={setUseHmac} label="HMAC with secret key" />
          <Toggle checked={upper} onChange={setUpper} label="Uppercase output" />
        </div>
        {useHmac && <input className="input mt-2 font-mono" placeholder="Secret key" value={secret} onChange={(e) => setSecret(e.target.value)} />}
      </Panel>
      <Panel title="Hashes">
        <div className="space-y-3">
          {ALGOS.map((a) => {
            const h = hashes[a] ? (upper ? hashes[a]!.toUpperCase() : hashes[a]!) : "";
            const match = cmp && h.toLowerCase() === cmp;
            return (
              <div key={a}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-medium text-muted">{useHmac ? `HMAC-${a}` : a}</span>
                  {match && <span className="chip border-success/40 text-success">matches</span>}
                </div>
                <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${match ? "border-success/50 bg-success/5" : "border-border bg-surface-2/50"}`}>
                  <code className="flex-1 break-all font-mono text-[13px]">{h || "—"}</code>
                  <CopyButton value={h} iconOnly />
                </div>
              </div>
            );
          })}
          <label className="block pt-2">
            <span className="label">Compare with a known hash</span>
            <input className="input font-mono" placeholder="Paste a hash to verify" value={compare} onChange={(e) => setCompare(e.target.value)} />
          </label>
        </div>
      </Panel>
    </div>
  );
}
