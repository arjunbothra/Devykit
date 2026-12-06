"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownUp, Play, Square } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

const MAP: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...",
  ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.", $: "...-..-", "@": ".--.-.",
};
const REV = Object.fromEntries(Object.entries(MAP).map(([k, v]) => [v, k]));

const toMorse = (t: string) =>
  t.toUpperCase().trim().split(/\s+/).map((w) => [...w].map((c) => MAP[c] ?? "").filter(Boolean).join(" ")).filter(Boolean).join(" / ");
const fromMorse = (m: string) =>
  m.trim().split(/\s*\/\s*|\s{3,}/).map((w) => w.split(/\s+/).map((c) => REV[c.replace(/[–—_]/g, "-").replace(/[·•]/g, ".")] ?? (c ? "�" : "")).join("")).join(" ");

export default function MorseCode() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("Hello World");
  const [wpm, setWpm] = useState(18);
  const [playing, setPlaying] = useState(false);
  const ctx = useRef<AudioContext | null>(null);

  const output = mode === "encode" ? toMorse(input) : fromMorse(input);
  const morse = mode === "encode" ? output : input;

  const stop = () => {
    ctx.current?.close();
    ctx.current = null;
    setPlaying(false);
  };
  useEffect(() => () => { ctx.current?.close(); }, []);

  const play = () => {
    stop();
    const ac = new AudioContext();
    ctx.current = ac;
    const unit = 1.2 / wpm;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = 650;
    gain.gain.value = 0;
    osc.connect(gain).connect(ac.destination);
    let t = ac.currentTime + 0.05;
    const beep = (len: number) => {
      gain.gain.setTargetAtTime(0.25, t, 0.004);
      gain.gain.setTargetAtTime(0, t + len * unit, 0.004);
      t += (len + 1) * unit;
    };
    for (const ch of morse.trim()) {
      if (ch === ".") beep(1);
      else if (ch === "-") beep(3);
      else if (ch === " ") t += 2 * unit;
      else if (ch === "/") t += 2 * unit;
    }
    osc.start();
    osc.stop(t + 0.1);
    osc.onended = () => { if (ctx.current === ac) stop(); };
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "encode", label: "Text → Morse" }, { value: "decode", label: "Morse → Text" }]} />
        <button className="btn-ghost" onClick={() => { setInput(output); setMode(mode === "encode" ? "decode" : "encode"); }}><ArrowDownUp className="size-4" /> Swap</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={mode === "encode" ? "Text" : "Morse (letters split by spaces, words by /)"}>
          <textarea className={`textarea h-48 resize-none ${mode === "encode" ? "font-sans text-[15px]" : ""}`} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={mode === "encode" ? "Morse" : "Text"} actions={<CopyButton value={output} iconOnly />}>
          <div className={`h-48 overflow-auto rounded-xl border border-border bg-surface-2/50 p-3 ${mode === "encode" ? "font-mono text-lg tracking-widest" : "text-[15px]"}`}>{output}</div>
        </Panel>
      </div>
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <button className="btn-primary h-10 px-4" onClick={playing ? stop : play} disabled={!morse.trim()}>
          {playing ? <><Square className="size-4" /> Stop</> : <><Play className="size-4" /> Play sound</>}
        </button>
        <label className="flex flex-1 items-center gap-3 text-sm">
          <span className="text-muted">Speed</span>
          <input type="range" min={5} max={40} value={wpm} onChange={(e) => setWpm(+e.target.value)} className="max-w-60 flex-1" />
          <span className="font-mono text-xs">{wpm} WPM</span>
        </label>
      </div>
    </div>
  );
}
