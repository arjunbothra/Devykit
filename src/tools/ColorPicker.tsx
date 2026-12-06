"use client";

import { useState } from "react";
import { Pipette } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

type RGB = [number, number, number];

const clamp = (v: number, a = 0, b = 255) => Math.min(b, Math.max(a, v));
const toHex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (m) return [+m[1], +m[2], +m[3]].map((v) => clamp(v)) as RGB;
  m = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/);
  if (m) return hslToRgb(+m[1], +m[2] / 100, +m[3] / 100);
  return null;
}

function rgbToHsl([r, g, b]: RGB) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function rgbToHsv([r, g, b]: RGB) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = rgbToHsl([r * 255, g * 255, b * 255])[0];
  return [h, max ? d / max : 0, max];
}

const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function rgbToOklch(rgb: RGB) {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, C < 1e-4 ? 0 : H];
}

const luminance = (rgb: RGB) => {
  const [r, g, b] = rgb.map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: RGB, b: RGB) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export default function ColorPicker() {
  const [rgb, setRgb] = useState<RGB>([109, 94, 252]);
  const [text, setText] = useState("#6d5efc");

  const set = (c: RGB) => {
    setRgb(c);
    setText(toHex(c));
  };

  const hex = toHex(rgb);
  const [h, s, l] = rgbToHsl(rgb);
  const [hv, sv, v] = rgbToHsv(rgb);
  const [L, C, H] = rgbToOklch(rgb);
  const k = 1 - Math.max(...rgb) / 255;
  const cmyk = k === 1 ? [0, 0, 0, 100] : rgb.map((x) => Math.round(((1 - x / 255 - k) / (1 - k)) * 100)).concat(Math.round(k * 100));
  const r0 = rgb.map(Math.round);

  const formats = [
    { label: "HEX", value: hex },
    { label: "RGB", value: `rgb(${r0.join(" ")})` },
    { label: "HSL", value: `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)` },
    { label: "HSV", value: `hsv(${Math.round(hv)} ${Math.round(sv * 100)}% ${Math.round(v * 100)}%)` },
    { label: "OKLCH", value: `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})` },
    { label: "CMYK", value: `cmyk(${cmyk.join("% ")}%)` },
  ];

  const shades = [0.95, 0.85, 0.7, 0.55, 0.45, 0.35, 0.25, 0.15].map((li) => hslToRgb(h, s, li));
  const white: RGB = [255, 255, 255], black: RGB = [0, 0, 0];

  const eyedrop = async () => {
    // EyeDropper is Chromium-only.
    const ED = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
    if (!ED) return;
    try {
      const r = await new ED().open();
      const c = parseColor(r.sRGBHex);
      if (c) set(c);
    } catch {
      /* cancelled */
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <div className="space-y-4">
        <div className="card overflow-hidden">
          <label className="relative block h-48 cursor-pointer" style={{ background: hex }}>
            <input type="color" value={hex} onChange={(e) => set(parseColor(e.target.value)!)} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label="Pick a color" />
            <span className="absolute bottom-3 left-3 rounded-md bg-black/30 px-2 py-1 font-mono text-xs text-white backdrop-blur">click to pick</span>
          </label>
          <div className="flex gap-2 p-3">
            <input
              className="input font-mono"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                const c = parseColor(e.target.value);
                if (c) setRgb(c);
              }}
              placeholder="#hex, rgb(), hsl()"
            />
            <button className="btn-secondary px-2.5" onClick={eyedrop} title="Pick from screen (Chrome/Edge)" aria-label="Pick from screen">
              <Pipette className="size-4" />
            </button>
          </div>
        </div>
        <Panel title="Contrast (WCAG)">
          {[{ name: "on white", bg: white }, { name: "on black", bg: black }].map(({ name, bg }) => {
            const ratio = contrast(rgb, bg);
            return (
              <div key={name} className="mb-2 flex items-center gap-3 last:mb-0">
                <span className="grid h-9 w-14 place-items-center rounded-lg border border-border text-sm font-semibold" style={{ background: toHex(bg), color: hex }}>Aa</span>
                <span className="flex-1 text-sm text-muted">{name}</span>
                <span className="font-mono text-sm">{ratio.toFixed(2)}</span>
                <span className={`chip ${ratio >= 4.5 ? "text-success" : ratio >= 3 ? "text-amber-500" : "text-danger"}`}>{ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "Fail"}</span>
              </div>
            );
          })}
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Formats">
          <div className="grid gap-2 sm:grid-cols-2">
            {formats.map((f) => (
              <div key={f.label} className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/50 py-1.5 pl-3 pr-1.5">
                <span className="w-12 text-[11px] font-medium text-muted">{f.label}</span>
                <code className="flex-1 truncate font-mono text-sm">{f.value}</code>
                <CopyButton value={f.value} iconOnly />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Shades">
          <div className="grid grid-cols-8 gap-1.5">
            {shades.map((c, i) => (
              <button key={i} onClick={() => set(c)} className="group space-y-1 text-left" title={toHex(c)}>
                <span className="block h-14 rounded-lg border border-border transition group-hover:scale-105" style={{ background: toHex(c) }} />
                <span className="block truncate font-mono text-[10px] text-muted">{toHex(c)}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
