"use client";

import { useState } from "react";
import { Dices, Shuffle } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle } from "./shared";

/** Unbiased random integer in [0, max). */
function randInt(max: number) {
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Mode = "list" | "number" | "dice" | "coin";
const PIPS = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export default function RandomPicker() {
  const [mode, setMode] = useState<Mode>("list");
  const [list, setList] = useState("Ada\nGrace\nLinus\nMargaret\nAlan\nKatherine");
  const [pickCount, setPickCount] = useState(1);
  const [unique, setUnique] = useState(true);
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [dice, setDice] = useState(2);
  const [result, setResult] = useState<string[]>([]);
  const [rolling, setRolling] = useState(false);

  const items = list.split("\n").map((s) => s.trim()).filter(Boolean);

  const go = () => {
    setRolling(true);
    setTimeout(() => setRolling(false), 350);
    if (mode === "list") {
      if (!items.length) return setResult([]);
      setResult(unique ? shuffle(items).slice(0, Math.min(pickCount, items.length)) : Array.from({ length: pickCount }, () => items[randInt(items.length)]));
    } else if (mode === "number") {
      const lo = Math.min(min, max), hi = Math.max(min, max);
      const span = hi - lo + 1;
      if (unique && pickCount <= span && span <= 100000) {
        const seen = new Set<number>();
        while (seen.size < pickCount) seen.add(lo + randInt(span));
        setResult([...seen].map(String));
      } else setResult(Array.from({ length: pickCount }, () => String(lo + randInt(span))));
    } else if (mode === "dice") setResult(Array.from({ length: dice }, () => String(randInt(6) + 1)));
    else setResult([randInt(2) ? "Heads" : "Tails"]);
  };

  const total = mode === "dice" ? result.reduce((s, r) => s + +r, 0) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <Panel title="Setup" actions={<Segmented value={mode} onChange={(m) => { setMode(m); setResult([]); }} options={[{ value: "list", label: "List" }, { value: "number", label: "Number" }, { value: "dice", label: "Dice" }, { value: "coin", label: "Coin" }]} />}>
        <div className="space-y-4">
          {mode === "list" && (
            <>
              <label className="block">
                <span className="label">One entry per line · {items.length} entries</span>
                <textarea className="textarea h-52 resize-none font-sans text-sm" value={list} onChange={(e) => setList(e.target.value)} />
              </label>
              <button className="btn-ghost text-xs" onClick={() => setList(shuffle(items).join("\n"))}><Shuffle className="size-3.5" /> Shuffle list</button>
            </>
          )}
          {mode === "number" && (
            <div className="flex gap-3">
              <label className="flex-1"><span className="label">Min</span><input type="number" className="input font-mono" value={min} onChange={(e) => setMin(Math.trunc(+e.target.value))} /></label>
              <label className="flex-1"><span className="label">Max</span><input type="number" className="input font-mono" value={max} onChange={(e) => setMax(Math.trunc(+e.target.value))} /></label>
            </div>
          )}
          {(mode === "list" || mode === "number") && (
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-sm">Pick <input type="number" min={1} max={100} className="input h-8 w-16 font-mono" value={pickCount} onChange={(e) => setPickCount(Math.max(1, Math.min(100, +e.target.value || 1)))} /></label>
              <div className="w-40"><Toggle checked={unique} onChange={setUnique} label="No repeats" /></div>
            </div>
          )}
          {mode === "dice" && (
            <div>
              <div className="flex justify-between"><span className="label">Number of dice</span><span className="font-mono text-xs">{dice}</span></div>
              <input type="range" min={1} max={10} value={dice} onChange={(e) => setDice(+e.target.value)} className="w-full" />
            </div>
          )}
          {mode === "coin" && <p className="text-sm text-muted">A fair 50/50 flip, using your browser’s secure random generator.</p>}
          <button className="btn-primary h-11 w-full text-[15px]" onClick={go}>
            <Dices className="size-4" /> {mode === "coin" ? "Flip" : mode === "dice" ? "Roll" : "Pick"}
          </button>
        </div>
      </Panel>
      <Panel title="Result" actions={result.length ? <CopyButton value={result.join("\n")} iconOnly /> : null}>
        <div className={`grid min-h-64 place-items-center transition ${rolling ? "scale-95 opacity-40" : ""}`}>
          {!result.length ? (
            <p className="text-sm text-muted">Your result will appear here.</p>
          ) : mode === "dice" ? (
            <div className="text-center">
              <p className="text-6xl leading-none tracking-widest">{result.map((r) => PIPS[+r - 1]).join("")}</p>
              <p className="mt-4 font-mono text-sm text-muted">{result.join(" + ")} = <span className="text-2xl font-semibold text-fg">{total}</span></p>
            </div>
          ) : result.length === 1 ? (
            <p className="break-all text-center text-5xl font-semibold tracking-tight">{result[0]}</p>
          ) : (
            <ol className="w-full space-y-1.5">
              {result.map((r, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-3 py-2">
                  <span className="w-6 font-mono text-xs text-muted">{i + 1}</span>
                  <span className="font-medium">{r}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Panel>
    </div>
  );
}
