"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { zipSync } from "fflate";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, cn, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

// ---------------- Character counter ----------------
const PLATFORMS = [
  { id: "x", name: "X / Twitter", limit: 280, urls: 23 },
  { id: "threads", name: "Threads", limit: 500 },
  { id: "bluesky", name: "Bluesky", limit: 300 },
  { id: "mastodon", name: "Mastodon", limit: 500, urls: 23 },
  { id: "instagram", name: "Instagram caption", limit: 2200 },
  { id: "linkedin", name: "LinkedIn post", limit: 3000 },
  { id: "facebook", name: "Facebook post", limit: 63206 },
  { id: "tiktok", name: "TikTok caption", limit: 4000 },
  { id: "youtube-title", name: "YouTube title", limit: 100 },
  { id: "youtube-desc", name: "YouTube description", limit: 5000 },
  { id: "pinterest", name: "Pinterest description", limit: 500 },
  { id: "meta", name: "SEO meta description", limit: 160 },
];

const graphemes = (s: string) => {
  try { return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].length; } catch { return [...s].length; }
};

export default function SocialCounter() {
  const [text, setText] = useState("Just shipped something new 🚀 Every tool runs right in your browser, so your files never leave your device.\n\nhttps://devykit.site #buildinpublic");
  const urlRe = /https?:\/\/\S+/g;
  const urls = text.match(urlRe) ?? [];
  const base = graphemes(text);
  const count = (p: (typeof PLATFORMS)[number]) => (p.urls ? graphemes(text.replace(urlRe, "")) + urls.length * p.urls : base);
  const words = text.match(/\S+/g)?.length ?? 0;
  const tags = text.match(/(^|\s)#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  const mentions = text.match(/(^|\s)@[\w.]+/g)?.length ?? 0;
  const firstLine = text.split("\n")[0];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <Panel title="Your post" actions={<CopyButton value={text} iconOnly />}>
          <textarea className="textarea h-64 font-sans text-[15px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write or paste your post…" />
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
            <span className="chip">{base.toLocaleString()} characters</span><span className="chip">{words} words</span>
            <span className="chip">{tags} hashtags</span><span className="chip">{mentions} mentions</span><span className="chip">{urls.length} links</span>
          </div>
        </Panel>
        <Panel title="Feed preview">
          <p className="text-xs text-muted">Most apps cut long posts after the first lines, so lead with your hook:</p>
          <p className="mt-2 rounded-lg bg-surface-2/60 p-3 text-sm">{firstLine.slice(0, 125)}{firstLine.length > 125 || text.includes("\n") ? <span className="text-muted">… more</span> : null}</p>
        </Panel>
      </div>
      <Panel title="Limits">
        <ul className="space-y-3">
          {PLATFORMS.map((p) => {
            const n = count(p), pct = n / p.limit, over = n > p.limit;
            return (
              <li key={p.id}>
                <div className="flex justify-between text-sm"><span>{p.name}</span><span className={cn("font-mono text-xs", over ? "text-danger" : pct > 0.9 ? "text-amber-500" : "text-muted")}>{over ? `${(n - p.limit).toLocaleString()} over` : `${(p.limit - n).toLocaleString()} left`}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className={cn("h-full rounded-full transition-all", over ? "bg-danger" : pct > 0.9 ? "bg-amber-500" : "bg-accent")} style={{ width: `${Math.min(100, pct * 100)}%` }} /></div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted">X and Mastodon count every link as 23 characters. Emoji count as one character here.</p>
      </Panel>
    </div>
  );
}

// ---------------- Social image resizer ----------------
const SIZES = [
  { id: "ig-square", g: "Instagram", n: "Post (square)", w: 1080, h: 1080 },
  { id: "ig-portrait", g: "Instagram", n: "Post (portrait)", w: 1080, h: 1350 },
  { id: "ig-story", g: "Instagram", n: "Story / Reel", w: 1080, h: 1920 },
  { id: "x-post", g: "X", n: "Post image", w: 1600, h: 900 },
  { id: "x-header", g: "X", n: "Header", w: 1500, h: 500 },
  { id: "li-post", g: "LinkedIn", n: "Post image", w: 1200, h: 627 },
  { id: "li-banner", g: "LinkedIn", n: "Profile banner", w: 1584, h: 396 },
  { id: "fb-post", g: "Facebook", n: "Post image", w: 1200, h: 630 },
  { id: "fb-cover", g: "Facebook", n: "Cover", w: 1640, h: 624 },
  { id: "yt-thumb", g: "YouTube", n: "Thumbnail", w: 1280, h: 720 },
  { id: "yt-banner", g: "YouTube", n: "Channel banner", w: 2560, h: 1440 },
  { id: "pin", g: "Pinterest", n: "Pin", w: 1000, h: 1500 },
  { id: "og", g: "Web", n: "Open Graph card", w: 1200, h: 630 },
];

type Fit = "cover" | "contain";
function drawFit(img: HTMLImageElement, w: number, h: number, fit: Fit, bg: string, fx: number, fy: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (fit === "cover") {
    const s = Math.max(w / iw, h / ih), dw = iw * s, dh = ih * s;
    ctx.drawImage(img, (w - dw) * fx, (h - dh) * fy, dw, dh);
  } else {
    if (bg === "blur") {
      const s = Math.max(w / iw, h / ih);
      ctx.filter = `blur(${Math.round(Math.max(w, h) / 30)}px) brightness(0.8)`;
      ctx.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
      ctx.filter = "none";
    } else { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    const s = Math.min(w / iw, h / ih), dw = iw * s, dh = ih * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  return c;
}

function Thumb({ img, w, h, fit, bg, fx, fy }: { img: HTMLImageElement; w: number; h: number; fit: Fit; bg: string; fx: number; fy: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const scale = 260 / Math.max(w, h);
    const src = drawFit(img, Math.round(w * scale), Math.round(h * scale), fit, bg, fx, fy);
    const c = ref.current!;
    c.width = src.width; c.height = src.height;
    c.getContext("2d")!.drawImage(src, 0, 0);
  }, [img, w, h, fit, bg, fx, fy]);
  return <canvas ref={ref} className="max-h-48 max-w-full rounded-md shadow" />;
}

export function SocialImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [sel, setSel] = useState<string[]>(["ig-square", "ig-story", "x-post", "li-post"]);
  const [fit, setFit] = useState<Fit>("cover");
  const [bg, setBg] = useState("blur");
  const [focus, setFocus] = useState({ x: 0.5, y: 0.5 });
  const [error, setError] = useState("");

  const pick = async (f: File) => { setError(""); try { setImg(await loadImage(f)); setFile(f); } catch (e) { setError((e as Error).message); } };
  usePendingFile(pick);

  if (!img || !file) return <div className="space-y-3"><FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to size for social media" /><ErrorNote>{error}</ErrorNote></div>;

  const chosen = SIZES.filter((s) => sel.includes(s.id));
  const name = baseName(file.name);
  const fname = (s: (typeof SIZES)[number]) => `${name}-${s.id}-${s.w}x${s.h}.jpg`;
  const blobFor = (s: (typeof SIZES)[number]) => canvasToBlob(drawFit(img, s.w, s.h, fit, bg, focus.x, focus.y), "image/jpeg", 0.9);
  const all = async () => {
    if (chosen.length === 1) return downloadBlob(await blobFor(chosen[0]), fname(chosen[0]));
    const files: Record<string, Uint8Array> = {};
    for (const s of chosen) files[fname(s)] = new Uint8Array(await (await blobFor(s)).arrayBuffer());
    downloadBlob(new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), `${name}-social.zip`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="space-y-4">
        <Panel title="Sizes" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setSel(sel.length === SIZES.length ? [] : SIZES.map((s) => s.id))}>{sel.length === SIZES.length ? "None" : "All"}</button>}>
          <div className="space-y-1">
            {SIZES.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-surface-2/60">
                <input type="checkbox" className="accent-[var(--color-accent)]" checked={sel.includes(s.id)} onChange={(e) => setSel(e.target.checked ? [...sel, s.id] : sel.filter((x) => x !== s.id))} />
                <span className="flex-1"><span className="text-muted">{s.g}</span> · {s.n}</span><span className="font-mono text-[10px] text-muted">{s.w}×{s.h}</span>
              </label>
            ))}
          </div>
        </Panel>
        <Panel title="Fit">
          <div className="space-y-3">
            <Segmented value={fit} onChange={setFit} options={[{ value: "cover", label: "Fill (crop)" }, { value: "contain", label: "Fit (pad)" }]} />
            {fit === "cover" ? (
              <>
                <div><span className="label">Focus left ↔ right</span><input type="range" min={0} max={1} step={0.01} value={focus.x} onChange={(e) => setFocus({ ...focus, x: +e.target.value })} className="w-full" /></div>
                <div><span className="label">Focus top ↕ bottom</span><input type="range" min={0} max={1} step={0.01} value={focus.y} onChange={(e) => setFocus({ ...focus, y: +e.target.value })} className="w-full" /></div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2"><span className="label mb-0">Background</span>
                {["blur", "#ffffff", "#000000", "#f4f4f5"].map((c) => <button key={c} onClick={() => setBg(c)} className={cn("h-7 rounded-md border border-border px-2 text-xs", bg === c && "ring-2 ring-accent")} style={c === "blur" ? undefined : { background: c, width: 28 }}>{c === "blur" ? "Blur" : ""}</button>)}
                <input type="color" value={bg.startsWith("#") ? bg : "#ffffff"} onChange={(e) => setBg(e.target.value)} className="size-7 rounded-md" aria-label="Custom colour" />
              </div>
            )}
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!chosen.length} onClick={all}><Download className="size-4" /> {chosen.length > 1 ? `Download ${chosen.length} (ZIP)` : "Download"}</button>
        <button className="btn-ghost w-full text-xs" onClick={() => { setImg(null); setFile(null); }}>Choose another image</button>
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {chosen.map((s) => (
          <button key={s.id} className="card grid place-items-center gap-2 p-4 transition hover:border-accent/50" onClick={async () => downloadBlob(await blobFor(s), fname(s))} title="Download this size">
            <Thumb img={img} w={s.w} h={s.h} fit={fit} bg={bg} fx={focus.x} fy={focus.y} />
            <span className="text-xs"><span className="font-medium">{s.g} {s.n}</span> <span className="font-mono text-muted">{s.w}×{s.h}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------- Profile picture ----------------
export function ProfilePicture() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [shape, setShape] = useState<"circle" | "rounded" | "square">("circle");
  const [ring, setRing] = useState({ on: true, color: "#7c6cff", width: 4 });
  const [bg, setBg] = useState("#ffffff");
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const minis = useRef<(HTMLCanvasElement | null)[]>([]);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const S = 1024;

  const pick = async (f: File) => { setError(""); try { setImg(await loadImage(f)); setFile(f); setZoom(1); setOff({ x: 0, y: 0 }); } catch (e) { setError((e as Error).message); } };
  usePendingFile(pick);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    c.width = S; c.height = S;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, S, S);
    const ringW = ring.on ? (ring.width / 100) * S : 0;
    const path = (inset: number) => {
      ctx.beginPath();
      const r = S / 2 - inset;
      if (shape === "circle") ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2);
      else ctx.roundRect(inset, inset, S - inset * 2, S - inset * 2, shape === "rounded" ? S * 0.22 - inset : 0);
    };
    if (ring.on) { path(0); ctx.fillStyle = ring.color; ctx.fill(); }
    ctx.save();
    path(ringW);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);
    const s = Math.max(S / img.naturalWidth, S / img.naturalHeight) * zoom;
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, (S - dw) / 2 + off.x * S, (S - dh) / 2 + off.y * S, dw, dh);
    ctx.restore();
    minis.current.forEach((m) => { if (!m) return; m.width = m.height = 192; const mc = m.getContext("2d")!; mc.clearRect(0, 0, 192, 192); mc.drawImage(c, 0, 0, 192, 192); });
  }, [img, zoom, off, shape, ring, bg]);

  if (!img || !file) return <div className="space-y-3"><FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop a photo for your profile picture" /><ErrorNote>{error}</ErrorNote></div>;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Drag to position · scroll or use the slider to zoom">
        <div className="checker grid place-items-center rounded-xl p-6">
          <canvas
            ref={canvas}
            className="size-72 cursor-grab touch-none active:cursor-grabbing sm:size-96"
            onPointerDown={(e) => { try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ } drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; }}
            onPointerMove={(e) => { if (!drag.current) return; const r = (e.target as Element).getBoundingClientRect(); setOff({ x: drag.current.ox + (e.clientX - drag.current.x) / r.width, y: drag.current.oy + (e.clientY - drag.current.y) / r.height }); }}
            onPointerUp={() => (drag.current = null)}
            onWheel={(e) => setZoom((z) => Math.max(1, Math.min(5, z - e.deltaY * 0.002)))}
          />
        </div>
        <div className="mt-4 flex items-end justify-center gap-4">
          {[96, 48, 32].map((px, i) => <div key={px} className="text-center"><canvas className="mx-auto" style={{ width: px, height: px }} ref={(el) => { minis.current[i] = el; }} /><p className="mt-1 font-mono text-[10px] text-muted">{px}px</p></div>)}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Style">
          <div className="space-y-4">
            <div><div className="flex justify-between"><span className="label">Zoom</span><span className="font-mono text-xs">{zoom.toFixed(2)}×</span></div><input type="range" min={1} max={5} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="w-full" /></div>
            <Segmented value={shape} onChange={setShape} options={[{ value: "circle", label: "Circle" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }]} />
            <label className="flex items-center justify-between text-sm"><span>Ring</span><input type="checkbox" checked={ring.on} onChange={(e) => setRing({ ...ring, on: e.target.checked })} className="accent-[var(--color-accent)]" /></label>
            {ring.on && (
              <div className="flex items-center gap-2">
                <input type="color" value={ring.color} onChange={(e) => setRing({ ...ring, color: e.target.value })} className="size-8 rounded-md" aria-label="Ring colour" />
                <input type="range" min={1} max={12} value={ring.width} onChange={(e) => setRing({ ...ring, width: +e.target.value })} className="flex-1" aria-label="Ring width" />
              </div>
            )}
            <label className="flex items-center justify-between text-sm"><span>Background (for transparent photos)</span><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="size-8 rounded-md" /></label>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={async () => downloadBlob(await canvasToBlob(canvas.current!, "image/png"), `${baseName(file.name)}-avatar.png`)}><Download className="size-4" /> Download PNG (1024px)</button>
        <button className="btn-ghost w-full text-xs" onClick={() => { setImg(null); setFile(null); }}>Choose another photo</button>
      </div>
    </div>
  );
}
