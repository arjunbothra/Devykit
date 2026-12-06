"use client";

import { useMemo, useState } from "react";
import { Download, FolderPlus, X } from "lucide-react";
import { unzipSync, zipSync, type Zippable } from "fflate";
import { FileDrop } from "@/components/FileDrop";
import { PreviewThumb } from "@/components/preview/FilePreview";
import { downloadBlob, formatBytes, baseName } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", pdf: "application/pdf", txt: "text/plain", md: "text/markdown", json: "application/json", csv: "text/csv", html: "text/html", css: "text/css", js: "text/javascript", xml: "application/xml" };
const mimeOf = (name: string) => MIME[name.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

type Entry = { path: string; file: File };

export function ZipExtractor() {
  const [zipName, setZipName] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");

  const open = async (f: File) => {
    setError("");
    try {
      const data = unzipSync(new Uint8Array(await f.arrayBuffer()));
      const list = Object.entries(data)
        .filter(([path]) => !path.endsWith("/") && !path.startsWith("__MACOSX/") && !path.endsWith(".DS_Store"))
        .map(([path, bytes]) => ({ path, file: new File([bytes as BlobPart], path.split("/").pop() || path, { type: mimeOf(path) }) }))
        .sort((a, b) => a.path.localeCompare(b.path));
      setEntries(list);
      setSelected(new Set(list.map((e) => e.path)));
      setZipName(f.name);
    } catch {
      setError("Couldn’t open this ZIP. It may be encrypted, damaged, or not a ZIP file.");
    }
  };
  usePendingFile(open);

  const shown = useMemo(() => entries.filter((e) => e.path.toLowerCase().includes(filter.toLowerCase())), [entries, filter]);
  const total = entries.reduce((s, e) => s + e.file.size, 0);

  if (!entries.length) {
    return (
      <div className="space-y-3">
        <FileDrop accept=".zip,application/zip" onFiles={(f) => open(f[0])} title="Drop a ZIP file to open it" hint="Encrypted ZIPs aren’t supported" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const toggle = (p: string) => setSelected((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const downloadSelected = () => {
    const pick = entries.filter((e) => selected.has(e.path));
    if (pick.length === 1) return downloadBlob(pick[0].file, pick[0].file.name);
    Promise.all(pick.map(async (e) => [e.path, new Uint8Array(await e.file.arrayBuffer())] as const)).then((pairs) => {
      downloadBlob(new Blob([zipSync(Object.fromEntries(pairs)) as BlobPart], { type: "application/zip" }), `${baseName(zipName)}-selected.zip`);
    });
  };

  return (
    <Panel
      title={<span className="truncate">{zipName} · {entries.length} files · {formatBytes(total)} unpacked</span>}
      actions={<button className="btn-ghost h-8 text-xs" onClick={() => setEntries([])}>Another ZIP</button>}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="input h-9 max-w-xs" placeholder="Filter files" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button className="btn-ghost h-9 text-xs" onClick={() => setSelected(selected.size === entries.length ? new Set() : new Set(entries.map((e) => e.path)))}>{selected.size === entries.length ? "Select none" : "Select all"}</button>
        <button className="btn-primary ml-auto h-9" disabled={!selected.size} onClick={downloadSelected}><Download className="size-4" /> Download {selected.size === 1 ? "file" : `${selected.size} files`}</button>
      </div>
      <ul className="max-h-[32rem] divide-y divide-border overflow-auto">
        {shown.map((e) => (
          <li key={e.path} className="flex items-center gap-3 py-2 text-sm">
            <input type="checkbox" checked={selected.has(e.path)} onChange={() => toggle(e.path)} className="size-4 accent-[var(--accent)]" aria-label={`Select ${e.path}`} />
            <PreviewThumb file={e.file} className="size-9" />
            <span className="min-w-0 flex-1 truncate font-mono text-[13px]" title={e.path}>{e.path}</span>
            <span className="font-mono text-xs text-muted">{formatBytes(e.file.size)}</span>
            <button className="btn-ghost size-8 px-0" onClick={() => downloadBlob(e.file, e.file.name)} aria-label={`Download ${e.path}`}><Download className="size-4" /></button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ZipCreator() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [name, setName] = useState("archive");
  const [level, setLevel] = useState<"0" | "6" | "9">("6");
  const [busy, setBusy] = useState(false);

  const add = (files: File[]) =>
    setEntries((cur) => {
      const map = new Map(cur.map((e) => [e.path, e]));
      files.forEach((f) => map.set((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name, { path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name, file: f }));
      return [...map.values()];
    });
  usePendingFile((f) => add([f]));

  const total = entries.reduce((s, e) => s + e.file.size, 0);

  const build = async () => {
    setBusy(true);
    const tree: Zippable = {};
    for (const e of entries) tree[e.path] = [new Uint8Array(await e.file.arrayBuffer()), { level: +level as 0 | 6 | 9 }];
    const zipped = zipSync(tree);
    downloadBlob(new Blob([zipped as BlobPart], { type: "application/zip" }), `${name || "archive"}.zip`);
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <FileDrop multiple onFiles={add} compact={entries.length > 0} title={entries.length ? "Add more files" : "Drop files to put in a ZIP"} />
        <label className="btn-secondary inline-flex cursor-pointer">
          <FolderPlus className="size-4" /> Add a folder
          <input type="file" hidden multiple {...{ webkitdirectory: "", directory: "" }} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
        {entries.length > 0 && (
          <Panel title={`${entries.length} file${entries.length === 1 ? "" : "s"} · ${formatBytes(total)}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setEntries([])}>Clear</button>}>
            <ul className="max-h-96 divide-y divide-border overflow-auto">
              {entries.map((e) => (
                <li key={e.path} className="flex items-center gap-3 py-1.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{e.path}</span>
                  <span className="font-mono text-xs text-muted">{formatBytes(e.file.size)}</span>
                  <button className="btn-ghost size-7 px-0" onClick={() => setEntries((c) => c.filter((x) => x.path !== e.path))} aria-label={`Remove ${e.path}`}><X className="size-3.5" /></button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      <div className="space-y-4">
        <Panel title="Archive">
          <div className="space-y-4">
            <label className="block"><span className="label">File name</span><div className="flex items-center gap-1"><input className="input font-mono" value={name} onChange={(e) => setName(e.target.value)} /><span className="text-sm text-muted">.zip</span></div></label>
            <div><span className="label">Compression</span><Segmented value={level} onChange={setLevel} options={[{ value: "0", label: "None" }, { value: "6", label: "Normal" }, { value: "9", label: "Max" }]} /></div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!entries.length || busy} onClick={build}><Download className="size-4" /> {busy ? "Zipping…" : "Create ZIP"}</button>
        <p className="text-xs text-muted">Images, videos and PDFs are already compressed, so they won’t shrink much.</p>
      </div>
    </div>
  );
}
