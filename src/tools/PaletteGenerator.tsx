"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { hslToRgb, parseHex, readableOn, rgbToHsl, toHex } from "@/lib/color";
import { Panel, Segmented } from "./shared";

type Harmony = "complementary" | "analogous" | "triadic" | "tetradic" | "split" | "monochrome";

const OFFSETS: Record<Exclude<Harmony, "monochrome">, number[]> = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
  split: [0, 150, 210],
};

const SCALE = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHT = [0.97, 0.93, 0.86, 0.76, 0.64, 0.52, 0.44, 0.36, 0.28, 0.2, 0.13];

export default function PaletteGenerator() {
  const [hex, setHex] = useState("#6d5efc");
  const [harmony, setHarmony] = useState<Harmony>("triadic");
  const rgb = parseHex(hex) ?? [109, 94, 252];
  const [h, s, l] = rgbToHsl(rgb);

  const colors =
    harmony === "monochrome"
      ? [0.25, 0.4, l, 0.7, 0.85].map((nl) => toHex(hslToRgb(h, s, nl)))
      : OFFSETS[harmony].map((o) => toHex(hslToRgb(h + o, s, l)));

  const scale = SCALE.map((step, i) => ({ step, hex: toHex(hslToRgb(h, Math.min(1, s * (i < 5 ? 0.9 + i * 0.02 : 1)), LIGHT[i])) }));
  const cssVars = `:root {\n${scale.map((c) => `  --brand-${c.step}: ${c.hex};`).join("\n")}\n}`;

  const random = () => setHex(toHex(hslToRgb(Math.random() * 360, 0.55 + Math.random() * 0.35, 0.45 + Math.random() * 0.15)));

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input type="color" value={toHex(rgb)} onChange={(e) => setHex(e.target.value)} className="size-10 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
        <input className="input h-10 w-32 font-mono" value={hex} onChange={(e) => setHex(e.target.value)} />
        <button className="btn-secondary h-10" onClick={random}><Shuffle className="size-4" /> Random</button>
        <Segmented
          className="ml-auto flex-wrap"
          value={harmony}
          onChange={setHarmony}
          options={[
            { value: "complementary", label: "Complementary" },
            { value: "analogous", label: "Analogous" },
            { value: "triadic", label: "Triadic" },
            { value: "split", label: "Split" },
            { value: "tetradic", label: "Tetradic" },
            { value: "monochrome", label: "Mono" },
          ]}
        />
      </div>

      <div className="card flex h-56 overflow-hidden">
        {colors.map((c, i) => (
          <div key={i} className="group relative flex flex-1 flex-col justify-end p-3 transition-[flex] hover:flex-[1.4]" style={{ background: c, color: readableOn(parseHex(c)!) }}>
            <span className="font-mono text-sm font-medium">{c.toUpperCase()}</span>
            <CopyButton value={c} iconOnly className="absolute right-2 top-2 text-current opacity-0 hover:bg-black/10 group-hover:opacity-100" />
          </div>
        ))}
      </div>

      <Panel title="Shade scale" actions={<CopyButton value={cssVars} label="Copy CSS variables" />}>
        <div className="grid grid-cols-11 gap-1.5">
          {scale.map((c) => (
            <button key={c.step} onClick={() => navigator.clipboard?.writeText(c.hex)} className="group text-left" title={`Copy ${c.hex}`}>
              <span className="block h-16 rounded-lg border border-border transition group-hover:scale-105" style={{ background: c.hex }} />
              <span className="mt-1 block text-[11px] font-medium">{c.step}</span>
              <span className="block truncate font-mono text-[10px] text-muted">{c.hex}</span>
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
