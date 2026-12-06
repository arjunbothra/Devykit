"use client";

import { useEffect, useRef, useState } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Segmented } from "./shared";
import { cn } from "@/lib/utils";

const fmt = (ms: number, cs = true) => {
  const t = Math.max(0, ms);
  const h = Math.floor(t / 3600000), m = Math.floor((t % 3600000) / 60000), s = Math.floor((t % 60000) / 1000), c = Math.floor((t % 1000) / 10);
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${cs ? `.${String(c).padStart(2, "0")}` : ""}`;
};

/** Ticks while `on`, returning Date.now(). Uses rAF so it’s smooth and pauses in hidden tabs. */
function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    let id = 0;
    const loop = () => { setNow(Date.now()); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [on]);
  return now;
}

function StopwatchView() {
  const [start, setStart] = useState<number | null>(null);
  const [acc, setAcc] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const now = useNow(start !== null);
  const elapsed = acc + (start !== null ? now - start : 0);

  const toggle = () => {
    if (start !== null) { setAcc(acc + Date.now() - start); setStart(null); } else setStart(Date.now());
  };
  const lapTimes = laps.map((l, i) => l - (laps[i - 1] ?? 0));
  const best = lapTimes.length > 1 ? Math.min(...lapTimes) : -1, worst = lapTimes.length > 1 ? Math.max(...lapTimes) : -1;

  return (
    <div className="space-y-6">
      <p className="text-center font-mono text-7xl font-light tabular-nums sm:text-8xl">{fmt(elapsed)}</p>
      <div className="flex justify-center gap-3">
        <button className="btn-secondary h-12 w-28" onClick={() => start !== null ? setLaps([...laps, elapsed]) : (setAcc(0), setLaps([]))} disabled={!elapsed}>
          {start !== null ? <><Flag className="size-4" /> Lap</> : <><RotateCcw className="size-4" /> Reset</>}
        </button>
        <button className={cn("btn h-12 w-28 text-white", start !== null ? "bg-rose-500 hover:bg-rose-600" : "bg-emerald-600 hover:bg-emerald-700")} onClick={toggle}>
          {start !== null ? <><Pause className="size-4" /> Stop</> : <><Play className="size-4" /> Start</>}
        </button>
      </div>
      {laps.length > 0 && (
        <ul className="card mx-auto max-w-md divide-y divide-border">
          {[...lapTimes].map((t, i) => ({ t, i })).reverse().map(({ t, i }) => (
            <li key={i} className={cn("flex justify-between px-4 py-2 font-mono text-sm", t === best && "text-success", t === worst && "text-danger")}>
              <span className="text-muted">Lap {i + 1}</span><span>{fmt(t)}</span><span className="text-muted">{fmt(laps[i])}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function beep() {
  try {
    const ac = new AudioContext();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.3);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + t);
      o.stop(ac.currentTime + t + 0.3);
    });
    setTimeout(() => ac.close(), 1500);
  } catch { /* audio unavailable */ }
}

function TimerView() {
  const [dur, setDur] = useState({ h: 0, m: 5, s: 0 });
  const total = (dur.h * 3600 + dur.m * 60 + dur.s) * 1000;
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const now = useNow(end !== null);
  const remaining = end !== null ? end - now : left ?? total;
  const fired = useRef(false);

  useEffect(() => {
    if (end !== null && remaining <= 0 && !fired.current) {
      fired.current = true;
      beep();
      const id = requestAnimationFrame(() => { setEnd(null); setLeft(0); });
      document.title = "⏰ Time’s up";
      return () => cancelAnimationFrame(id);
    }
  }, [remaining, end]);

  const startPause = () => {
    if (end !== null) { setLeft(end - Date.now()); setEnd(null); }
    else { fired.current = false; setEnd(Date.now() + (left && left > 0 ? left : total)); }
  };
  const reset = () => { setEnd(null); setLeft(null); fired.current = false; };
  const progress = total ? Math.max(0, remaining) / total : 0;
  const done = left === 0 && end === null;

  return (
    <div className="space-y-6">
      {end === null && left === null ? (
        <div className="flex items-end justify-center gap-2">
          {(["h", "m", "s"] as const).map((k) => (
            <label key={k} className="text-center">
              <input type="number" min={0} max={k === "h" ? 99 : 59} value={dur[k]} onChange={(e) => setDur({ ...dur, [k]: Math.max(0, Math.min(k === "h" ? 99 : 59, +e.target.value || 0)) })} className="w-24 rounded-2xl border border-border bg-surface py-3 text-center font-mono text-5xl outline-none focus:border-accent" />
              <span className="mt-1 block text-xs text-muted">{{ h: "hours", m: "minutes", s: "seconds" }[k]}</span>
            </label>
          ))}
        </div>
      ) : (
        <div className="relative mx-auto grid size-72 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="46" fill="none" stroke="var(--surface-2)" strokeWidth="4" />
            <circle cx="50" cy="50" r="46" fill="none" stroke={done ? "var(--danger)" : "var(--accent)"} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${progress * 289} 289`} />
          </svg>
          <p className={cn("font-mono text-5xl tabular-nums", done && "animate-pulse text-danger")}>{done ? "00:00" : fmt(remaining + 999, false)}</p>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {end === null && left === null && [1, 3, 5, 10, 15, 25, 30].map((m) => <button key={m} onClick={() => setDur({ h: 0, m, s: 0 })} className="chip hover:text-fg">{m} min</button>)}
      </div>
      <div className="flex justify-center gap-3">
        <button className="btn-secondary h-12 w-28" onClick={reset} disabled={end === null && left === null}><RotateCcw className="size-4" /> Reset</button>
        <button className={cn("btn h-12 w-28 text-white", end !== null ? "bg-amber-500 hover:bg-amber-600" : "bg-emerald-600 hover:bg-emerald-700")} onClick={startPause} disabled={!total || done}>
          {end !== null ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> {left ? "Resume" : "Start"}</>}
        </button>
      </div>
    </div>
  );
}

export default function Stopwatch() {
  const [mode, setMode] = useState<"stopwatch" | "timer">("stopwatch");
  return (
    <div className="card space-y-8 p-6 sm:p-10">
      <div className="flex justify-center"><Segmented value={mode} onChange={setMode} options={[{ value: "stopwatch", label: "Stopwatch" }, { value: "timer", label: "Timer" }]} /></div>
      {mode === "stopwatch" ? <StopwatchView /> : <TimerView />}
    </div>
  );
}
