"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Timer as TimerIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESETS = [
  { label: "25 / 5", focus: 25, rest: 5 },
  { label: "50 / 10", focus: 50, rest: 10 },
];

function chime() {
  try {
    const ac = new AudioContext();
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = [660, 880, 990][i];
      g.gain.setValueAtTime(0.2, ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.4);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + t);
      o.stop(ac.currentTime + t + 0.4);
    });
    setTimeout(() => ac.close(), 1500);
  } catch { /* audio unavailable */ }
}

/** Pomodoro study timer that lives in the reader toolbar. */
export function StudyTimer() {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState(0);
  const [phase, setPhase] = useState<"focus" | "rest">("focus");
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(PRESETS[0].focus * 60_000);
  const [now, setNow] = useState(() => Date.now());
  const [sessions, setSessions] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const total = (phase === "focus" ? PRESETS[preset].focus : PRESETS[preset].rest) * 60_000;
  const remaining = endAt ? Math.max(0, endAt - now) : left;

  useEffect(() => {
    if (!endAt) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [endAt]);

  useEffect(() => {
    if (!endAt || remaining > 0) return;
    chime();
    const next = phase === "focus" ? "rest" : "focus";
    const id = requestAnimationFrame(() => {
      if (phase === "focus") setSessions((s) => s + 1);
      setPhase(next);
      const ms = (next === "focus" ? PRESETS[preset].focus : PRESETS[preset].rest) * 60_000;
      setLeft(ms);
      setEndAt(Date.now() + ms);
    });
    return () => cancelAnimationFrame(id);
  }, [remaining, endAt, phase, preset]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const running = !!endAt;
  const toggle = () => {
    if (running) { setLeft(endAt! - Date.now()); setEndAt(null); }
    else { setNow(Date.now()); setEndAt(Date.now() + left); }
  };
  const reset = (p = preset, ph: "focus" | "rest" = "focus") => {
    setEndAt(null);
    setPhase(ph);
    setLeft((ph === "focus" ? PRESETS[p].focus : PRESETS[p].rest) * 60_000);
  };
  const mm = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn("btn h-8 gap-1.5 px-2.5 font-mono text-xs", running ? (phase === "focus" ? "bg-accent-soft text-accent" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400") : "btn-ghost")}
        title="Study timer"
      >
        <TimerIcon className="size-4" /> {running || remaining !== total ? `${mm}:${ss}` : "Focus"}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-30 w-64 rounded-2xl border border-border bg-surface p-4 shadow-xl">
          <p className="text-center text-xs font-medium uppercase tracking-wider text-muted">{phase === "focus" ? "Focus" : "Break"}</p>
          <p className="my-1 text-center font-mono text-5xl font-light tabular-nums">{mm}:{ss}</p>
          <div className="mx-auto mb-3 h-1 overflow-hidden rounded-full bg-surface-2">
            <div className={cn("h-full transition-[width]", phase === "focus" ? "bg-accent" : "bg-emerald-500")} style={{ width: `${(1 - remaining / total) * 100}%` }} />
          </div>
          <div className="flex justify-center gap-2">
            <button className="btn-secondary h-9 px-3" onClick={() => reset()} aria-label="Reset timer"><RotateCcw className="size-4" /></button>
            <button className="btn-primary h-9 w-24" onClick={toggle}>{running ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> Start</>}</button>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
            <div className="flex gap-1">
              {PRESETS.map((pr, i) => (
                <button key={pr.label} onClick={() => { setPreset(i); reset(i); }} className={cn("rounded-md px-2 py-1", preset === i ? "bg-surface-2 text-fg" : "hover:text-fg")}>{pr.label}</button>
              ))}
            </div>
            <span>{sessions} done</span>
          </div>
        </div>
      )}
    </div>
  );
}
