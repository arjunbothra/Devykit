"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

const MAP: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];

export function toRoman(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error("Roman numerals cover 1 to 3,999.");
  let out = "";
  for (const [v, s] of MAP) while (n >= v) { out += s; n -= v; }
  return out;
}

export function fromRoman(s: string) {
  const r = s.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(r)) throw new Error("Use only the letters I, V, X, L, C, D and M.");
  const val: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let n = 0;
  for (let i = 0; i < r.length; i++) n += val[r[i]] < (val[r[i + 1]] ?? 0) ? -val[r[i]] : val[r[i]];
  // Reject non-canonical forms like IIII or VX by round-tripping.
  if (toRoman(n) !== r) throw new Error(`“${r}” isn’t standard form. Did you mean ${toRoman(n)}?`);
  return n;
}

export default function RomanNumerals() {
  const [num, setNum] = useState("2026");
  const [rom, setRom] = useState("MMXXVI");
  const [err, setErr] = useState<{ side: "num" | "rom"; msg: string } | null>(null);

  const onNum = (v: string) => {
    setNum(v);
    try { setRom(toRoman(Number(v))); setErr(null); } catch (e) { setErr({ side: "num", msg: (e as Error).message }); }
  };
  const onRom = (v: string) => {
    setRom(v.toUpperCase());
    try { setNum(String(fromRoman(v))); setErr(null); } catch (e) { setErr({ side: "rom", msg: (e as Error).message }); }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <span className="label">Number</span>
          <div className="flex gap-2"><input inputMode="numeric" className="input h-16 font-mono text-3xl" value={num} onChange={(e) => onNum(e.target.value)} /><CopyButton value={num} iconOnly className="size-16" /></div>
          {err?.side === "num" && <p className="mt-2 text-sm text-danger">{err.msg}</p>}
        </div>
        <div className="card p-5">
          <span className="label">Roman numeral</span>
          <div className="flex gap-2"><input className="input h-16 font-serif text-3xl tracking-widest" value={rom} onChange={(e) => onRom(e.target.value)} /><CopyButton value={rom} iconOnly className="size-16" /></div>
          {err?.side === "rom" && <p className="mt-2 text-sm text-danger">{err.msg}</p>}
        </div>
      </div>
      <Panel title="Reference">
        <div className="grid grid-cols-4 gap-2 text-center sm:grid-cols-7">
          {[["I", 1], ["V", 5], ["X", 10], ["L", 50], ["C", 100], ["D", 500], ["M", 1000]].map(([s, v]) => (
            <div key={s} className="rounded-xl bg-surface-2/60 py-3"><p className="font-serif text-2xl">{s}</p><p className="font-mono text-xs text-muted">{v}</p></div>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">A smaller numeral before a larger one is subtracted: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900.</p>
      </Panel>
    </div>
  );
}
