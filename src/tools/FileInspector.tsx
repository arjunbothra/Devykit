"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { formatBytes } from "@/lib/utils";
import { Panel, usePendingFile } from "./shared";

/** Magic-byte signatures for common formats. `at` is the byte offset of the signature. */
const SIGS: { name: string; mime: string; ext: string; bytes: (number | null)[]; at?: number }[] = [
  { name: "PNG image", mime: "image/png", ext: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { name: "JPEG image", mime: "image/jpeg", ext: "jpg", bytes: [0xff, 0xd8, 0xff] },
  { name: "GIF image", mime: "image/gif", ext: "gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { name: "WebP image", mime: "image/webp", ext: "webp", bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50] },
  { name: "AVIF image", mime: "image/avif", ext: "avif", bytes: [0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66], at: 4 },
  { name: "HEIC image", mime: "image/heic", ext: "heic", bytes: [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], at: 4 },
  { name: "BMP image", mime: "image/bmp", ext: "bmp", bytes: [0x42, 0x4d] },
  { name: "ICO icon", mime: "image/x-icon", ext: "ico", bytes: [0x00, 0x00, 0x01, 0x00] },
  { name: "TIFF image", mime: "image/tiff", ext: "tif", bytes: [0x49, 0x49, 0x2a, 0x00] },
  { name: "PDF document", mime: "application/pdf", ext: "pdf", bytes: [0x25, 0x50, 0x44, 0x46] },
  { name: "ZIP archive (also DOCX, XLSX, PPTX, EPUB, JAR)", mime: "application/zip", ext: "zip", bytes: [0x50, 0x4b, 0x03, 0x04] },
  { name: "GZIP archive", mime: "application/gzip", ext: "gz", bytes: [0x1f, 0x8b] },
  { name: "7-Zip archive", mime: "application/x-7z-compressed", ext: "7z", bytes: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c] },
  { name: "RAR archive", mime: "application/vnd.rar", ext: "rar", bytes: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07] },
  { name: "MP3 audio (ID3)", mime: "audio/mpeg", ext: "mp3", bytes: [0x49, 0x44, 0x33] },
  { name: "WAV audio", mime: "audio/wav", ext: "wav", bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x41, 0x56, 0x45] },
  { name: "FLAC audio", mime: "audio/flac", ext: "flac", bytes: [0x66, 0x4c, 0x61, 0x43] },
  { name: "OGG media", mime: "audio/ogg", ext: "ogg", bytes: [0x4f, 0x67, 0x67, 0x53] },
  { name: "MP4 / M4A / MOV media", mime: "video/mp4", ext: "mp4", bytes: [0x66, 0x74, 0x79, 0x70], at: 4 },
  { name: "WebM / MKV video", mime: "video/webm", ext: "webm", bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  { name: "Windows executable", mime: "application/x-msdownload", ext: "exe", bytes: [0x4d, 0x5a] },
  { name: "ELF executable", mime: "application/x-elf", ext: "elf", bytes: [0x7f, 0x45, 0x4c, 0x46] },
  { name: "SQLite database", mime: "application/vnd.sqlite3", ext: "sqlite", bytes: [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65] },
  { name: "WOFF2 font", mime: "font/woff2", ext: "woff2", bytes: [0x77, 0x4f, 0x46, 0x32] },
  { name: "WOFF font", mime: "font/woff", ext: "woff", bytes: [0x77, 0x4f, 0x46, 0x46] },
  { name: "Old Office document (DOC/XLS/PPT)", mime: "application/x-ole-storage", ext: "doc", bytes: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] },
];

function detect(head: Uint8Array) {
  const hit = SIGS.find((s) => s.bytes.every((b, i) => b === null || head[(s.at ?? 0) + i] === b));
  if (hit) return hit;
  // Looks like text if there are no control bytes other than tabs and newlines.
  const sample = head.subarray(0, 512);
  const texty = sample.length > 0 && sample.every((b) => b === 9 || b === 10 || b === 13 || b >= 32);
  if (texty) {
    const s = new TextDecoder().decode(sample).trimStart();
    if (s.startsWith("<svg") || (s.startsWith("<?xml") && s.includes("<svg"))) return { name: "SVG image", mime: "image/svg+xml", ext: "svg" };
    if (/^<!doctype html|^<html/i.test(s)) return { name: "HTML document", mime: "text/html", ext: "html" };
    if (s.startsWith("{") || s.startsWith("[")) return { name: "JSON (probably)", mime: "application/json", ext: "json" };
    return { name: "Plain text", mime: "text/plain", ext: "txt" };
  }
  return null;
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const printable = (b: number) => (b >= 32 && b < 127 ? String.fromCharCode(b) : "·");

function HexDump({ bytes, offset }: { bytes: Uint8Array; offset: number }) {
  const rows = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const row = bytes.subarray(i, i + 16);
    rows.push(
      <div key={i} className="flex gap-4 whitespace-pre">
        <span className="text-muted">{(offset + i).toString(16).padStart(8, "0")}</span>
        <span>{[...row].map((b, j) => b.toString(16).padStart(2, "0") + (j === 7 ? "  " : " ")).join("").padEnd(49)}</span>
        <span className="text-accent">{[...row].map(printable).join("")}</span>
      </div>,
    );
  }
  return <div className="overflow-x-auto rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[12px] leading-5">{rows}</div>;
}

function useFile() {
  const [file, setFile] = useState<File | null>(null);
  usePendingFile(setFile);
  return [file, setFile] as const;
}

export function FileInspector() {
  const [file, setFile] = useFile();
  const [info, setInfo] = useState<{ head: Uint8Array; sha256: string; sha1: string } | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
      // Hash the whole file only when it's a reasonable size for memory.
      const big = file.size > 512 * 1024 * 1024;
      const buf = big ? null : await file.arrayBuffer();
      const [sha256, sha1] = buf ? await Promise.all([crypto.subtle.digest("SHA-256", buf).then(hex), crypto.subtle.digest("SHA-1", buf).then(hex)]) : ["(file too large)", "(file too large)"];
      if (!cancelled) setInfo({ head, sha256, sha1 });
    })();
    return () => { cancelled = true; };
  }, [file]);

  if (!file) return <FileDrop onFiles={(f) => { setInfo(null); setFile(f[0]); }} title="Drop any file to inspect it" hint="We read its first bytes to find out what it really is" />;

  const det = info ? detect(info.head) : null;
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  const mismatch = det && ext && !(det.ext === ext || (det.ext === "jpg" && ext === "jpeg") || (det.ext === "mp4" && ["m4a", "mov", "m4v", "3gp"].includes(ext)) || (det.ext === "zip" && ["docx", "xlsx", "pptx", "epub", "jar", "apk", "odt"].includes(ext)) || (det.ext === "tif" && ext === "tiff") || (det.ext === "txt" && !["exe", "png", "jpg", "pdf", "zip"].includes(ext)) || (det.ext === "doc" && ["xls", "ppt", "msg"].includes(ext)));
  const rows: [string, string][] = [
    ["Name", file.name],
    ["Size", `${formatBytes(file.size)} (${file.size.toLocaleString()} bytes)`],
    ["Detected type", det ? det.name : info ? "Unknown binary" : "Checking…"],
    ["Detected MIME", det?.mime ?? "—"],
    ["MIME reported by browser", file.type || "(none)"],
    ["Last modified", new Date(file.lastModified).toLocaleString()],
    ["SHA-256", info?.sha256 ?? "…"],
    ["SHA-1", info?.sha1 ?? "…"],
  ];

  return (
    <div className="space-y-4">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setInfo(null); }}>Another file</button>}>
        {det && (
          <div className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${mismatch ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" : "border-success/40 bg-success/10 text-success"}`}>
            {mismatch ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
            {mismatch ? `The extension says .${ext}, but the contents look like ${det.name}. The file may be mislabelled, or disguised.` : "The file’s contents match its extension."}
          </div>
        )}
        <dl className="divide-y divide-border">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center gap-3 py-2 text-sm">
              <dt className="w-48 shrink-0 text-muted">{k}</dt>
              <dd className="min-w-0 flex-1 break-all font-mono text-[13px]">{v}</dd>
              {(k.startsWith("SHA") && info) && <CopyButton value={v} iconOnly />}
            </div>
          ))}
        </dl>
      </Panel>
      {info && <Panel title="First 256 bytes"><HexDump bytes={info.head.subarray(0, 256)} offset={0} /></Panel>}
    </div>
  );
}

const PAGE = 4096;

export function HexViewer() {
  const [file, setFile] = useFile();
  const [page, setPage] = useState(0);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [jump, setJump] = useState("");
  const pages = file ? Math.max(1, Math.ceil(file.size / PAGE)) : 1;

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    file.slice(page * PAGE, page * PAGE + PAGE).arrayBuffer().then((b) => !cancelled && setBytes(new Uint8Array(b)));
    return () => { cancelled = true; };
  }, [file, page]);

  const stats = useMemo(() => bytes && { zero: bytes.filter((b) => b === 0).length, ascii: bytes.filter((b) => b >= 32 && b < 127).length }, [bytes]);

  if (!file) return <FileDrop onFiles={(f) => { setPage(0); setFile(f[0]); }} title="Drop any file to view its bytes" />;

  const go = () => {
    const off = parseInt(jump.replace(/^0x/i, ""), jump.toLowerCase().startsWith("0x") ? 16 : 10);
    if (Number.isFinite(off) && off >= 0 && off < file.size) setPage(Math.floor(off / PAGE));
  };

  return (
    <Panel
      title={<span className="truncate">{file.name} · {formatBytes(file.size)}</span>}
      actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setBytes(null); }}>Another file</button>}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <button className="btn-secondary h-8 px-2" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
        <span className="font-mono text-xs">{(page * PAGE).toString(16).padStart(8, "0")} – {Math.min(file.size, (page + 1) * PAGE).toString(16).padStart(8, "0")} · page {page + 1} / {pages}</span>
        <button className="btn-secondary h-8 px-2" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="size-4" /></button>
        <input className="input ml-auto h-8 w-36 font-mono" placeholder="Offset (0x1F0)" value={jump} onChange={(e) => setJump(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} />
        <button className="btn-secondary h-8 text-xs" onClick={go}>Go</button>
      </div>
      {bytes ? <HexDump bytes={bytes} offset={page * PAGE} /> : <div className="h-64 animate-pulse rounded-xl bg-surface-2" />}
      {stats && <p className="mt-2 text-xs text-muted">This page: {stats.ascii} printable ASCII bytes, {stats.zero} zero bytes.</p>}
    </Panel>
  );
}
