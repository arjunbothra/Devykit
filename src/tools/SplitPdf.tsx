"use client";

import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob, formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";
import { PageTile } from "@/components/preview/PageTile";

type Mode = "ranges" | "every";

/** Parse "1-3, 5, 8-" into groups of zero-based page indices. */
export function parseRanges(input: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  for (const part of input.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    let a: number, b: number;
    if (m) {
      a = m[1] ? +m[1] : 1;
      b = m[2] ? +m[2] : pageCount;
    } else if (/^\d+$/.test(part)) {
      a = b = +part;
    } else throw new Error(`“${part}” isn’t a valid range`);
    if (a < 1 || b > pageCount || a > b) throw new Error(`“${part}” is outside 1–${pageCount}`);
    groups.push(Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i));
  }
  return groups;
}

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PDFDocument | null>(null);
  const [mode, setMode] = useState<Mode>("ranges");
  const [ranges, setRanges] = useState("1-2");
  const [every, setEvery] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      const d = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setDoc(d);
      setFile(f);
      setRanges(`1-${Math.min(2, d.getPageCount())}`);
    } catch {
      setError("That file couldn’t be read as a PDF.");
    }
  };
  usePendingFile(pick);

  if (!file || !doc) {
    return (
      <div className="space-y-3">
        <FileDrop accept="application/pdf,.pdf" onFiles={(f) => pick(f[0])} title="Drop a PDF to split" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const count = doc.getPageCount();
  let groups: number[][] = [];
  let parseError = "";
  try {
    groups =
      mode === "ranges"
        ? parseRanges(ranges, count)
        : Array.from({ length: Math.ceil(count / every) }, (_, g) => Array.from({ length: Math.min(every, count - g * every) }, (_, i) => g * every + i));
  } catch (e) {
    parseError = (e as Error).message;
  }

  const split = async () => {
    setBusy(true);
    for (const [gi, idx] of groups.entries()) {
      const out = await PDFDocument.create();
      (await out.copyPages(doc, idx)).forEach((p) => out.addPage(p));
      const bytes = await out.save();
      const label = idx.length === 1 ? `p${idx[0] + 1}` : `p${idx[0] + 1}-${idx[idx.length - 1] + 1}`;
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(file.name)}-${groups.length > 1 ? `${gi + 1}-` : ""}${label}.pdf`);
      await new Promise((r) => setTimeout(r, 150));
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setDoc(null); }}><RotateCcw className="size-3.5" /> New PDF</button>}>
        <p className="mb-4 text-sm text-muted">{count} pages · {formatBytes(file.size)}</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {Array.from({ length: count }, (_, i) => {
            const g = groups.findIndex((grp) => grp.includes(i));
            return <PageTile key={i} file={file} page={i + 1} tone={g >= 0 ? "accent" : "none"} caption={g >= 0 && groups.length > 1 ? `file ${g + 1}` : g >= 0 ? "included" : ""} />;
          })}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Split by">
          <div className="space-y-4">
            <Segmented value={mode} onChange={setMode} options={[{ value: "ranges", label: "Custom ranges" }, { value: "every", label: "Every N pages" }]} />
            {mode === "ranges" ? (
              <label className="block">
                <span className="label">Ranges — each becomes its own PDF</span>
                <input className="input font-mono" value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="1-3, 5, 8-" />
              </label>
            ) : (
              <label className="block">
                <span className="label">Pages per file</span>
                <input type="number" min={1} max={count} className="input font-mono" value={every} onChange={(e) => setEvery(Math.max(1, Math.min(count, +e.target.value || 1)))} />
              </label>
            )}
            {parseError && <p className="text-xs text-danger">{parseError}</p>}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!!parseError || !groups.length || busy} onClick={split}>
          <Download className="size-4" /> {busy ? "Splitting…" : `Download ${groups.length} PDF${groups.length === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}
