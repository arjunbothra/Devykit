"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { Panel, Segmented, Toggle } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

function bytesToB64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToBytes(b64: string) {
  let s = b64.replace(/^data:[^,]*,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const toUrlSafe = (s: string) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export default function Base64Tool() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("Hello, world! 👋");
  const [urlSafe, setUrlSafe] = useState(false);
  const [fileOut, setFileOut] = useState<{ name: string; size: number; dataUrl: string; file: File } | null>(null);

  const output = useMemo(() => {
    try {
      if (mode === "encode") {
        const b = bytesToB64(enc.encode(input));
        return { text: urlSafe ? toUrlSafe(b) : b };
      }
      const bytes = b64ToBytes(input);
      try {
        return { text: dec.decode(bytes) };
      } catch {
        return { text: "", binary: bytes };
      }
    } catch {
      return { text: "", error: "This isn’t valid Base64." };
    }
  }, [input, mode, urlSafe]);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const b = bytesToB64(new Uint8Array(await f.arrayBuffer()));
    setFileOut({ file: f, name: f.name, size: f.size, dataUrl: `data:${f.type || "application/octet-stream"};base64,${b}` });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }]} />
        <button className="btn-ghost" onClick={() => { if (!output.error && output.text) { setInput(output.text); setMode(mode === "encode" ? "decode" : "encode"); } }}>
          <ArrowDownUp className="size-4" /> Swap
        </button>
        {mode === "encode" && <div className="w-40"><Toggle checked={urlSafe} onChange={setUrlSafe} label="URL-safe" /></div>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={mode === "encode" ? "Text" : "Base64"}>
          <textarea className="textarea h-56 resize-none" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={mode === "encode" ? "Base64" : "Text"} actions={<CopyButton value={output.text} iconOnly />}>
          {output.error ? (
            <p className="h-56 text-sm text-danger">{output.error}</p>
          ) : output.binary ? (
            <div className="grid h-56 place-items-center rounded-xl border border-border text-center text-sm text-muted">
              <div>
                Decoded {formatBytes(output.binary.length)} of binary data.
                <button className="btn-secondary mx-auto mt-3" onClick={() => downloadBlob(new Blob([output.binary as BlobPart]), "decoded.bin")}>
                  <Download className="size-4" /> Download file
                </button>
              </div>
            </div>
          ) : (
            <textarea readOnly className="textarea h-56 resize-none bg-surface-2/50" value={output.text} />
          )}
        </Panel>
      </div>
      <Panel title="File → Base64 / data URL">
        {fileOut ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-3"><PreviewThumb file={fileOut.file} className="size-10" /><span className="truncate">{fileOut.name} · {formatBytes(fileOut.size)} → {formatBytes(fileOut.dataUrl.length)}</span></span>
              <div className="flex gap-2">
                <CopyButton value={fileOut.dataUrl.split(",")[1]} label="Copy Base64" />
                <CopyButton value={fileOut.dataUrl} label="Copy data URL" />
                <button className="btn-ghost" onClick={() => setFileOut(null)}>Clear</button>
              </div>
            </div>
            <textarea readOnly className="textarea h-28 resize-none bg-surface-2/50" value={fileOut.dataUrl.slice(0, 5000) + (fileOut.dataUrl.length > 5000 ? "…" : "")} />
          </div>
        ) : (
          <FileDrop compact onFiles={onFile} title="Drop any file to encode it" />
        )}
      </Panel>
    </div>
  );
}
