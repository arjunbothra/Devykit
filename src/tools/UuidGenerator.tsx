"use client";

import { useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { downloadBlob } from "@/lib/utils";
import { Panel, Segmented, Toggle } from "./shared";

function uuidv7() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const ts = Date.now();
  for (let i = 0; i < 6; i++) b[i] = Math.floor(ts / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export default function UuidGenerator() {
  const [version, setVersion] = useState<"v4" | "v7">("v4");
  const [count, setCount] = useState(10);
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [nonce, setNonce] = useState(0);

  // Regenerates whenever an option changes or the user asks for a fresh batch.
  const ids = useMemo(
    () =>
      Array.from({ length: count }, () => {
        let id = version === "v4" ? crypto.randomUUID() : uuidv7();
        if (!hyphens) id = id.replace(/-/g, "");
        return upper ? id.toUpperCase() : id;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, version, upper, hyphens, nonce],
  );
  const generate = () => setNonce((n) => n + 1);
  const all = ids.join("\n");

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <Panel title="Options">
        <div className="space-y-4">
          <div>
            <span className="label">Version</span>
            <Segmented value={version} onChange={setVersion} options={[{ value: "v4", label: "v4 · random" }, { value: "v7", label: "v7 · time-ordered" }]} />
          </div>
          <label className="block">
            <span className="label">How many (1–1000)</span>
            <input type="number" min={1} max={1000} className="input font-mono" value={count} onChange={(e) => setCount(Math.max(1, Math.min(1000, +e.target.value || 1)))} />
          </label>
          <div className="divide-y divide-border">
            <Toggle checked={upper} onChange={setUpper} label="Uppercase" />
            <Toggle checked={hyphens} onChange={setHyphens} label="Hyphens" />
          </div>
          <button className="btn-primary h-10 w-full" onClick={generate}><RefreshCw className="size-4" /> Regenerate</button>
        </div>
      </Panel>
      <Panel
        title={`${ids.length} UUID${ids.length === 1 ? "" : "s"}`}
        actions={
          <>
            <CopyButton value={all} label="Copy all" />
            <button className="btn-ghost size-9 px-0" aria-label="Download" onClick={() => downloadBlob(new Blob([all]), "uuids.txt")}><Download className="size-4" /></button>
          </>
        }
      >
        <ul className="max-h-[28rem] divide-y divide-border overflow-auto">
          {ids.map((id, i) => (
            <li key={i} className="group flex items-center gap-3 py-1.5">
              <span className="w-8 text-right font-mono text-xs text-muted">{i + 1}</span>
              <code className="flex-1 font-mono text-sm">{id}</code>
              <CopyButton value={id} iconOnly className="opacity-0 group-hover:opacity-100 focus:opacity-100" />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
