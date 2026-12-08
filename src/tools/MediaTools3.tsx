"use client";
/* eslint-disable @next/next/no-img-element -- local previews */

import { useEffect, useRef, useState } from "react";
import { Circle, Download, MonitorUp, Pause, Play, Square } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { encodeGif, nextFrame } from "@/lib/gif";
import { baseName, cn, downloadBlob, formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ================= Screen recorder =================
function pickMime() {
  const opts = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4;codecs=avc1,mp4a", "video/mp4"];
  return opts.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ?? "";
}

export function ScreenRecorder() {
  const [mic, setMic] = useState(false);
  const [sysAudio, setSysAudio] = useState(true);
  const [state, setState] = useState<"idle" | "recording" | "paused">("idle");
  const [secs, setSecs] = useState(0);
  const [out, setOut] = useState<{ blob: Blob; url: string; ext: string } | null>(null);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const streams = useRef<MediaStream[]>([]);
  const audioCtx = useRef<AudioContext | null>(null);
  const live = useRef<HTMLVideoElement>(null);
  const supported = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => () => { streams.current.forEach((s) => s.getTracks().forEach((t) => t.stop())); audioCtx.current?.close(); }, []);
  useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);

  const cleanup = () => { streams.current.forEach((s) => s.getTracks().forEach((t) => t.stop())); streams.current = []; audioCtx.current?.close(); audioCtx.current = null; if (live.current) live.current.srcObject = null; };

  const start = async () => {
    setError(""); setOut(null); setSecs(0);
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: sysAudio });
      streams.current = [screen];
      let audioTracks = screen.getAudioTracks();
      if (mic) {
        const m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        streams.current.push(m);
        // Mix screen audio and the microphone into one track.
        const ctx = new AudioContext(); audioCtx.current = ctx;
        const dest = ctx.createMediaStreamDestination();
        if (audioTracks.length) ctx.createMediaStreamSource(new MediaStream(audioTracks)).connect(dest);
        ctx.createMediaStreamSource(m).connect(dest);
        audioTracks = dest.stream.getAudioTracks();
      }
      const mixed = new MediaStream([...screen.getVideoTracks(), ...audioTracks]);
      if (live.current) { live.current.srcObject = screen; live.current.play().catch(() => {}); }
      const mime = pickMime();
      const r = new MediaRecorder(mixed, mime ? { mimeType: mime, videoBitsPerSecond: 5_000_000 } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        const type = r.mimeType || mime || "video/webm";
        const blob = new Blob(chunks, { type: type.split(";")[0] });
        setOut({ blob, url: URL.createObjectURL(blob), ext: type.includes("mp4") ? "mp4" : "webm" });
        setState("idle"); cleanup();
      };
      // Stopping the share from the browser's own bar also ends the recording.
      screen.getVideoTracks()[0].addEventListener("ended", () => { if (r.state !== "inactive") r.stop(); });
      r.start(1000); rec.current = r; setState("recording");
    } catch (e) {
      cleanup();
      const n = (e as Error).name;
      setError(n === "NotAllowedError" ? "Screen sharing was cancelled or blocked." : `Couldn’t start recording: ${(e as Error).message}`);
    }
  };
  const stop = () => rec.current?.state !== "inactive" && rec.current?.stop();
  const pause = () => { if (rec.current?.state === "recording") { rec.current.pause(); setState("paused"); } else if (rec.current?.state === "paused") { rec.current.resume(); setState("recording"); } };

  if (!supported) return <ErrorNote>Screen recording needs a desktop browser such as Chrome, Edge, Firefox or Safari. Phones and tablets don’t allow web pages to record the screen.</ErrorNote>;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <section className="card relative grid aspect-video place-items-center overflow-hidden bg-black">
        {out ? <video src={out.url} controls className="size-full" /> : (
          <>
            <video ref={live} muted playsInline className={cn("size-full object-contain", state === "idle" && "hidden")} />
            {state === "idle" && <div className="space-y-2 p-6 text-center text-sm text-white/80"><MonitorUp className="mx-auto size-8" /><p>Record a tab, a window or your whole screen. The video stays on your device.</p></div>}
            {state !== "idle" && <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 font-mono text-xs text-white"><span className={cn("size-2 rounded-full bg-red-500", state === "recording" && "animate-pulse")} />{clock(secs)}{state === "paused" && " · paused"}</span>}
          </>
        )}
      </section>
      <div className="space-y-4">
        <Panel title="Recording">
          <div className="space-y-3">
            {state === "idle" ? (
              <>
                <Toggle checked={sysAudio} onChange={setSysAudio} label="Tab or system audio" />
                <Toggle checked={mic} onChange={setMic} label="Microphone" />
                <button className="btn-primary w-full" onClick={start}><Circle className="size-4 fill-current" /> {out ? "Record again" : "Start recording"}</button>
                <p className="text-xs text-muted">Your browser will ask what to share. Sharing audio works best when you pick a Chrome tab.</p>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-secondary" onClick={pause}>{state === "paused" ? <><Play className="size-4" /> Resume</> : <><Pause className="size-4" /> Pause</>}</button>
                <button className="btn-primary bg-red-500 hover:bg-red-400" onClick={stop}><Square className="size-4 fill-current" /> Stop</button>
              </div>
            )}
            <ErrorNote>{error}</ErrorNote>
          </div>
        </Panel>
        {out && (
          <Panel title="Your recording">
            <div className="grid grid-cols-2 gap-2"><Stat label="Length" value={clock(secs)} /><Stat label="Size" value={formatBytes(out.blob.size)} /></div>
            <button className="btn-primary mt-3 w-full" onClick={() => downloadBlob(out.blob, `screen-recording-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${out.ext}`)}><Download className="size-4" /> Download .{out.ext}</button>
          </Panel>
        )}
      </div>
    </div>
  );
}

// ================= Video to GIF =================
export function VideoToGif() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [dur, setDur] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(3);
  const [fps, setFps] = useState(10);
  const [width, setWidth] = useState(480);
  const [progress, setProgress] = useState<{ step: string; pct: number } | null>(null);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const pick = (f: File) => { setError(""); setOut(null); setFile(f); setUrl(URL.createObjectURL(f)); };
  usePendingFile(pick);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);

  const MAX = 20;
  const len = Math.max(0, end - start), frames = Math.round(len * fps);
  if (!file) return <FileDrop accept="video/*" onFiles={(f) => pick(f[0])} title="Drop a video to turn into a GIF" hint="MP4, WebM or MOV. Pick a short clip (up to 20 seconds)." />;

  const make = async () => {
    const v = video.current!; setError(""); setOut(null);
    const W = Math.min(width, v.videoWidth); // never upscale past the source
    const h = Math.round((v.videoHeight / v.videoWidth) * W / 2) * 2;
    const c = document.createElement("canvas"); c.width = W; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const data: ImageData[] = [];
    v.pause();
    try {
      for (let i = 0; i < frames; i++) {
        const t = start + i / fps;
        await new Promise<void>((res, rej) => { const done = () => { v.removeEventListener("seeked", done); res(); }; v.addEventListener("seeked", done); v.addEventListener("error", () => rej(new Error("seek failed")), { once: true }); v.currentTime = Math.min(t, dur - 0.01); });
        ctx.drawImage(v, 0, 0, W, h);
        data.push(ctx.getImageData(0, 0, W, h));
        setProgress({ step: "Capturing frames", pct: ((i + 1) / frames) * 50 });
      }
      await nextFrame();
      let n = 0;
      const blob = encodeGif(data, Math.round(1000 / fps), true, () => { n++; if (n % 5 === 0) setProgress({ step: "Encoding GIF", pct: 50 + (n / frames) * 50 }); });
      setOut({ blob, url: URL.createObjectURL(blob) });
    } catch { setError("This video couldn’t be read frame by frame. Try converting it to MP4 first."); }
    setProgress(null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Panel title={file.name} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setFile(null); setUrl(""); setOut(null); }}>Another video</button>}>
          <video ref={video} src={url} controls muted playsInline className="mx-auto max-h-80 rounded-lg" onLoadedMetadata={(e) => { const d = e.currentTarget.duration; setDur(d); setStart(0); setEnd(Math.min(d, 3)); }} onError={() => setError("This browser can’t play that video format.")} />
        </Panel>
        {out && (
          <Panel title={`GIF · ${formatBytes(out.blob.size)}`} actions={<button className="btn-primary h-8 text-xs" onClick={() => downloadBlob(out.blob, `${baseName(file.name)}.gif`)}><Download className="size-3.5" /> Download</button>}>
            <img src={out.url} alt="Your GIF" className="mx-auto max-h-80 rounded-lg" />
            {out.blob.size > 8 * 1024 * 1024 && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">That’s a big GIF. Lower the width, frame rate or length to make it smaller.</p>}
          </Panel>
        )}
        <ErrorNote>{error}</ErrorNote>
      </div>
      <Panel title="Clip">
        <div className="space-y-3">
          <div><div className="flex justify-between"><span className="label">Start</span><span className="font-mono text-xs">{start.toFixed(1)}s</span></div><input type="range" min={0} max={dur || 0} step={0.1} value={start} onChange={(e) => { const s = +e.target.value; setStart(s); if (end <= s) setEnd(Math.min(dur, s + 1)); if (end - s > MAX) setEnd(s + MAX); if (video.current) video.current.currentTime = s; }} className="w-full" /></div>
          <div><div className="flex justify-between"><span className="label">End</span><span className="font-mono text-xs">{end.toFixed(1)}s</span></div><input type="range" min={0} max={dur || 0} step={0.1} value={end} onChange={(e) => { const x = Math.max(start + 0.2, +e.target.value); setEnd(Math.min(x, start + MAX)); if (video.current) video.current.currentTime = x; }} className="w-full" /></div>
          <div><span className="label">Frame rate</span><div className="mt-1"><Segmented value={String(fps)} onChange={(v) => setFps(+v)} options={["5", "10", "15", "20"].map((v) => ({ value: v, label: `${v} fps` }))} /></div></div>
          <div><span className="label">Width</span><div className="mt-1"><Segmented value={String(width)} onChange={(v) => setWidth(+v)} options={["320", "480", "640", "800"].map((v) => ({ value: v, label: `${v}px` }))} /></div></div>
          <div className="grid grid-cols-2 gap-2"><Stat label="Length" value={`${len.toFixed(1)}s`} /><Stat label="Frames" value={frames} /></div>
          {progress ? (
            <div><p className="text-xs text-muted">{progress.step}… {Math.round(progress.pct)}%</p><div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-accent transition-all" style={{ width: `${progress.pct}%` }} /></div></div>
          ) : <button className="btn-primary w-full" disabled={!dur || frames < 1} onClick={make}>Make GIF</button>}
        </div>
      </Panel>
    </div>
  );
}

// ================= Noise generator =================
type Noise = "white" | "pink" | "brown";
function makeNoise(ctx: AudioContext, kind: Noise, seconds = 8) {
  const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w * 0.5;
      else if (kind === "pink") { // Paul Kellet's filter
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
    // Cross-fade the loop point so it never clicks.
    const fade = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * t + d[len - fade + i] * (1 - t); }
  }
  return buf;
}

export function NoiseGenerator() {
  const [kind, setKind] = useState<Noise>("brown");
  const [vol, setVol] = useState(50);
  const [tone, setTone] = useState(100);
  const [timer, setTimer] = useState(0);
  const [left, setLeft] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const nodes = useRef<{ src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null>(null);

  const stop = () => {
    const n = nodes.current, c = ctx.current;
    if (n && c) { n.gain.gain.setTargetAtTime(0, c.currentTime, 0.15); const s = n.src; setTimeout(() => { try { s.stop(); } catch { /* already stopped */ } }, 600); }
    nodes.current = null; setPlaying(false); setLeft(0);
  };
  const play = (k = kind) => {
    const c = (ctx.current ??= new AudioContext());
    c.resume();
    if (nodes.current) { const old = nodes.current; old.gain.gain.setTargetAtTime(0, c.currentTime, 0.1); setTimeout(() => { try { old.src.stop(); } catch { /* ignore */ } }, 400); }
    const src = c.createBufferSource(); src.buffer = makeNoise(c, k); src.loop = true;
    const filter = c.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 200 + (tone / 100) ** 2 * 19800;
    const gain = c.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime((vol / 100) ** 2, c.currentTime, 0.3);
    src.connect(filter).connect(gain).connect(c.destination); src.start();
    nodes.current = { src, gain, filter }; setPlaying(true);
    if (timer) setLeft(timer * 60);
  };
  useEffect(() => { const n = nodes.current, c = ctx.current; if (n && c) n.gain.gain.setTargetAtTime((vol / 100) ** 2, c.currentTime, 0.05); }, [vol]);
  useEffect(() => { const n = nodes.current, c = ctx.current; if (n && c) n.filter.frequency.setTargetAtTime(200 + (tone / 100) ** 2 * 19800, c.currentTime, 0.05); }, [tone]);
  useEffect(() => {
    if (!playing || !left) return;
    const t = setTimeout(() => { if (left <= 1) stop(); else setLeft(left - 1); }, 1000);
    return () => clearTimeout(t);
  }, [playing, left]);
  useEffect(() => () => { try { nodes.current?.src.stop(); } catch { /* ignore */ } ctx.current?.close(); }, []);

  const COLORS: Record<Noise, string> = { white: "from-slate-200 to-white", pink: "from-pink-300 to-rose-200", brown: "from-amber-800 to-orange-600" };
  const ABOUT: Record<Noise, string> = { white: "Equal energy at every frequency. Bright and hissy, like TV static; good at masking speech.", pink: "Softer highs, like steady rain or wind. Many people find it the most natural for focus and sleep.", brown: "Deep and rumbling, like a waterfall or distant thunder. Great for blocking low noise." };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <section className={cn("card relative grid min-h-80 place-items-center overflow-hidden bg-gradient-to-br", COLORS[kind])}>
        <button onClick={() => (playing ? stop() : play())} aria-label={playing ? "Stop" : "Play"} className="grid size-28 place-items-center rounded-full bg-white/90 text-zinc-900 shadow-2xl transition hover:scale-105">
          {playing ? <Pause className="size-10" /> : <Play className="ml-1 size-10" />}
        </button>
        {playing && left > 0 && <span className="absolute bottom-4 rounded-full bg-black/50 px-3 py-1 font-mono text-sm text-white">Stops in {clock(left)}</span>}
      </section>
      <Panel title="Sound">
        <div className="space-y-3">
          <Segmented value={kind} onChange={(k) => { setKind(k); if (playing) play(k); }} options={[{ value: "white", label: "White" }, { value: "pink", label: "Pink" }, { value: "brown", label: "Brown" }]} />
          <p className="text-xs text-muted">{ABOUT[kind]}</p>
          <div><div className="flex justify-between"><span className="label">Volume</span><span className="font-mono text-xs">{vol}%</span></div><input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(+e.target.value)} className="w-full" /></div>
          <div><div className="flex justify-between"><span className="label">Tone (darker ↔ brighter)</span><span className="font-mono text-xs">{tone}%</span></div><input type="range" min={0} max={100} value={tone} onChange={(e) => setTone(+e.target.value)} className="w-full" /></div>
          <div><span className="label">Sleep timer</span><div className="mt-1"><Segmented value={String(timer)} onChange={(v) => { setTimer(+v); if (playing) setLeft(+v * 60); }} options={[["0", "Off"], ["15", "15m"], ["30", "30m"], ["60", "1h"]].map(([v, l]) => ({ value: v, label: l }))} /></div></div>
          <p className="text-xs text-muted">Generated live in your browser. Keep the volume comfortable, especially with headphones.</p>
        </div>
      </Panel>
    </div>
  );
}
