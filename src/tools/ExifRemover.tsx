"use client";

import { useState } from "react";
import { Check, Download, MapPin, ShieldCheck, X } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, formatBytes, loadImage } from "@/lib/utils";
import { Panel, usePendingFile } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

type Found = { exif: boolean; gps: boolean; xmp: boolean; iptc: boolean; text: boolean };
type Result = { name: string; before: number; after: File; found: Found; method: "lossless" | "re-encoded" };

const ascii = (b: Uint8Array, s: number, n: number) => String.fromCharCode(...b.subarray(s, s + n));

/** Does a TIFF/EXIF block's first IFD hold a GPS pointer (tag 0x8825)? */
function hasGps(tiff: Uint8Array) {
  if (tiff.length < 8) return false;
  const le = tiff[0] === 0x49; // "II" = little-endian, "MM" = big-endian
  const u16 = (o: number) => (le ? tiff[o] | (tiff[o + 1] << 8) : (tiff[o] << 8) | tiff[o + 1]);
  const u32 = (o: number) => (le ? (tiff[o] | (tiff[o + 1] << 8) | (tiff[o + 2] << 16) | (tiff[o + 3] << 24)) >>> 0 : ((tiff[o] << 24) | (tiff[o + 1] << 16) | (tiff[o + 2] << 8) | tiff[o + 3]) >>> 0);
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return false;
  const n = u16(ifd);
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12;
    if (e + 2 > tiff.length) break;
    if (u16(e) === 0x8825) return true;
  }
  return false;
}

/** Drop APP1 (EXIF/XMP), APP13 (IPTC) and comment segments; image data is copied byte for byte. */
function stripJpeg(b: Uint8Array) {
  const found: Found = { exif: false, gps: false, xmp: false, iptc: false, text: false };
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new Error("Unexpected JPEG structure.");
    const marker = b[i + 1];
    if (marker === 0xda) { parts.push(b.subarray(i)); break; } // start of scan: rest is image data
    const len = (b[i + 2] << 8) | b[i + 3];
    const seg = b.subarray(i, i + 2 + len);
    const id = ascii(b, i + 4, 4);
    if (marker === 0xe1) {
      if (id === "Exif") { found.exif = true; found.gps ||= hasGps(seg.subarray(10)); } else found.xmp = true;
    } else if (marker === 0xed) found.iptc = true;
    else if (marker === 0xfe) found.text = true;
    else parts.push(seg);
    i += 2 + len;
  }
  return { blob: new Blob(parts as BlobPart[], { type: "image/jpeg" }), found };
}

/** Drop tEXt/iTXt/zTXt/eXIf/tIME chunks from a PNG. */
function stripPng(b: Uint8Array) {
  const found: Found = { exif: false, gps: false, xmp: false, iptc: false, text: false };
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i < b.length) {
    const len = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    const type = ascii(b, i + 4, 4);
    const chunk = b.subarray(i, i + 12 + len);
    if (type === "eXIf") { found.exif = true; found.gps ||= hasGps(chunk.subarray(8, 8 + len)); }
    else if (type === "iTXt" && ascii(b, i + 8, 17).startsWith("XML:com.adobe.xmp")) found.xmp = true;
    else if (["tEXt", "iTXt", "zTXt", "tIME"].includes(type)) found.text = true;
    else parts.push(chunk);
    i += 12 + len;
    if (type === "IEND") break;
  }
  return { blob: new Blob(parts as BlobPart[], { type: "image/png" }), found };
}

export default function ExifRemover() {
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");

  const process = async (files: File[]) => {
    setError("");
    const out: (Omit<Result, "after"> & { after: Blob })[] = [];
    for (const f of files.filter((x) => x.type.startsWith("image/"))) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (bytes[0] === 0xff && bytes[1] === 0xd8) out.push({ name: f.name, before: f.size, ...(({ blob, found }) => ({ after: blob, found }))(stripJpeg(bytes)), method: "lossless" });
        else if (ascii(bytes, 1, 3) === "PNG") out.push({ name: f.name, before: f.size, ...(({ blob, found }) => ({ after: blob, found }))(stripPng(bytes)), method: "lossless" });
        else {
          // Other formats: redraw pixels only, which leaves every metadata block behind.
          const img = await loadImage(f);
          const c = document.createElement("canvas");
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext("2d")!.drawImage(img, 0, 0);
          const type = f.type === "image/webp" ? "image/webp" : "image/png";
          out.push({ name: f.name, before: f.size, after: await canvasToBlob(c, type, 0.95), found: { exif: true, gps: false, xmp: false, iptc: false, text: false }, method: "re-encoded" });
        }
      } catch (e) {
        setError(`${f.name}: ${(e as Error).message}`);
      }
    }
    // Wrap outputs as Files so the preview can show their names.
    const named = out.map((r) => ({ ...r, after: new File([r.after], `${baseName(r.name)}-clean.${r.after.type === "image/jpeg" ? "jpg" : r.after.type.split("/")[1]}`, { type: r.after.type }) }));
    setResults((r) => [...named, ...r]);
  };
  usePendingFile((f) => process([f]));

  const ext = (r: Result) => (r.after.type === "image/jpeg" ? "jpg" : r.after.type.split("/")[1]);
  const Tag = ({ on, label }: { on: boolean; label: string }) => (
    <span className={`chip ${on ? "border-amber-500/40 text-amber-600 dark:text-amber-400" : "opacity-50"}`}>{on ? <Check className="size-3" /> : <X className="size-3" />}{label}</span>
  );

  return (
    <div className="space-y-4">
      <FileDrop accept="image/*" multiple onFiles={process} compact={results.length > 0} title="Drop photos to remove their metadata" hint="JPEG and PNG are cleaned losslessly · nothing is uploaded" />
      {error && <p className="text-sm text-danger">{error}</p>}
      {results.length > 0 && (
        <Panel title="Cleaned" actions={<button className="btn-secondary h-8 text-xs" onClick={() => results.forEach((r) => downloadBlob(r.after, `${baseName(r.name)}-clean.${ext(r)}`))}><Download className="size-3.5" /> Download all</button>}>
          <ul className="divide-y divide-border">
            {results.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3 py-3">
                <span className="relative">
                  <PreviewThumb file={r.after} className="size-12" />
                  <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-success text-white ring-2 ring-surface"><ShieldCheck className="size-3" /></span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-muted">{formatBytes(r.before)} → {formatBytes(r.after.size)} · {r.method === "lossless" ? "pixels untouched" : "re-encoded"}</p>
                </div>
                {r.method === "lossless" && (
                  <div className="flex flex-wrap gap-1">
                    {r.found.gps && <span className="chip border-danger/40 text-danger"><MapPin className="size-3" />GPS removed</span>}
                    <Tag on={r.found.exif} label="EXIF" />
                    <Tag on={r.found.xmp} label="XMP" />
                    <Tag on={r.found.iptc} label="IPTC" />
                    <Tag on={r.found.text} label="Comments" />
                  </div>
                )}
                <button className="btn-ghost size-8 px-0" aria-label="Download" onClick={() => downloadBlob(r.after, `${baseName(r.name)}-clean.${ext(r)}`)}><Download className="size-4" /></button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
