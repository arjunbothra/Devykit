"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import jsQR from "jsqr";
import { Camera, CameraOff, Download, ExternalLink, FileLock2, Lock, Plus, Unlock, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { canvasToBlob, cn, downloadBlob, formatBytes, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

// ================= Barcode generator =================
const FORMATS = [
  { id: "CODE128", label: "Code 128", sample: "DEVYKIT-2026", hint: "Any text. The most common general-purpose barcode." },
  { id: "EAN13", label: "EAN-13", sample: "5901234123457", hint: "12 or 13 digits (retail products outside the US)." },
  { id: "EAN8", label: "EAN-8", sample: "96385074", hint: "7 or 8 digits (small packages)." },
  { id: "UPC", label: "UPC-A", sample: "036000291452", hint: "11 or 12 digits (US and Canada retail)." },
  { id: "CODE39", label: "Code 39", sample: "ABC-1234", hint: "Uppercase letters, digits and - . $ / + % space." },
  { id: "ITF14", label: "ITF-14", sample: "15400141288763", hint: "13 or 14 digits (shipping cartons)." },
  { id: "codabar", label: "Codabar", sample: "A40156B", hint: "Digits and - $ : / . + with A–D start/stop (libraries, blood banks)." },
  { id: "MSI", label: "MSI", sample: "1234567", hint: "Digits only (shelf labels)." },
] as const;

export function BarcodeGen() {
  const [format, setFormat] = useState<(typeof FORMATS)[number]["id"]>("CODE128");
  const [value, setValue] = useState<string>(FORMATS[0].sample);
  const [width, setWidth] = useState(2);
  const [height, setHeight] = useState(100);
  const [showText, setShowText] = useState(true);
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const f = FORMATS.find((x) => x.id === format)!;
  // Render into a detached <svg> so validity and markup come straight from the inputs.
  const { markup, ok, w, h } = useMemo(() => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    let valid = !!value;
    try { JsBarcode(el, value, { format, width, height, displayValue: showText, lineColor: fg, background: bg, margin: 12, font: "monospace", fontSize: 18, valid: (v) => { valid = valid && v; } }); } catch { valid = false; }
    return { markup: new XMLSerializer().serializeToString(el), ok: valid, w: parseFloat(el.getAttribute("width") || "0"), h: parseFloat(el.getAttribute("height") || "0") };
  }, [format, value, width, height, showText, fg, bg]);
  const error = ok ? "" : `“${value}” isn’t valid for ${f.label}. ${f.hint}`;

  const download = async (type: "svg" | "png") => {
    if (type === "svg") return downloadBlob(new Blob([markup], { type: "image/svg+xml" }), `barcode-${value}.svg`);
    const img = await loadImage(new Blob([markup], { type: "image/svg+xml" }));
    const c = document.createElement("canvas"), scale = 3;
    c.width = w * scale; c.height = h * scale;
    const ctx = c.getContext("2d")!; ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, c.width, c.height);
    downloadBlob(await canvasToBlob(c, "image/png"), `barcode-${value}.png`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Barcode" actions={<><button className="btn-ghost h-8 text-xs" disabled={!!error} onClick={() => download("svg")}>SVG</button><button className="btn-primary h-8 text-xs" disabled={!!error} onClick={() => download("png")}><Download className="size-3.5" /> PNG</button></>}>
        <div className={cn("grid min-h-56 place-items-center overflow-auto rounded-lg bg-white p-4", error && "opacity-30")} dangerouslySetInnerHTML={{ __html: markup }} />
        <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
      </Panel>
      <Panel title="Settings">
        <div className="space-y-3">
          <label className="block"><span className="label">Type</span>
            <select className="input mt-1" value={format} onChange={(e) => { const n = FORMATS.find((x) => x.id === e.target.value)!; setFormat(n.id); setValue(n.sample); }}>{FORMATS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
          </label>
          <label className="block"><span className="label">Value</span><input className="input mt-1 font-mono" value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <p className="text-xs text-muted">{f.hint}</p>
          <div><div className="flex justify-between"><span className="label">Bar width</span><span className="font-mono text-xs">{width}</span></div><input type="range" min={1} max={4} value={width} onChange={(e) => setWidth(+e.target.value)} className="w-full" /></div>
          <div><div className="flex justify-between"><span className="label">Height</span><span className="font-mono text-xs">{height}px</span></div><input type="range" min={30} max={200} value={height} onChange={(e) => setHeight(+e.target.value)} className="w-full" /></div>
          <Toggle checked={showText} onChange={setShowText} label="Show text under bars" />
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">Bars <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
            <label className="flex items-center gap-2 text-sm">Background <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-8 cursor-pointer rounded border border-border" /></label>
          </div>
          <p className="text-xs text-muted">Keep dark bars on a light background so scanners can read it.</p>
        </div>
      </Panel>
    </div>
  );
}

// ================= QR scanner =================
function describe(text: string) {
  if (/^https?:\/\//i.test(text)) return { kind: "Link", url: text };
  if (/^WIFI:/i.test(text)) {
    const get = (k: string) => text.match(new RegExp(`${k}:((?:\\\\.|[^;])*)`))?.[1]?.replace(/\\(.)/g, "$1") ?? "";
    return { kind: "Wi-Fi network", details: [["Network", get("S")], ["Password", get("P")], ["Security", get("T") || "None"]] };
  }
  if (/^mailto:/i.test(text)) return { kind: "Email", url: text };
  if (/^tel:/i.test(text)) return { kind: "Phone number", url: text };
  if (/^BEGIN:VCARD/i.test(text)) return { kind: "Contact card" };
  return { kind: "Text" };
}

export function QrScanner() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const [on, setOn] = useState(false);
  const [result, setResult] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState("");

  const found = (text: string) => { setResult(text); setHistory((h) => [text, ...h.filter((x) => x !== text)].slice(0, 10)); };
  const scanCanvas = (c: HTMLCanvasElement) => { const d = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height); return jsQR(d.data, d.width, d.height, { inversionAttempts: "attemptBoth" })?.data ?? null; };
  const stop = () => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setOn(false); };
  useEffect(() => stop, []);

  const start = async () => {
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s; setOn(true);
      const v = video.current!; v.srcObject = s; await v.play();
      const c = document.createElement("canvas");
      const tick = () => {
        if (!stream.current) return;
        if (v.readyState >= 2 && v.videoWidth) {
          const scale = Math.min(1, 640 / v.videoWidth);
          c.width = v.videoWidth * scale; c.height = v.videoHeight * scale;
          c.getContext("2d", { willReadFrequently: true })!.drawImage(v, 0, 0, c.width, c.height);
          const text = scanCanvas(c);
          if (text) { found(text); stop(); navigator.vibrate?.(80); return; }
        }
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      setError((e as Error).name === "NotAllowedError" ? "Camera access was blocked. Allow it in your browser’s site settings, or upload a photo instead." : "Couldn’t start a camera on this device. Upload a photo of the QR code instead.");
      stop();
    }
  };
  const fromFile = async (f: File) => {
    setError("");
    try {
      const img = await loadImage(f);
      const c = document.createElement("canvas"), s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = img.naturalWidth * s; c.height = img.naturalHeight * s;
      c.getContext("2d", { willReadFrequently: true })!.drawImage(img, 0, 0, c.width, c.height);
      const text = scanCanvas(c);
      if (text) found(text); else setError("No QR code found in that image. Try a sharper, closer photo.");
    } catch { setError("That image couldn’t be opened."); }
  };
  usePendingFile(fromFile);
  const info = result ? describe(result) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <section className="card relative grid aspect-video place-items-center overflow-hidden bg-black">
          <video ref={video} playsInline muted className={cn("size-full object-cover", !on && "hidden")} />
          {on && <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />}
          {!on && <div className="space-y-3 p-6 text-center text-sm text-white/80"><Camera className="mx-auto size-8" /><p>Point your camera at a QR code. Scanning happens on this device.</p><button className="btn-primary" onClick={start}>Start camera</button></div>}
          {on && <button className="btn-secondary absolute bottom-3 right-3 h-8 text-xs" onClick={stop}><CameraOff className="size-3.5" /> Stop</button>}
        </section>
        <FileDrop compact accept="image/*" onFiles={(f) => fromFile(f[0])} title="Or scan a QR code from a photo or screenshot" />
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="space-y-4">
        <Panel title={info ? info.kind : "Result"} actions={result ? <CopyButton value={result} iconOnly /> : undefined}>
          {!result ? <p className="text-sm text-muted">The decoded content will appear here.</p> : (
            <div className="space-y-3">
              <p className="break-all rounded-lg bg-surface-2/60 p-3 font-mono text-sm">{result}</p>
              {info?.details && <div className="space-y-1 text-sm">{info.details.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><span className="text-muted">{k}</span><span className="break-all font-mono">{v}</span></div>)}</div>}
              {info?.url && <a href={info.url} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary w-full"><ExternalLink className="size-4" /> Open {info.kind.toLowerCase()}</a>}
              {info?.url && /^https?:/i.test(info.url) && <p className="text-xs text-muted">Check the address before opening links from QR codes you don’t trust.</p>}
              {!on && <button className="btn-ghost w-full" onClick={start}>Scan another</button>}
            </div>
          )}
        </Panel>
        {history.length > 1 && <Panel title="Recent scans">{history.slice(1).map((h) => <button key={h} className="block w-full truncate rounded px-2 py-1 text-left font-mono text-xs hover:bg-surface-2" onClick={() => setResult(h)}>{h}</button>)}</Panel>}
      </div>
    </div>
  );
}

// ================= World clock =================
const WC_KEY = "dk:world-clock";
const DEFAULT_ZONES = ["America/Los_Angeles", "America/New_York", "Europe/London", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
// Browsers still report some zones by their old IANA names.
const ZONE_ALIASES: Record<string, string> = { Calcutta: "Kolkata", Saigon: "Ho Chi Minh", Kiev: "Kyiv", Rangoon: "Yangon", Katmandu: "Kathmandu", Godthab: "Nuuk", Ulan_Bator: "Ulaanbaatar" };
const zoneLabel = (z: string) => { const c = z.split("/").pop()!; return ZONE_ALIASES[c] ?? c.replace(/_/g, " "); };
function offsetMin(zone: string, at: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}
const fmtOffset = (m: number) => `UTC${m >= 0 ? "+" : "−"}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? ":" + String(Math.abs(m) % 60).padStart(2, "0") : ""}`;

export function WorldClock() {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [zones, setZones] = useState<string[]>(() => { try { const s = localStorage.getItem(WC_KEY); return s ? JSON.parse(s) : DEFAULT_ZONES; } catch { return DEFAULT_ZONES; } });
  const [now, setNow] = useState(() => new Date());
  const [shift, setShift] = useState(0);
  const [h24, setH24] = useState(false);
  const [q, setQ] = useState("");
  const all = useMemo(() => { try { return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone"); } catch { return DEFAULT_ZONES; } }, []);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { localStorage.setItem(WC_KEY, JSON.stringify(zones)); }, [zones]);

  const at = new Date(now.getTime() + shift * 15 * 60000);
  const localOff = offsetMin(local, at);
  const matches = q.trim() ? all.filter((z) => `${z.replace(/_/g, " ")} ${zoneLabel(z)}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
  const list = [local, ...zones.filter((z) => z !== local)];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <div className="min-w-64 flex-1">
          <div className="flex justify-between"><span className="label">Compare another time</span><span className="font-mono text-xs">{shift === 0 ? "Now" : `${shift > 0 ? "+" : "−"}${Math.floor(Math.abs(shift) / 4)}h ${(Math.abs(shift) % 4) * 15}m`}</span></div>
          <input type="range" min={-96} max={96} value={shift} onChange={(e) => setShift(+e.target.value)} className="w-full" aria-label="Shift time" />
        </div>
        {shift !== 0 && <button className="btn-ghost h-8 text-xs" onClick={() => setShift(0)}>Back to now</button>}
        <Toggle checked={h24} onChange={setH24} label="24-hour" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((z) => {
          const off = offsetMin(z, at), hour = +new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", hourCycle: "h23" }).format(at);
          const day = hour >= 7 && hour < 19, work = hour >= 9 && hour < 18;
          const diff = (off - localOff) / 60;
          return (
            <div key={z} className={cn("card relative p-4", z === local && "border-accent/50")}>
              {z !== local && <button className="btn-ghost absolute right-2 top-2 size-7 px-0" aria-label={`Remove ${zoneLabel(z)}`} onClick={() => setZones((zs) => zs.filter((x) => x !== z))}><X className="size-3.5" /></button>}
              <p className="text-sm font-medium">{zoneLabel(z)} {z === local && <span className="ml-1 rounded bg-accent px-1.5 text-[10px] text-accent-fg">You</span>}</p>
              <p className="text-xs text-muted">{z.split("/")[0].replace(/_/g, " ")} · {fmtOffset(off)}{z !== local && ` · ${diff === 0 ? "same time" : `${diff > 0 ? "+" : "−"}${Math.abs(diff)}h`}`}</p>
              <p className="mt-2 font-mono text-3xl tabular-nums">{new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", minute: "2-digit", second: shift ? undefined : "2-digit", hour12: !h24 }).format(at)}</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                <span>{new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "short", day: "numeric", month: "short" }).format(at)}</span>
                <span className={cn("rounded px-1.5", work ? "bg-success/15 text-success" : day ? "bg-amber-500/15 text-amber-500" : "bg-surface-2")}>{work ? "Working hours" : day ? "Daytime" : "Night"}</span>
              </p>
            </div>
          );
        })}
        <div className="card p-4">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Plus className="size-4" /> Add a city or time zone</p>
          <input className="input" placeholder="Search: Berlin, Dubai, Chicago…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="mt-2 space-y-0.5">{matches.map((z) => <button key={z} className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-surface-2" onClick={() => { setZones((zs) => (zs.includes(z) ? zs : [...zs, z])); setQ(""); }}>{zoneLabel(z)} <span className="text-muted">· {z.replace(/_/g, " ")}</span></button>)}</div>
        </div>
      </div>
    </div>
  );
}

// ================= Fraction calculator =================
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
type Frac = { n: bigint; d: bigint };
const norm = ({ n, d }: Frac): Frac => { if (d === 0n) throw new Error("Division by zero"); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
function parseFrac(s: string): Frac {
  s = s.trim().replace(/\s+/g, " ");
  if (!s) throw new Error("Enter a number");
  let m = s.match(/^(-?\d+) (\d+)\/(\d+)$/);
  if (m) { const w = BigInt(m[1]), n = BigInt(m[2]), d = BigInt(m[3]); return norm({ n: (w < 0n || m[1].startsWith("-") ? -1n : 1n) * ((w < 0n ? -w : w) * d + n), d }); }
  m = s.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (m) return norm({ n: BigInt(m[1]), d: BigInt(m[2]) });
  m = s.match(/^(-?)(\d*)\.?(\d*)$/);
  if (m && (m[2] || m[3])) { const d = 10n ** BigInt(m[3].length); return norm({ n: (m[1] ? -1n : 1n) * BigInt((m[2] || "0") + m[3]), d }); }
  throw new Error(`“${s}” isn’t a number or fraction`);
}
const show = (f: Frac) => (f.d === 1n ? String(f.n) : `${f.n}/${f.d}`);
const mixed = (f: Frac) => { const neg = f.n < 0n, n = neg ? -f.n : f.n; if (f.d === 1n || n < f.d) return null; const w = n / f.d, r = n % f.d; return `${neg ? "-" : ""}${w}${r ? ` ${r}/${f.d}` : ""}`; };
const dec = (f: Frac) => { const v = Number(f.n) / Number(f.d); return Number.isFinite(v) ? String(+v.toPrecision(12)) : "—"; };

export function FractionCalc() {
  const [a, setA] = useState("3/4");
  const [b, setB] = useState("1 2/3");
  const [op, setOp] = useState<"+" | "−" | "×" | "÷">("+");
  const res = useMemo(() => {
    try {
      const x = parseFrac(a), y = parseFrac(b);
      const r = op === "+" ? { n: x.n * y.d + y.n * x.d, d: x.d * y.d } : op === "−" ? { n: x.n * y.d - y.n * x.d, d: x.d * y.d } : op === "×" ? { n: x.n * y.n, d: x.d * y.d } : { n: x.n * y.d, d: x.d * y.n };
      const raw = r, out = norm(r);
      const step = op === "+" || op === "−" ? `${show(x)} ${op} ${show(y)} = (${x.n}×${y.d} ${op === "+" ? "+" : "−"} ${y.n}×${x.d}) / (${x.d}×${y.d}) = ${raw.n}/${raw.d}` : op === "×" ? `${show(x)} × ${show(y)} = (${x.n}×${y.n}) / (${x.d}×${y.d}) = ${raw.n}/${raw.d}` : `${show(x)} ÷ ${show(y)} = ${show(x)} × ${y.d}/${y.n} = ${raw.n}/${raw.d}`;
      return { out, step, simplified: raw.n !== out.n || raw.d !== out.d };
    } catch (e) { return { error: (e as Error).message }; }
  }, [a, b, op]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input className="input h-12 w-40 text-center font-mono text-lg" value={a} onChange={(e) => setA(e.target.value)} aria-label="First fraction" />
        <Segmented value={op} onChange={setOp} options={(["+", "−", "×", "÷"] as const).map((o) => ({ value: o, label: o }))} />
        <input className="input h-12 w-40 text-center font-mono text-lg" value={b} onChange={(e) => setB(e.target.value)} aria-label="Second fraction" />
        <span className="text-2xl text-muted">=</span>
        <span className="font-mono text-2xl font-semibold">{"out" in res && res.out ? show(res.out) : "?"}</span>
      </div>
      <p className="text-xs text-muted">Type fractions (3/4), mixed numbers (1 2/3), whole numbers or decimals (0.375).</p>
      {"error" in res ? <ErrorNote>{res.error}</ErrorNote> : res.out && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Stat label="Fraction" value={show(res.out)} />
            <Stat label="Mixed number" value={mixed(res.out) ?? show(res.out)} />
            <Stat label="Decimal" value={dec(res.out)} />
            <Stat label="Percent" value={`${+(Number(res.out.n) / Number(res.out.d) * 100).toPrecision(10)}%`} />
          </div>
          <Panel title="Working"><p className="font-mono text-sm">{res.step}{res.simplified && <> → simplified: <b>{show(res.out)}</b></>}</p></Panel>
        </>
      )}
    </div>
  );
}

// ================= File encryption =================
const MAGIC = new TextEncoder().encode("DKENC1");
const ITER = 310_000;
async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function encryptFile(file: File, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const name = new TextEncoder().encode(file.name);
  const plain = new Uint8Array(2 + name.length + file.size);
  new DataView(plain.buffer).setUint16(0, name.length); plain.set(name, 2); plain.set(new Uint8Array(await file.arrayBuffer()), 2 + name.length);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await deriveKey(password, salt), plain));
  return new Blob([MAGIC, salt, iv, ct], { type: "application/octet-stream" });
}
async function decryptFile(file: File, password: string) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.length < 34 || MAGIC.some((b, i) => buf[i] !== b)) throw new Error("This isn’t a file encrypted with DevyKit.");
  const salt = buf.slice(6, 22), iv = buf.slice(22, 34);
  let plain: Uint8Array;
  try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await deriveKey(password, salt), buf.slice(34))); } catch { throw new Error("Wrong password, or the file was changed."); }
  const len = new DataView(plain.buffer).getUint16(0);
  return { name: new TextDecoder().decode(plain.slice(2, 2 + len)), blob: new Blob([plain.slice(2 + len) as BlobPart]) };
}

export function FileEncryption() {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [file, setFile] = useState<File | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const pick = (f: File) => { setFile(f); setError(""); setDone(""); setMode(f.name.endsWith(".dkenc") ? "decrypt" : "encrypt"); };
  usePendingFile(pick);

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(""); setDone("");
    try {
      if (mode === "encrypt") {
        const blob = await encryptFile(file, pw);
        downloadBlob(blob, `${file.name}.dkenc`); setDone(`Encrypted ${file.name} (${formatBytes(blob.size)}). Keep the password safe: without it the file can’t be opened.`);
      } else {
        const r = await decryptFile(file, pw);
        downloadBlob(r.blob, r.name); setDone(`Decrypted ${r.name} (${formatBytes(r.blob.size)}).`);
      }
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const tooBig = !!file && file.size > 500 * 1024 * 1024;
  const can = !!file && !!pw && !busy && !tooBig && (mode === "decrypt" || (pw === pw2 && pw.length >= 8));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <Segmented value={mode} onChange={(m) => { setMode(m); setError(""); setDone(""); }} options={[{ value: "encrypt", label: "Encrypt a file" }, { value: "decrypt", label: "Decrypt a .dkenc file" }]} />
        {!file ? <FileDrop onFiles={(f) => pick(f[0])} title={mode === "encrypt" ? "Drop any file to lock with a password" : "Drop a .dkenc file to unlock"} hint="Encryption happens on your device. Nothing is uploaded." /> : (
          <Panel title="File" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setDone(""); setError(""); }}>Change</button>}>
            <p className="flex items-center gap-2 text-sm"><FileLock2 className="size-4 text-accent" /> <span className="truncate">{file.name}</span> <span className="text-muted">· {formatBytes(file.size)}</span></p>
            {tooBig && <ErrorNote>Files over 500 MB are too big to encrypt in the browser.</ErrorNote>}
          </Panel>
        )}
        {done && <p className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{done}</p>}
        <ErrorNote>{error}</ErrorNote>
      </div>
      <Panel title="Password">
        <div className="space-y-3">
          <input type="password" className="input" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          {mode === "encrypt" && <input type="password" className="input" placeholder="Repeat password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />}
          {mode === "encrypt" && pw && pw.length < 8 && <p className="text-xs text-amber-600 dark:text-amber-400">Use at least 8 characters; longer is much safer.</p>}
          {mode === "encrypt" && pw2 && pw !== pw2 && <p className="text-xs text-danger">The passwords don’t match.</p>}
          <button className="btn-primary w-full" disabled={!can} onClick={run}>{mode === "encrypt" ? <Lock className="size-4" /> : <Unlock className="size-4" />}{busy ? "Working…" : mode === "encrypt" ? "Encrypt and download" : "Decrypt and download"}</button>
          <p className="text-xs leading-relaxed text-muted">AES-256-GCM with a key derived from your password (PBKDF2-SHA-256, {ITER.toLocaleString()} rounds). The original file name is stored inside the encrypted data. There is no way to recover a forgotten password.</p>
        </div>
      </Panel>
    </div>
  );
}
