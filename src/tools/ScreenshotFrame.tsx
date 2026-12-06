"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Toggle, usePendingFile } from "./shared";
import { cn } from "@/lib/utils";

const BACKGROUNDS = [
  { id: "violet", css: "linear-gradient(135deg,#7c6cff,#c04dff)", stops: ["#7c6cff", "#c04dff"] },
  { id: "sunset", css: "linear-gradient(135deg,#ff9a8b,#ff6a88,#ff99ac)", stops: ["#ff9a8b", "#ff6a88", "#ff99ac"] },
  { id: "ocean", css: "linear-gradient(135deg,#00c6fb,#005bea)", stops: ["#00c6fb", "#005bea"] },
  { id: "mint", css: "linear-gradient(135deg,#0ba360,#3cba92)", stops: ["#0ba360", "#3cba92"] },
  { id: "peach", css: "linear-gradient(135deg,#f6d365,#fda085)", stops: ["#f6d365", "#fda085"] },
  { id: "graphite", css: "#18181b", stops: ["#18181b"] },
  { id: "paper", css: "#f4f4f5", stops: ["#f4f4f5"] },
  { id: "none", css: "transparent", stops: [] },
];
const RATIOS: Record<string, number | null> = { auto: null, "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1, "4:5": 4 / 5 };

type Opts = { bg: string; padding: number; radius: number; shadow: number; chrome: boolean; dark: boolean; ratio: string };

function draw(c: HTMLCanvasElement, img: HTMLImageElement, o: Opts) {
  const bar = o.chrome ? Math.round(img.naturalWidth * 0.045) + 12 : 0;
  const w = img.naturalWidth, h = img.naturalHeight + bar;
  const pad = Math.round((o.padding / 100) * Math.max(w, h));
  let W = w + pad * 2, H = h + pad * 2;
  const r = RATIOS[o.ratio];
  if (r) { if (W / H > r) H = Math.round(W / r); else W = Math.round(H * r); }
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const bg = BACKGROUNDS.find((b) => b.id === o.bg)!;
  if (bg.stops.length > 1) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    bg.stops.forEach((s, i) => g.addColorStop(i / (bg.stops.length - 1), s));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (bg.stops.length) { ctx.fillStyle = bg.stops[0]; ctx.fillRect(0, 0, W, H); }
  const x = (W - w) / 2, y = (H - h) / 2;
  const rad = (o.radius / 100) * Math.min(w, h) * 0.25;
  ctx.save();
  if (o.shadow) {
    ctx.shadowColor = `rgba(0,0,0,${0.15 + o.shadow / 200})`;
    ctx.shadowBlur = (o.shadow / 100) * pad * 1.2 + 8;
    ctx.shadowOffsetY = (o.shadow / 100) * pad * 0.35;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  ctx.fillStyle = o.dark ? "#1f1f23" : "#ffffff";
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  ctx.clip();
  if (o.chrome) {
    ctx.fillStyle = o.dark ? "#2a2a30" : "#ececef";
    ctx.fillRect(x, y, w, bar);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + bar * 0.6 + i * bar * 0.55, y + bar / 2, bar * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.drawImage(img, x, y + bar, w, img.naturalHeight);
  ctx.restore();
}

export default function ScreenshotFrame() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [o, setO] = useState<Opts>({ bg: "violet", padding: 8, radius: 20, shadow: 60, chrome: true, dark: false, ratio: "auto" });
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const pick = async (f: File) => {
    setError("");
    try { setImg(await loadImage(f)); setFile(f); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  useEffect(() => { if (img && canvas.current) draw(canvas.current, img, o); }, [img, o]);

  // Paste a screenshot straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (f) pick(f);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  if (!img || !file) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop a screenshot, or paste it with ⌘V" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setO((x) => ({ ...x, [k]: v }));
  const blob = () => canvasToBlob(canvas.current!, "image/png");

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Preview" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setImg(null); setFile(null); }}>New screenshot</button>}>
        <div className="checker grid place-items-center rounded-xl p-2"><canvas ref={canvas} className="max-h-[34rem] max-w-full rounded-md" /></div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Style">
          <div className="space-y-4">
            <div>
              <span className="label">Background</span>
              <div className="flex flex-wrap gap-2">
                {BACKGROUNDS.map((b) => <button key={b.id} onClick={() => set("bg", b.id)} aria-label={b.id} className={cn("size-8 rounded-lg border border-border", b.id === "none" && "checker", o.bg === b.id && "ring-2 ring-accent ring-offset-2 ring-offset-surface")} style={{ background: b.id === "none" ? undefined : b.css }} />)}
              </div>
            </div>
            {([["padding", "Padding", 0, 25], ["radius", "Corner radius", 0, 100], ["shadow", "Shadow", 0, 100]] as const).map(([k, l, min, max]) => (
              <div key={k}><div className="flex justify-between"><span className="label">{l}</span><span className="font-mono text-xs">{o[k]}</span></div><input type="range" min={min} max={max} value={o[k]} onChange={(e) => set(k, +e.target.value)} className="w-full" /></div>
            ))}
            <div className="divide-y divide-border">
              <Toggle checked={o.chrome} onChange={(v) => set("chrome", v)} label="Window bar" />
              {o.chrome && <Toggle checked={o.dark} onChange={(v) => set("dark", v)} label="Dark window" />}
            </div>
            <div><span className="label">Canvas shape</span><Segmented value={o.ratio} onChange={(v) => set("ratio", v)} options={Object.keys(RATIOS).map((r) => ({ value: r, label: r === "auto" ? "Fit" : r }))} /></div>
          </div>
        </Panel>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary h-10" onClick={async () => downloadBlob(await blob(), `${baseName(file.name)}-framed.png`)}><Download className="size-4" /> PNG</button>
          <button className="btn-secondary h-10" onClick={async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": await blob() })]); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard blocked */ } }}><Copy className="size-4" /> {copied ? "Copied" : "Copy"}</button>
        </div>
      </div>
    </div>
  );
}
