"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Mic, Minus, Pause, Play, Plus, Square, Trash2 } from "lucide-react";
import { downloadBlob } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ErrorNote, Panel, Segmented } from "./shared";

// ---------------- Metronome ----------------
export function Metronome() {
  const [bpm, setBpm] = useState(100);
  const [beats, setBeats] = useState(4);
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const engine = useRef<{ ctx: AudioContext; timer: number; next: number; n: number } | null>(null);
  const bpmRef = useRef(bpm);
  const beatsRef = useRef(beats);
  const taps = useRef<number[]>([]);
  useEffect(() => { bpmRef.current = bpm; beatsRef.current = beats; }, [bpm, beats]);

  const stop = () => { if (engine.current) { clearInterval(engine.current.timer); engine.current.ctx.close(); engine.current = null; } setOn(false); setBeat(-1); };
  useEffect(() => () => { if (engine.current) { clearInterval(engine.current.timer); engine.current.ctx.close(); } }, []);

  const start = () => {
    const ctx = new AudioContext();
    const e = { ctx, timer: 0, next: ctx.currentTime + 0.05, n: 0 };
    // Look-ahead scheduler: precise timing from the audio clock, not setInterval.
    e.timer = window.setInterval(() => {
      while (e.next < ctx.currentTime + 0.12) {
        const accent = e.n % beatsRef.current === 0;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = accent ? 1500 : 1000;
        g.gain.setValueAtTime(accent ? 0.9 : 0.5, e.next);
        g.gain.exponentialRampToValueAtTime(0.001, e.next + 0.05);
        o.connect(g).connect(ctx.destination);
        o.start(e.next); o.stop(e.next + 0.06);
        const which = e.n % beatsRef.current;
        setTimeout(() => setBeat(which), Math.max(0, (e.next - ctx.currentTime) * 1000));
        e.next += 60 / bpmRef.current;
        e.n++;
      }
    }, 25);
    engine.current = e;
    setOn(true);
  };

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now].slice(-6);
    if (taps.current.length >= 2) {
      const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]);
      setBpm(Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)));
    }
  };
  const tempo = bpm < 60 ? "Largo" : bpm < 76 ? "Adagio" : bpm < 108 ? "Andante" : bpm < 120 ? "Moderato" : bpm < 168 ? "Allegro" : "Presto";

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center">
        <div className="mb-5 flex justify-center gap-2">
          {Array.from({ length: beats }, (_, i) => <span key={i} className={cn("size-4 rounded-full bg-surface-2 transition", beat === i && (i === 0 ? "scale-125 bg-accent" : "scale-110 bg-fg"))} />)}
        </div>
        <p className="font-mono text-7xl font-semibold tabular-nums tracking-tight">{bpm}</p>
        <p className="text-sm text-muted">BPM · {tempo}</p>
        <div className="mt-5 flex items-center gap-3">
          <button className="btn-secondary size-10 px-0" onClick={() => setBpm((b) => Math.max(30, b - 1))} aria-label="Slower"><Minus className="size-4" /></button>
          <input type="range" min={30} max={260} value={bpm} onChange={(e) => setBpm(+e.target.value)} className="flex-1" aria-label="Tempo" />
          <button className="btn-secondary size-10 px-0" onClick={() => setBpm((b) => Math.min(260, b + 1))} aria-label="Faster"><Plus className="size-4" /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="btn-primary h-12 text-base" onClick={on ? stop : start}>{on ? <Pause className="size-5" /> : <Play className="size-5" />} {on ? "Stop" : "Start"}</button>
          <button className="btn-secondary h-12 text-base" onClick={tap}>Tap tempo</button>
        </div>
      </div>
      <Panel title="Beats per bar"><Segmented value={String(beats)} onChange={(v) => setBeats(+v)} options={["2", "3", "4", "5", "6", "7"].map((x) => ({ value: x, label: `${x}/4` }))} /></Panel>
    </div>
  );
}

// ---------------- Tone generator ----------------
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const noteOf = (f: number) => { const n = Math.round(12 * Math.log2(f / 440)) + 57; return `${NOTES[((n % 12) + 12) % 12]}${Math.floor(n / 12)}`; };

export function ToneGenerator() {
  const [freq, setFreq] = useState(440);
  const [wave, setWave] = useState<OscillatorType>("sine");
  const [vol, setVol] = useState(30);
  const [on, setOn] = useState(false);
  const node = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null);

  useEffect(() => { const n = node.current; if (n) n.osc.frequency.setTargetAtTime(freq, n.ctx.currentTime, 0.01); }, [freq]);
  useEffect(() => { const n = node.current; if (n) n.osc.type = wave; }, [wave]);
  useEffect(() => { const n = node.current; if (n) n.gain.gain.setTargetAtTime(vol / 100, n.ctx.currentTime, 0.02); }, [vol]);
  useEffect(() => () => { node.current?.ctx.close(); }, []);

  const toggle = () => {
    if (node.current) {
      const n = node.current;
      n.gain.gain.setTargetAtTime(0, n.ctx.currentTime, 0.02);
      setTimeout(() => n.ctx.close(), 120);
      node.current = null; setOn(false); return;
    }
    const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = wave; osc.frequency.value = freq; gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination); osc.start();
    gain.gain.setTargetAtTime(vol / 100, ctx.currentTime, 0.02);
    node.current = { ctx, osc, gain }; setOn(true);
  };
  // Log slider: 20 Hz – 20 kHz feels even across the range.
  const toSlider = (f: number) => Math.log10(f / 20) / 3, fromSlider = (s: number) => Math.round(20 * 10 ** (s * 3));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="card p-6 text-center">
        <p className="font-mono text-6xl font-semibold tabular-nums tracking-tight">{freq.toLocaleString()}<span className="text-2xl text-muted"> Hz</span></p>
        <p className="text-sm text-muted">Nearest note {noteOf(freq)}</p>
        <input type="range" min={0} max={1} step={0.001} value={toSlider(freq)} onChange={(e) => setFreq(fromSlider(+e.target.value))} className="mt-5 w-full" aria-label="Frequency" />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-muted"><span>20 Hz</span><span>200</span><span>2k</span><span>20 kHz</span></div>
        <button className="btn-primary mt-5 h-12 w-full text-base" onClick={toggle}>{on ? <Square className="size-5" /> : <Play className="size-5" />} {on ? "Stop" : "Play tone"}</button>
      </div>
      <Panel title="Settings">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input type="number" min={20} max={20000} className="input h-9 w-28 font-mono" value={freq} onChange={(e) => setFreq(Math.max(20, Math.min(20000, +e.target.value || 20)))} aria-label="Frequency in hertz" />
            {[60, 100, 256, 432, 440, 528, 1000, 10000].map((f) => <button key={f} className={cn("chip hover:text-fg", freq === f && "border-accent text-accent")} onClick={() => setFreq(f)}>{f >= 1000 ? `${f / 1000}k` : f}</button>)}
          </div>
          <Segmented value={wave} onChange={setWave} options={[{ value: "sine", label: "Sine" }, { value: "square", label: "Square" }, { value: "triangle", label: "Triangle" }, { value: "sawtooth", label: "Sawtooth" }]} />
          <div><div className="flex justify-between"><span className="label">Volume</span><span className="font-mono text-xs">{vol}%</span></div><input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(+e.target.value)} className="w-full" /></div>
          <p className="text-xs text-muted">Start quietly. High frequencies and square waves can be harsh, especially on headphones.</p>
        </div>
      </Panel>
    </div>
  );
}

// ---------------- Voice recorder ----------------
type Take = { id: number; url: string; blob: Blob; secs: number; at: string };

export function VoiceRecorder() {
  const [rec, setRec] = useState<{ mr: MediaRecorder; stream: MediaStream; t0: number } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const [error, setError] = useState("");
  const [level, setLevel] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (!rec) return;
    const t = setInterval(() => setElapsed((performance.now() - rec.t0) / 1000), 200);
    return () => clearInterval(t);
  }, [rec]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const t0 = performance.now();
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        setTakes((t) => [{ id: Date.now(), url: URL.createObjectURL(blob), blob, secs: (performance.now() - t0) / 1000, at: new Date().toLocaleTimeString() }, ...t]);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      // Live input level meter
      const ac = new AudioContext(), an = ac.createAnalyser();
      ac.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setLevel(m / 128); if (stream.active) raf.current = requestAnimationFrame(tick); else { ac.close(); setLevel(0); } };
      tick();
      mr.start();
      setElapsed(0);
      setRec({ mr, stream, t0 });
    } catch {
      setError("Microphone access was blocked. Allow it in your browser’s address bar, then try again.");
    }
  };
  const stop = () => { rec?.mr.stop(); setRec(null); };
  const ext = (b: Blob) => (b.type.includes("mp4") ? "m4a" : b.type.includes("ogg") ? "ogg" : "webm");
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center">
        <button onClick={rec ? stop : start} className={cn("mx-auto grid size-24 place-items-center rounded-full text-white shadow-lg transition active:scale-95", rec ? "bg-danger" : "bg-accent")} aria-label={rec ? "Stop recording" : "Start recording"}>
          {rec ? <Square className="size-8" fill="currentColor" /> : <Mic className="size-9" />}
        </button>
        <p className="mt-4 font-mono text-3xl tabular-nums">{fmt(rec ? elapsed : 0)}</p>
        <div className="mx-auto mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-success transition-[width] duration-75" style={{ width: `${Math.min(100, level * 140)}%` }} /></div>
        <p className="mt-2 text-xs text-muted">{rec ? "Recording… tap to stop" : "Tap to record. Audio stays on this device."}</p>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {takes.length > 0 && (
        <Panel title={`Recordings (${takes.length})`}>
          <ul className="space-y-3">
            {takes.map((t, i) => (
              <li key={t.id} className="rounded-xl bg-surface-2/50 p-3">
                <div className="mb-2 flex items-center gap-2 text-sm"><span className="font-medium">Take {takes.length - i}</span><span className="text-xs text-muted">{t.at} · {fmt(t.secs)}</span>
                  <button className="btn-ghost ml-auto h-7 text-xs" onClick={() => downloadBlob(t.blob, `recording-${takes.length - i}.${ext(t.blob)}`)}><Download className="size-3.5" /> Save</button>
                  <button className="btn-ghost size-7 px-0" onClick={() => { URL.revokeObjectURL(t.url); setTakes((x) => x.filter((y) => y.id !== t.id)); }} aria-label="Delete"><Trash2 className="size-3.5" /></button>
                </div>
                <audio controls src={t.url} className="w-full" />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Recordings disappear when you leave the page. Save the ones you want to keep.</p>
        </Panel>
      )}
    </div>
  );
}
