"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Square } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { cn, localDate } from "@/lib/utils";
import { Panel, Segmented, Stat, Toggle } from "./shared";

// ---------------- Age ----------------
export function AgeCalc() {
  const [dob, setDob] = useState("2000-01-01");
  const [on, setOn] = useState<string | null>(null);
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => { const id = requestAnimationFrame(() => setToday(localDate())); return () => cancelAnimationFrame(id); }, []);
  const ref = on ?? today;

  const r = useMemo(() => {
    if (!ref || !dob) return null;
    const a = new Date(dob + "T00:00"), b = new Date(ref + "T00:00");
    if (isNaN(+a) || isNaN(+b) || b < a) return null;
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    const days = Math.round((+b - +a) / 864e5);
    let next = new Date(b.getFullYear(), a.getMonth(), a.getDate());
    if (next < b) next = new Date(b.getFullYear() + 1, a.getMonth(), a.getDate());
    const untilBday = Math.round((+next - +b) / 864e5);
    return { y, m, d, days, weeks: Math.floor(days / 7), months: y * 12 + m, hours: days * 24, untilBday, weekday: a.toLocaleDateString(undefined, { weekday: "long" }), turning: next.getFullYear() - a.getFullYear() };
  }, [dob, ref]);

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel title="Dates">
        <div className="space-y-3">
          <label className="block"><span className="label">Date of birth</span><input type="date" className="input" value={dob} onChange={(e) => setDob(e.target.value)} /></label>
          <label className="block"><span className="label">Age on</span><input type="date" className="input" value={ref ?? ""} onChange={(e) => setOn(e.target.value)} /></label>
          {on && <button className="btn-ghost h-8 text-xs" onClick={() => setOn(null)}>Reset to today</button>}
        </div>
      </Panel>
      {r ? (
        <div className="space-y-4">
          <div className="card p-6">
            <p className="text-sm text-muted">Age</p>
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl"><span className="font-mono">{r.y}</span> years <span className="font-mono">{r.m}</span> months <span className="font-mono">{r.d}</span> days</p>
            <p className="mt-2 text-sm text-muted">Born on a {r.weekday}. {r.untilBday === 0 ? "🎂 Happy birthday!" : `Turning ${r.turning} in ${r.untilBday} day${r.untilBday === 1 ? "" : "s"}.`}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Months" value={r.months.toLocaleString()} />
            <Stat label="Weeks" value={r.weeks.toLocaleString()} />
            <Stat label="Days" value={r.days.toLocaleString()} />
            <Stat label="Hours" value={r.hours.toLocaleString()} />
          </div>
        </div>
      ) : <div className="card grid place-items-center p-6 text-sm text-muted">{today ? "The “age on” date must be after the date of birth." : "…"}</div>}
    </div>
  );
}

// ---------------- Pomodoro ----------------
type Phase = "focus" | "short" | "long";
const PHASE_LABEL: Record<Phase, string> = { focus: "Focus", short: "Short break", long: "Long break" };

export function Pomodoro() {
  const [len, setLen] = useState<Record<Phase, number>>({ focus: 25, short: 5, long: 15 });
  const [phase, setPhase] = useState<Phase>("focus");
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [sound, setSound] = useState(true);
  const end = useRef(0);

  const chime = () => {
    if (!sound) return;
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(0.3, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.4); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.45); });
    setTimeout(() => ctx.close(), 1500);
  };
  const go = (p: Phase, mins = len[p]) => { setPhase(p); setLeft(mins * 60); setRunning(false); };
  const next = () => {
    if (phase === "focus") { const n = done + 1; setDone(n); go(n % 4 === 0 ? "long" : "short"); }
    else go("focus");
  };

  useEffect(() => {
    if (!running) return;
    end.current = Date.now() + left * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(t); chime(); next(); }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when running toggles
  }, [running]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  useEffect(() => { document.title = running ? `${mm}:${ss} · ${PHASE_LABEL[phase]}` : "Pomodoro Timer · DevyKit"; }, [mm, ss, running, phase]);
  useEffect(() => () => { document.title = "DevyKit"; }, []);
  const total = len[phase] * 60, pct = 1 - left / total;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center">
        <Segmented value={phase} onChange={(p) => go(p)} options={(["focus", "short", "long"] as Phase[]).map((p) => ({ value: p, label: PHASE_LABEL[p] }))} className="mx-auto" />
        <div className="relative mx-auto mt-6 grid size-60 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="45" className="fill-none stroke-surface-2" strokeWidth="5" /><circle cx="50" cy="50" r="45" className={cn("fill-none transition-[stroke-dashoffset] duration-300", phase === "focus" ? "stroke-accent" : "stroke-success")} strokeWidth="5" strokeLinecap="round" strokeDasharray={283} strokeDashoffset={283 * (1 - pct)} /></svg>
          <div><p className="font-mono text-6xl font-semibold tabular-nums tracking-tight">{mm}:{ss}</p><p className="text-sm text-muted">{PHASE_LABEL[phase]}</p></div>
        </div>
        <div className="mt-6 flex justify-center gap-2">
          <button className="btn-secondary size-12 px-0" onClick={() => go(phase)} aria-label="Reset"><RotateCcw className="size-5" /></button>
          <button className="btn-primary h-12 w-36 text-base" onClick={() => setRunning((r) => !r)}>{running ? <Pause className="size-5" /> : <Play className="size-5" />} {running ? "Pause" : "Start"}</button>
          <button className="btn-secondary size-12 px-0" onClick={next} aria-label="Skip"><SkipForward className="size-5" /></button>
        </div>
        <p className="mt-4 text-sm text-muted">{done} focus session{done === 1 ? "" : "s"} done today {"🍅".repeat(Math.min(done, 12))}</p>
      </div>
      <Panel title="Lengths (minutes)">
        <div className="grid grid-cols-3 gap-2">
          {(["focus", "short", "long"] as Phase[]).map((p) => <label key={p}><span className="label">{PHASE_LABEL[p]}</span><input type="number" min={1} max={180} className="input font-mono" value={len[p]} onChange={(e) => { const v = Math.max(1, Math.min(180, +e.target.value || 1)); setLen({ ...len, [p]: v }); if (p === phase && !running) setLeft(v * 60); }} /></label>)}
        </div>
        <div className="mt-3"><Toggle checked={sound} onChange={setSound} label="Chime when time is up" /></div>
      </Panel>
    </div>
  );
}

// ---------------- Typing test ----------------
const PASSAGES = [
  "The best way to get started is to quit talking and begin doing. Small steps every day add up to big results over time.",
  "Privacy is not about having something to hide. It is about being in control of what you share and who you share it with.",
  "A good tool gets out of your way. It does one job well, works fast, and never asks for more than it needs.",
  "Coffee in one hand and a keyboard under the other, she typed until the sun came up over the quiet city streets.",
  "Practice does not make perfect; practice makes permanent. Slow down, type accurately, and the speed will follow on its own.",
];

export function TypingTest() {
  const [pi, setPi] = useState(0);
  const [typed, setTyped] = useState("");
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [doneAt, setDoneAt] = useState<number | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const text = PASSAGES[pi];

  useEffect(() => { if (!t0 || doneAt) return; const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [t0, doneAt]);

  const elapsed = t0 ? ((doneAt ?? now) - t0) / 1000 : 0;
  const correct = [...typed].filter((c, i) => c === text[i]).length;
  const wpm = elapsed > 0.5 ? Math.round((correct / 5) / (elapsed / 60)) : 0;
  const acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
  const reset = (next = pi) => { setPi(next); setTyped(""); setT0(null); setDoneAt(null); setTimeout(() => input.current?.focus(), 0); };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Words per minute" value={wpm} />
        <Stat label="Accuracy" value={`${acc}%`} tone={acc >= 95 ? "good" : acc < 85 ? "bad" : undefined} />
        <Stat label="Time" value={`${elapsed.toFixed(1)}s`} />
      </div>
      <div className="card relative p-6" onClick={() => input.current?.focus()}>
        <p className="font-mono text-xl leading-relaxed tracking-wide">
          {[...text].map((c, i) => (
            <span key={i} className={cn(i < typed.length ? (typed[i] === c ? "text-success" : "rounded-sm bg-danger/20 text-danger") : "text-muted", i === typed.length && !doneAt && "border-l-2 border-accent")}>{c}</span>
          ))}
        </p>
        <textarea
          ref={input}
          className="absolute inset-0 resize-none opacity-0"
          value={typed}
          autoFocus
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Type the passage here"
          onPaste={(e) => e.preventDefault()}
          onChange={(e) => {
            if (doneAt) return;
            const v = e.target.value.slice(0, text.length);
            if (!t0 && v) { setT0(Date.now()); setNow(Date.now()); }
            setTyped(v);
            if (v.length === text.length) setDoneAt(Date.now());
          }}
        />
        {doneAt && <div className="mt-5 rounded-xl bg-accent-soft p-4 text-center"><p className="text-lg font-semibold">{wpm} WPM at {acc}% accuracy</p><p className="text-sm text-muted">{wpm >= 70 ? "Blazing fast!" : wpm >= 45 ? "Above average, nice." : wpm >= 30 ? "About average. Keep practising." : "Keep going, speed comes with practice."}</p></div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary h-9" onClick={() => reset()}><RotateCcw className="size-4" /> Restart</button>
        <button className="btn-ghost h-9" onClick={() => reset((pi + 1) % PASSAGES.length)}><SkipForward className="size-4" /> New passage</button>
        <p className="ml-auto self-center text-xs text-muted">Click the passage and start typing. The timer starts on your first key.</p>
      </div>
    </div>
  );
}

// ---------------- Text to speech ----------------
export function TextToSpeech() {
  const [text, setText] = useState("Hello! DevyKit can read any text aloud, right in your browser, using the voices already on your device.");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState<"idle" | "speaking" | "paused">("idle");
  const [word, setWord] = useState<[number, number] | null>(null);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(speechSynthesis.getVoices().sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)));
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => { speechSynthesis.removeEventListener("voiceschanged", load); speechSynthesis.cancel(); };
  }, [supported]);

  const speak = () => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.voiceURI === voice);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = rate; u.pitch = pitch;
    u.onboundary = (e) => { if (e.name === "word") setWord([e.charIndex, e.charIndex + (e.charLength || text.slice(e.charIndex).search(/\s|$/))]); };
    u.onend = u.onerror = () => { setState("idle"); setWord(null); };
    speechSynthesis.speak(u);
    setState("speaking");
  };

  if (!supported) return <p className="text-sm text-muted">Your browser doesn’t support speech synthesis.</p>;
  const langs = [...new Set(voices.map((v) => v.lang))];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title="Text" actions={<span className="text-xs text-muted">{text.length.toLocaleString()} chars</span>}>
        {state === "idle" ? (
          <textarea className="textarea h-72 font-sans text-[15px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} />
        ) : (
          <p className="h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2/50 p-3 text-[15px] leading-relaxed">
            {word ? <>{text.slice(0, word[0])}<mark className="rounded bg-accent/30 text-fg">{text.slice(word[0], word[1])}</mark>{text.slice(word[1])}</> : text}
          </p>
        )}
      </Panel>
      <div className="space-y-4">
        <Panel title="Voice">
          <div className="space-y-4">
            <select className="input" value={voice} onChange={(e) => setVoice(e.target.value)}>
              <option value="">System default</option>
              {langs.map((l) => <optgroup key={l} label={l}>{voices.filter((v) => v.lang === l).map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}{v.localService ? "" : " (online)"}</option>)}</optgroup>)}
            </select>
            <div><div className="flex justify-between"><span className="label">Speed</span><span className="font-mono text-xs">{rate.toFixed(1)}×</span></div><input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} className="w-full" /></div>
            <div><div className="flex justify-between"><span className="label">Pitch</span><span className="font-mono text-xs">{pitch.toFixed(1)}</span></div><input type="range" min={0.5} max={1.5} step={0.1} value={pitch} onChange={(e) => setPitch(+e.target.value)} className="w-full" /></div>
          </div>
        </Panel>
        <div className="grid grid-cols-2 gap-2">
          {state === "idle" ? <button className="btn-primary col-span-2 h-11" disabled={!text.trim()} onClick={speak}><Play className="size-4" /> Read aloud</button> : (
            <>
              <button className="btn-secondary h-11" onClick={() => { if (state === "paused") { speechSynthesis.resume(); setState("speaking"); } else { speechSynthesis.pause(); setState("paused"); } }}>{state === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />} {state === "paused" ? "Resume" : "Pause"}</button>
              <button className="btn-secondary h-11" onClick={() => { speechSynthesis.cancel(); setState("idle"); setWord(null); }}><Square className="size-4" /> Stop</button>
            </>
          )}
        </div>
        <p className="text-xs text-muted">Uses your device’s built-in voices. Voices marked “online” are provided by your browser maker and may send the text to their servers.</p>
      </div>
    </div>
  );
}

// ---------------- Keycode info ----------------
type KeyInfo = { key: string; code: string; keyCode: number; location: number; mods: string[] };
const LOC = ["Standard", "Left", "Right", "Numpad"];

export function KeycodeInfo() {
  const [k, setK] = useState<KeyInfo | null>(null);
  const [log, setLog] = useState<KeyInfo[]>([]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable]")) return;
      if (!(e.metaKey && ["r", "l", "w", "t"].includes(e.key))) e.preventDefault();
      const info = { key: e.key, code: e.code, keyCode: e.keyCode, location: e.location, mods: [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta"].filter(Boolean) as string[] };
      setK(info);
      setLog((l) => [info, ...l].slice(0, 12));
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const shown = k?.key === " " ? "Space" : k?.key;
  const snippet = k ? `if (event.key === ${JSON.stringify(k.key)}) {\n  // ${k.code}\n}` : "";

  return (
    <div className="space-y-4">
      <div className="card grid min-h-56 place-items-center p-6 text-center">
        {k ? (
          <div>
            <p className="text-6xl font-semibold tracking-tight">{shown}</p>
            {k.mods.length > 0 && <p className="mt-2 text-sm text-muted">with {k.mods.join(" + ")}</p>}
          </div>
        ) : <p className="text-lg text-muted">Press any key…</p>}
      </div>
      {k && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["event.key", JSON.stringify(k.key)], ["event.code", k.code], ["event.keyCode", String(k.keyCode)], ["event.location", `${k.location} · ${LOC[k.location]}`]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between rounded-xl border border-border bg-surface-2/50 px-4 py-3"><div><p className="font-mono text-[11px] text-muted">{l}</p><p className="font-mono text-lg font-semibold">{v}</p></div><CopyButton value={v} iconOnly /></div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Snippet" actions={<CopyButton value={snippet} iconOnly />}><pre className="font-mono text-[13px]">{snippet}</pre></Panel>
            <Panel title="History">
              <div className="flex flex-wrap gap-1.5">{log.map((x, i) => <span key={i} className="chip font-mono">{x.mods.length ? x.mods.join("+") + "+" : ""}{x.key === " " ? "Space" : x.key}</span>)}</div>
            </Panel>
          </div>
        </>
      )}
      <p className="text-xs text-muted">keyCode is deprecated but still common in older code; prefer event.key or event.code.</p>
    </div>
  );
}
