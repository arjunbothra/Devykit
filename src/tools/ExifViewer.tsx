"use client";

import { useState } from "react";
import { MapPin, ShieldAlert } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { useObjectUrl } from "@/components/preview/FilePreview";
import { formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

/* eslint-disable @next/next/no-img-element -- local preview */

const TAGS: Record<number, string> = {
  0x010f: "Camera make", 0x0110: "Camera model", 0x0112: "Orientation", 0x011a: "X resolution", 0x011b: "Y resolution", 0x0131: "Software",
  0x0132: "Modified", 0x013b: "Artist", 0x8298: "Copyright", 0x829a: "Exposure time", 0x829d: "F-number", 0x8822: "Exposure program",
  0x8827: "ISO", 0x9003: "Taken", 0x9004: "Digitized", 0x9201: "Shutter speed (APEX)", 0x9202: "Aperture (APEX)", 0x9204: "Exposure bias",
  0x9207: "Metering mode", 0x9209: "Flash", 0x920a: "Focal length", 0xa002: "Width", 0xa003: "Height", 0xa405: "Focal length (35mm)",
  0xa406: "Scene type", 0xa430: "Owner", 0xa431: "Body serial number", 0xa433: "Lens make", 0xa434: "Lens model", 0x9010: "Time zone",
};
const GPS_TAGS: Record<number, string> = { 1: "LatRef", 2: "Lat", 3: "LonRef", 4: "Lon", 5: "AltRef", 6: "Alt", 29: "Date" };

type Val = string | number | number[];

/** Minimal TIFF/EXIF reader: IFD0, the Exif sub-IFD and the GPS sub-IFD. */
function parseTiff(v: DataView, start: number) {
  const le = v.getUint16(start) === 0x4949;
  const u16 = (o: number) => v.getUint16(start + o, le);
  const u32 = (o: number) => v.getUint32(start + o, le);
  const out: Record<string, Val> = {};
  const gps: Record<string, Val> = {};
  const SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

  const readValue = (entry: number): Val => {
    const type = u16(entry + 2), count = u32(entry + 4);
    const size = (SIZES[type] ?? 1) * count;
    const off = size > 4 ? u32(entry + 8) : entry + 8;
    if (off + size > v.byteLength - start) return "";
    if (type === 2) {
      let s = "";
      for (let i = 0; i < count - 1; i++) s += String.fromCharCode(v.getUint8(start + off + i));
      return s.trim();
    }
    const vals: number[] = [];
    for (let i = 0; i < Math.min(count, 16); i++) {
      const o = off + i * (SIZES[type] ?? 1);
      if (type === 3) vals.push(u16(o));
      else if (type === 4) vals.push(u32(o));
      else if (type === 9) vals.push(v.getInt32(start + o, le));
      else if (type === 5) vals.push(u32(o) / (u32(o + 4) || 1));
      else if (type === 10) vals.push(v.getInt32(start + o, le) / (v.getInt32(start + o + 4, le) || 1));
      else vals.push(v.getUint8(start + o));
    }
    return vals.length === 1 ? vals[0] : vals;
  };

  const walk = (ifd: number, into: Record<string, Val>, names: Record<number, string>, depth = 0) => {
    if (depth > 3 || ifd + 2 > v.byteLength - start) return;
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (e + 12 > v.byteLength - start) break;
      const tag = u16(e);
      if (tag === 0x8769) walk(u32(e + 8), into, names, depth + 1);
      else if (tag === 0x8825) walk(u32(e + 8), gps, GPS_TAGS, depth + 1);
      else if (names[tag]) into[names[tag]] = readValue(e);
    }
  };
  walk(u32(4), out, TAGS);
  return { tags: out, gps };
}

function findExif(buf: ArrayBuffer) {
  const v = new DataView(buf);
  if (v.getUint16(0) === 0xffd8) {
    let o = 2;
    while (o + 4 < v.byteLength) {
      const marker = v.getUint16(o), len = v.getUint16(o + 2);
      if (marker === 0xffe1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
      if (marker === 0xffda) break;
      o += 2 + len;
    }
  } else if (v.getUint32(0) === 0x89504e47) {
    let o = 8;
    while (o + 8 < v.byteLength) {
      const len = v.getUint32(o), type = v.getUint32(o + 4);
      if (type === 0x65584966) return parseTiff(v, o + 8); // "eXIf"
      o += 12 + len;
    }
  }
  return null;
}

const dms = (d: Val) => (Array.isArray(d) ? d[0] + (d[1] ?? 0) / 60 + (d[2] ?? 0) / 3600 : Number(d));
const pretty = (k: string, v: Val) => {
  if (k === "Exposure time" && typeof v === "number") return v < 1 ? `1/${Math.round(1 / v)} s` : `${v} s`;
  if (k === "F-number" && typeof v === "number") return `f/${v.toFixed(1)}`;
  if (k.startsWith("Focal length") && typeof v === "number") return `${Math.round(v * 10) / 10} mm`;
  if (k === "Flash" && typeof v === "number") return v & 1 ? "Fired" : "Did not fire";
  if (Array.isArray(v)) return v.map((x) => +x.toFixed?.(4) || x).join(", ");
  return typeof v === "number" ? String(+v.toFixed(4)) : v;
};

export default function ExifViewer() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<{ tags: Record<string, Val>; gps: Record<string, Val> } | null>(null);
  const [dims, setDims] = useState("");
  const [error, setError] = useState("");
  const url = useObjectUrl(file);

  const pick = async (f: File) => {
    setError("");
    setFile(f);
    try { setData(findExif(await f.arrayBuffer())); } catch { setData(null); setError("Couldn’t read metadata from this file."); }
  };
  usePendingFile(pick);

  if (!file) return <FileDrop accept="image/jpeg,image/png,.jpg,.jpeg,.png" onFiles={(f) => pick(f[0])} title="Drop a photo to see its metadata" hint="JPEG and PNG · nothing is uploaded" />;

  const gps = data?.gps;
  const lat = gps?.Lat !== undefined ? dms(gps.Lat) * (gps.LatRef === "S" ? -1 : 1) : null;
  const lon = gps?.Lon !== undefined ? dms(gps.Lon) * (gps.LonRef === "W" ? -1 : 1) : null;
  const rows = data ? Object.entries(data.tags).filter(([, v]) => v !== "") : [];
  const all = rows.map(([k, v]) => `${k}: ${pretty(k, v)}`).join("\n") + (lat !== null ? `\nGPS: ${lat?.toFixed(6)}, ${lon?.toFixed(6)}` : "");

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Panel title={<span className="truncate">{file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setData(null); }}>Another photo</button>}>
        {url && <img src={url} alt="" className="checker max-h-96 w-full rounded-xl object-contain" onLoad={(e) => setDims(`${e.currentTarget.naturalWidth} × ${e.currentTarget.naturalHeight}`)} />}
        <p className="mt-2 text-xs text-muted">{dims} · {formatBytes(file.size)} · {file.type || "unknown type"}</p>
      </Panel>
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        {lat !== null && lon !== null && (
          <div className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-danger" />
            <div>
              <p className="font-medium text-danger">This photo contains its GPS location</p>
              <p className="mt-0.5 font-mono text-xs">{lat.toFixed(6)}, {lon.toFixed(6)}{gps?.Alt !== undefined ? ` · ${Math.round(Number(gps.Alt))} m` : ""}</p>
              <a className="mt-1 inline-flex items-center gap-1 text-xs text-accent hover:underline" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`} target="_blank" rel="noopener noreferrer"><MapPin className="size-3" /> Open in OpenStreetMap</a>
              <p className="mt-1 text-xs text-muted">Use the EXIF Remover tool to strip it before sharing.</p>
            </div>
          </div>
        )}
        <Panel title={`Metadata · ${rows.length} fields`} actions={rows.length ? <CopyButton value={all} label="Copy all" /> : null}>
          {rows.length ? (
            <dl className="divide-y divide-border">
              {rows.map(([k, v]) => (
                <div key={k} className="flex gap-3 py-1.5 text-sm">
                  <dt className="w-40 shrink-0 text-muted">{k}</dt>
                  <dd className="min-w-0 flex-1 break-all font-mono text-[13px]">{pretty(k, v)}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="text-sm text-muted">No EXIF metadata found. Screenshots and images saved by most apps and websites don’t carry any.</p>}
        </Panel>
      </div>
    </div>
  );
}
