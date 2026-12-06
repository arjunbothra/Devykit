"use client";
/* eslint-disable @next/next/no-img-element -- local blob preview */

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { FileDrop } from "@/components/FileDrop";
import { readableOn, toHex, type RGB } from "@/lib/color";
import { loadImage } from "@/lib/utils";
import { ErrorNote, Panel, usePendingFile } from "./shared";

/** k-means on a downsampled copy of the image; seeds spread with k-means++. */
function extract(img: HTMLImageElement, k: number): { rgb: RGB; share: number }[] {
  const size = 120;
  const s = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * s));
  c.height = Math.max(1, Math.round(img.naturalHeight * s));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const px: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) px.push([data[i], data[i + 1], data[i + 2]]);
  if (!px.length) return [];
  const dist = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  // Deterministic k-means++ seeding (farthest point) so results don't jump around.
  const centers: RGB[] = [px[Math.floor(px.length / 2)]];
  while (centers.length < Math.min(k, px.length)) {
    let best = px[0], bestD = -1;
    for (const p of px) { const d = Math.min(...centers.map((c2) => dist(p, c2))); if (d > bestD) { bestD = d; best = p; } }
    centers.push(best);
  }
  let assign = new Array(px.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    assign = px.map((p) => { let bi = 0, bd = Infinity; centers.forEach((c2, i) => { const d = dist(p, c2); if (d < bd) { bd = d; bi = i; } }); return bi; });
    const sums = centers.map(() => [0, 0, 0, 0]);
    px.forEach((p, i) => { const s2 = sums[assign[i]]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; });
    sums.forEach((s2, i) => { if (s2[3]) centers[i] = [s2[0] / s2[3], s2[1] / s2[3], s2[2] / s2[3]]; });
  }
  const counts = centers.map((_, i) => assign.filter((a) => a === i).length);
  return centers.map((rgb, i) => ({ rgb, share: counts[i] / px.length })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share);
}

export default function ColorExtractor() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [k, setK] = useState(6);
  const [colors, setColors] = useState<{ rgb: RGB; share: number }[]>([]);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try { setImg(await loadImage(f)); } catch (e) { setError((e as Error).message); }
  };
  usePendingFile(pick);

  useEffect(() => {
    if (!img) return;
    const id = requestAnimationFrame(() => setColors(extract(img, k)));
    return () => cancelAnimationFrame(id);
  }, [img, k]);

  if (!img) {
    return (
      <div className="space-y-3">
        <FileDrop accept="image/*" onFiles={(f) => pick(f[0])} title="Drop an image to extract its palette" />
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  }

  const hexes = colors.map((c) => toHex(c.rgb));
  const cssVars = `:root {\n${hexes.map((h, i) => `  --color-${i + 1}: ${h};`).join("\n")}\n}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Panel title="Image" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setImg(null)}>New image</button>}>
        <img src={img.src} alt="" className="max-h-[28rem] w-full rounded-xl object-contain" />
        <div className="mt-4">
          <div className="flex justify-between"><span className="label">Number of colors</span><span className="font-mono text-xs">{k}</span></div>
          <input type="range" min={2} max={12} value={k} onChange={(e) => setK(+e.target.value)} className="w-full" />
        </div>
      </Panel>
      <div className="space-y-4">
        <div className="card flex h-24 overflow-hidden">
          {colors.map((c, i) => <div key={i} style={{ background: hexes[i], flex: Math.max(c.share, 0.04) }} title={hexes[i]} />)}
        </div>
        <Panel title="Palette" actions={<CopyButton value={cssVars} label="Copy CSS" />}>
          <ul className="space-y-2">
            {colors.map((c, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="grid h-10 w-16 place-items-center rounded-lg border border-border font-mono text-[10px]" style={{ background: hexes[i], color: readableOn(c.rgb) }}>{Math.round(c.share * 100)}%</span>
                <code className="flex-1 font-mono text-sm">{hexes[i].toUpperCase()}</code>
                <code className="hidden font-mono text-xs text-muted sm:block">rgb({c.rgb.map(Math.round).join(", ")})</code>
                <CopyButton value={hexes[i]} iconOnly />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
