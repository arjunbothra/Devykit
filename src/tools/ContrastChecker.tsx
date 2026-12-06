"use client";

import { useState } from "react";
import { ArrowLeftRight, Check, X } from "lucide-react";
import { contrastRatio, hslToRgb, parseHex, rgbToHsl, toHex, type RGB } from "@/lib/color";
import { cn } from "@/lib/utils";

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const valid = !!parseHex(value);
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" value={valid ? toHex(parseHex(value)!) : "#000000"} onChange={(e) => onChange(e.target.value)} className="size-10 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
        <input className={cn("input h-10 font-mono", !valid && "border-danger")} value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </label>
  );
}

/** Nudge the foreground's lightness until it reaches the target ratio. */
function suggest(fg: RGB, bg: RGB, target: number): string | null {
  const [h, s, l] = rgbToHsl(fg);
  for (let d = 0; d <= 1; d += 0.01) {
    for (const nl of [l - d, l + d]) {
      if (nl < 0 || nl > 1) continue;
      const c = hslToRgb(h, s, nl);
      if (contrastRatio(c, bg) >= target) return toHex(c);
    }
  }
  return null;
}

export default function ContrastChecker() {
  const [fg, setFg] = useState("#6d5efc");
  const [bg, setBg] = useState("#ffffff");
  const f = parseHex(fg), b = parseHex(bg);
  const ratio = f && b ? contrastRatio(f, b) : 0;

  const checks = [
    { name: "Normal text", level: "AA", min: 4.5 },
    { name: "Normal text", level: "AAA", min: 7 },
    { name: "Large text", level: "AA", min: 3 },
    { name: "Large text", level: "AAA", min: 4.5 },
    { name: "UI components", level: "AA", min: 3 },
  ];
  const fix = f && b && ratio < 4.5 ? suggest(f, b, 4.5) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="card overflow-hidden">
        <div className="space-y-4 p-8" style={{ background: b ? toHex(b) : undefined, color: f ? toHex(f) : undefined }}>
          <p className="text-3xl font-semibold tracking-tight">Large heading text</p>
          <p className="text-base leading-relaxed">
            Body copy at normal size. The quick brown fox jumps over the lazy dog. Good contrast keeps text readable for everyone, including people with low vision or a sunny screen.
          </p>
          <div className="flex flex-wrap gap-3">
            <span className="rounded-lg border-2 px-4 py-2 text-sm font-medium" style={{ borderColor: "currentColor" }}>Outlined button</span>
            <span className="text-sm underline underline-offset-4">A text link</span>
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div className="card space-y-3 p-4">
          <ColorField label="Text color" value={fg} onChange={setFg} />
          <button className="btn-ghost mx-auto flex" onClick={() => { setFg(bg); setBg(fg); }} aria-label="Swap colors"><ArrowLeftRight className="size-4" /> Swap</button>
          <ColorField label="Background" value={bg} onChange={setBg} />
        </div>
        <div className="card p-4">
          <p className="label">Contrast ratio</p>
          <p className="font-mono text-4xl font-semibold tabular-nums">{ratio ? ratio.toFixed(2) : "—"}<span className="text-lg text-muted">:1</span></p>
          <ul className="mt-4 space-y-1.5">
            {checks.map((c) => {
              const pass = ratio >= c.min;
              return (
                <li key={c.name + c.level} className="flex items-center gap-2 text-sm">
                  <span className={cn("grid size-5 place-items-center rounded-full", pass ? "bg-success/15 text-success" : "bg-danger/15 text-danger")}>{pass ? <Check className="size-3" /> : <X className="size-3" />}</span>
                  <span className="flex-1">{c.name}</span>
                  <span className="font-mono text-xs text-muted">{c.level} · {c.min}:1</span>
                </li>
              );
            })}
          </ul>
          {fix && (
            <button onClick={() => setFg(fix)} className="mt-4 flex w-full items-center gap-2 rounded-xl border border-border p-2.5 text-left text-sm hover:border-accent">
              <span className="size-6 rounded-md border border-border" style={{ background: fix }} />
              <span className="flex-1">Try <span className="font-mono">{fix}</span> for AA</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
