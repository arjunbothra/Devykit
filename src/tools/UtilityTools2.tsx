"use client";

import { useEffect, useState } from "react";
import { Delete, Plus, Trash2 } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";
import { Panel, Segmented, Stat, Toggle } from "./shared";

// ---------------- Scientific calculator ----------------
/** Small recursive-descent evaluator: + - * / ^ %, parentheses, functions, constants, implicit multiply. No eval(). */
function evaluate(src: string, deg: boolean, ans: number): number {
  const s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/\s+/g, "");
  let i = 0;
  const peek = () => s[i];
  const toRad = (x: number) => (deg ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (deg ? (x * 180) / Math.PI : x);
  const fact = (n: number) => { if (n < 0 || !Number.isInteger(n)) throw new Error("Factorial needs a whole number"); if (n > 170) return Infinity; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
  const FN: Record<string, (x: number) => number> = {
    sin: (x) => Math.sin(toRad(x)), cos: (x) => Math.cos(toRad(x)), tan: (x) => Math.tan(toRad(x)),
    asin: (x) => fromRad(Math.asin(x)), acos: (x) => fromRad(Math.acos(x)), atan: (x) => fromRad(Math.atan(x)),
    sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log10, abs: Math.abs, exp: Math.exp,
  };
  const CONST: Record<string, number> = { pi: Math.PI, e: Math.E, ans };

  function expr(): number { let v = term(); while (peek() === "+" || peek() === "-") { const op = s[i++]; const r = term(); v = op === "+" ? v + r : v - r; } return v; }
  function term(): number {
    let v = power();
    for (;;) {
      const c = peek();
      if (c === "*" || c === "/") { i++; const r = power(); v = c === "*" ? v * r : v / r; }
      else if (c && (/[\d.(a-zπ√]/.test(c))) v *= power(); // implicit multiply: 2pi, 3(4)
      else return v;
    }
  }
  function power(): number { const b = unary(); if (peek() === "^") { i++; return b ** power(); } return b; }
  function unary(): number { if (peek() === "-") { i++; return -unary(); } if (peek() === "+") { i++; return unary(); } return postfix(); }
  function postfix(): number {
    let v = atom();
    for (;;) {
      if (peek() === "!") { i++; v = fact(v); }
      else if (peek() === "%") { i++; v = v / 100; }
      else return v;
    }
  }
  function atom(): number {
    const c = peek();
    if (c === "(") { i++; const v = expr(); if (peek() === ")") i++; return v; }
    const n = s.slice(i).match(/^\d*\.?\d+(e[+-]?\d+)?/i);
    if (n) { i += n[0].length; return parseFloat(n[0]); }
    const id = s.slice(i).match(/^[a-z]+/i);
    if (id) {
      const name = id[0].toLowerCase(); i += id[0].length;
      if (name in FN) { const arg = peek() === "(" ? atom() : postfix(); return FN[name](arg); }
      if (name in CONST) return CONST[name];
      throw new Error(`Unknown “${name}”`);
    }
    throw new Error(c ? `Unexpected “${c}”` : "Incomplete expression");
  }
  const v = expr();
  if (i < s.length) throw new Error(`Unexpected “${s[i]}”`);
  return v;
}

const fmtNum = (n: number) => (!isFinite(n) ? String(n) : Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-9 && n !== 0) ? n.toExponential(8) : String(+n.toPrecision(14)));

const KEYS: [string, string?][] = [
  ["sin("], ["cos("], ["tan("], ["("], [")"], ["C"],
  ["asin("], ["acos("], ["atan("], ["7"], ["8"], ["9"],
  ["ln("], ["log("], ["√("], ["4"], ["5"], ["6"],
  ["^"], ["!"], ["%"], ["1"], ["2"], ["3"],
  ["π"], ["e"], ["ans"], ["0"], ["."], ["⌫"],
];

export function ScientificCalc() {
  const [expr, setExpr] = useState("");
  const [deg, setDeg] = useState(true);
  const [ans, setAns] = useState(0);
  const [history, setHistory] = useState<{ e: string; r: string }[]>([]);

  let preview = "", err = "";
  if (expr.trim()) { try { preview = fmtNum(evaluate(expr, deg, ans)); } catch (e) { err = (e as Error).message; } }

  const press = (k: string) => {
    if (k === "C") return setExpr("");
    if (k === "⌫") return setExpr((x) => x.slice(0, -1));
    setExpr((x) => x + k);
  };
  const equals = () => {
    if (!preview) return;
    setHistory((h) => [{ e: expr, r: preview }, ...h].slice(0, 20));
    setAns(+preview);
    setExpr(preview);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <Panel title={<Segmented value={deg ? "deg" : "rad"} onChange={(v) => setDeg(v === "deg")} options={[{ value: "deg", label: "DEG" }, { value: "rad", label: "RAD" }]} />}>
        <div className="mb-3 rounded-xl bg-surface-2/60 p-4 text-right">
          <input
            className="w-full bg-transparent text-right font-mono text-lg text-muted outline-none"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") equals(); if (e.key === "Escape") setExpr(""); }}
            placeholder="Type or tap, e.g. 2sin(30)+√16"
            aria-label="Expression"
          />
          <p className={cn("mt-1 truncate font-mono text-3xl font-semibold tracking-tight", err && "text-base font-normal text-danger")}>{err || preview || "0"}</p>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {KEYS.map(([k]) => (
            <button key={k} onClick={() => press(k)} className={cn("h-11 rounded-xl text-sm transition active:scale-95", /^[\d.]$/.test(k) ? "bg-surface-2 font-semibold" : k === "C" ? "bg-danger/15 text-danger" : "bg-surface-2/50 text-muted hover:text-fg")}>
              {k === "⌫" ? <Delete className="mx-auto size-4" /> : k.replace("(", "")}
            </button>
          ))}
          {["+", "-", "×", "÷"].map((k) => <button key={k} onClick={() => press(k)} className="h-11 rounded-xl bg-accent-soft text-lg text-accent">{k}</button>)}
          <button onClick={equals} className="btn-primary col-span-2 h-11 text-lg">=</button>
        </div>
      </Panel>
      <Panel title="History" actions={history.length ? <button className="btn-ghost h-8 text-xs" onClick={() => setHistory([])}>Clear</button> : undefined}>
        {!history.length ? <p className="text-sm text-muted">Results you calculate show up here. Press Enter to calculate.</p> : (
          <ul className="space-y-1">
            {history.map((h, i) => (
              <li key={i}><button className="w-full rounded-lg px-2 py-1.5 text-right hover:bg-surface-2/60" onClick={() => setExpr(h.e)}><p className="truncate font-mono text-xs text-muted">{h.e}</p><p className="font-mono font-medium">{h.r}</p></button></li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ---------------- GPA ----------------
const SCALE4: Record<string, number> = { "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0 };
type Course = { id: number; name: string; credits: number; grade: string };

export function GpaCalc() {
  const [scale, setScale] = useState<"4" | "10">("4");
  const [courses, setCourses] = useState<Course[]>([
    { id: 1, name: "Mathematics", credits: 4, grade: "A" },
    { id: 2, name: "Physics", credits: 3, grade: "B+" },
    { id: 3, name: "English", credits: 2, grade: "A-" },
  ]);
  const [prevGpa, setPrevGpa] = useState("");
  const [prevCredits, setPrevCredits] = useState("");

  const point = (g: string) => (scale === "4" ? SCALE4[g] ?? 0 : Math.max(0, Math.min(10, +g || 0)));
  const credits = courses.reduce((s, c) => s + (c.credits || 0), 0);
  const gpa = credits ? courses.reduce((s, c) => s + point(c.grade) * (c.credits || 0), 0) / credits : 0;
  const pc = +prevCredits || 0, pg = +prevGpa || 0;
  const cumulative = pc + credits ? (pg * pc + gpa * credits) / (pc + credits) : 0;
  const max = scale === "4" ? 4 : 10;

  const upd = (id: number, patch: Partial<Course>) => setCourses((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title="Courses" actions={<Segmented value={scale} onChange={(v) => { setScale(v); setCourses((cs) => cs.map((c) => ({ ...c, grade: v === "4" ? "A" : "9" }))); }} options={[{ value: "4", label: "4.0 scale" }, { value: "10", label: "10-point" }]} />}>
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_80px_100px_32px] gap-2 px-1 text-xs text-muted"><span>Course</span><span>Credits</span><span>Grade</span><span /></div>
          {courses.map((c) => (
            <div key={c.id} className="grid grid-cols-[1fr_80px_100px_32px] gap-2">
              <input className="input" value={c.name} onChange={(e) => upd(c.id, { name: e.target.value })} placeholder="Course name" />
              <input type="number" min={0} step={0.5} className="input font-mono" value={c.credits} onChange={(e) => upd(c.id, { credits: +e.target.value })} />
              {scale === "4" ? (
                <select className="input" value={c.grade} onChange={(e) => upd(c.id, { grade: e.target.value })}>{Object.keys(SCALE4).map((g) => <option key={g}>{g}</option>)}</select>
              ) : (
                <input type="number" min={0} max={10} className="input font-mono" value={c.grade} onChange={(e) => upd(c.id, { grade: e.target.value })} />
              )}
              <button className="btn-ghost size-9 px-0" onClick={() => setCourses((cs) => cs.filter((x) => x.id !== c.id))} aria-label="Remove course"><Trash2 className="size-4" /></button>
            </div>
          ))}
          <button className="btn-secondary h-9" onClick={() => setCourses((cs) => [...cs, { id: Date.now(), name: "", credits: 3, grade: scale === "4" ? "A" : "9" }])}><Plus className="size-4" /> Add course</button>
        </div>
      </Panel>
      <div className="space-y-4">
        <div className="card p-5 text-center">
          <p className="text-sm text-muted">Term GPA</p>
          <p className="font-mono text-5xl font-semibold tracking-tight">{gpa.toFixed(2)}</p>
          <div className="mx-auto mt-3 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent" style={{ width: `${(gpa / max) * 100}%` }} /></div>
          <p className="mt-2 text-xs text-muted">{credits} credits · out of {max.toFixed(1)}</p>
        </div>
        <Panel title="Cumulative (optional)">
          <div className="grid grid-cols-2 gap-2">
            <label><span className="label">Previous GPA</span><input type="number" className="input font-mono" value={prevGpa} onChange={(e) => setPrevGpa(e.target.value)} /></label>
            <label><span className="label">Credits so far</span><input type="number" className="input font-mono" value={prevCredits} onChange={(e) => setPrevCredits(e.target.value)} /></label>
          </div>
          {pc > 0 && <div className="mt-3"><Stat label="New cumulative GPA" value={cumulative.toFixed(2)} /></div>}
        </Panel>
      </div>
    </div>
  );
}

// ---------------- Countdown ----------------
function useNow(ms = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const r = requestAnimationFrame(() => setNow(Date.now()));
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => { cancelAnimationFrame(r); clearInterval(t); };
  }, [ms]);
  return now;
}

const nextNewYear = () => `${new Date().getFullYear() + 1}-01-01T00:00`;

export function Countdown() {
  const [title, setTitle] = useState("New Year");
  const [target, setTarget] = useState<string | null>(null);
  const [showSeconds, setShowSeconds] = useState(true);
  const now = useNow();
  const tgt = target ?? (now !== null ? nextNewYear() : "");
  const diff = now !== null && tgt ? new Date(tgt).getTime() - now : 0;
  const past = diff < 0;
  const a = Math.abs(diff);
  const parts = [
    { l: "days", v: Math.floor(a / 864e5) },
    { l: "hours", v: Math.floor(a / 36e5) % 24 },
    { l: "minutes", v: Math.floor(a / 6e4) % 60 },
    ...(showSeconds ? [{ l: "seconds", v: Math.floor(a / 1e3) % 60 }] : []),
  ];
  const share = tgt ? `${title}: ${new Date(tgt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}` : "";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="card grid min-h-80 place-items-center p-6 text-center">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted">{past ? "Since" : "Until"} {title || "your event"}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {parts.map((p) => (
              <div key={p.l} className="min-w-20 rounded-2xl bg-surface-2/60 px-4 py-3">
                <p className="font-mono text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">{now === null ? "–" : String(p.v).padStart(2, "0")}</p>
                <p className="mt-1 text-xs text-muted">{p.l}</p>
              </div>
            ))}
          </div>
          {tgt && <p className="mt-5 text-sm text-muted">{new Date(tgt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}</p>}
        </div>
      </div>
      <Panel title="Event">
        <div className="space-y-3">
          <label className="block"><span className="label">Name</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="block"><span className="label">Date and time</span><input type="datetime-local" className="input" value={tgt} onChange={(e) => setTarget(e.target.value)} /></label>
          <Toggle checked={showSeconds} onChange={setShowSeconds} label="Show seconds" />
          <div className="flex flex-wrap gap-1.5">
            {[["Tomorrow", 1], ["1 week", 7], ["30 days", 30], ["100 days", 100]].map(([l, d]) => (
              <button key={l} className="chip hover:text-fg" onClick={() => { const t = new Date(Date.now() + (d as number) * 864e5); t.setSeconds(0, 0); setTarget(new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)); }}>{l}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1"><span className="min-w-0 flex-1 truncate text-xs text-muted">{share}</span><CopyButton value={share} iconOnly /></div>
        </div>
      </Panel>
    </div>
  );
}
