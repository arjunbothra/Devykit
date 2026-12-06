"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import { zipSync } from "fflate";
import { FileDrop } from "@/components/FileDrop";
import { useObjectUrl } from "@/components/preview/FilePreview";
import { baseName, canvasToBlob, downloadBlob, formatBytes } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle, usePendingFile } from "./shared";

// ---------------- Audio helpers ----------------
async function decode(file: Blob) {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try { return await ctx.decodeAudioData(await file.arrayBuffer()); } finally { ctx.close(); }
}

/** Encode Float32 channels as a 16-bit PCM WAV. */
function toWav(channels: Float32Array[], rate: number) {
  const n = channels[0].length, ch = channels.length;
  const buf = new ArrayBuffer(44 + n * ch * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + n * ch * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * ch * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, channels[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Blob([buf], { type: "audio/wav" });
}

function peaks(buf: AudioBuffer, bins: number) {
  const d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / bins));
  return Array.from({ length: bins }, (_, i) => { let m = 0; for (let j = i * step; j < Math.min(d.length, (i + 1) * step); j += 4) m = Math.max(m, Math.abs(d[j])); return m; });
}

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;

function useAudio() {
  const [file, setFile] = useState<File | null>(null);
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const [error, setError] = useState("");
  const pick = async (f: File) => {
    setError("");
    try { setBuf(await decode(f)); setFile(f); } catch { setError("This audio couldn’t be decoded by your browser. Try MP3, WAV, M4A, OGG or FLAC."); }
  };
  usePendingFile(pick);
  const drop = (title: string) => <div className="space-y-3"><FileDrop accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac" onFiles={(f) => pick(f[0])} title={title} /><ErrorNote>{error}</ErrorNote></div>;
  return { file, buf, drop, reset: () => { setFile(null); setBuf(null); } };
}

function Waveform({ data, start, end, playhead, onSeek }: { data: number[]; start: number; end: number; playhead: number | null; onSeek?: (f: number) => void }) {
  return (
    <div className="relative h-32 cursor-pointer overflow-hidden rounded-xl bg-surface-2/60" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek?.((e.clientX - r.left) / r.width); }}>
      <svg viewBox={`0 0 ${data.length} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full">
        {data.map((p, i) => {
          const f = i / data.length, inside = f >= start && f <= end;
          return <rect key={i} x={i + 0.15} width={0.7} y={50 - p * 48} height={Math.max(1, p * 96)} className={inside ? "fill-accent" : "fill-zinc-400/40"} />;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-y-0 bg-accent/10" style={{ left: `${start * 100}%`, width: `${(end - start) * 100}%` }} />
      {playhead !== null && <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-fg" style={{ left: `${playhead * 100}%` }} />}
    </div>
  );
}

// ---------------- Audio trimmer ----------------
export function AudioTrimmer() {
  const a = useAudio();
  const [range, setRange] = useState<[number, number]>([0, 1]);
  const [gain, setGain] = useState(100);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [head, setHead] = useState<number | null>(null);
  const player = useRef<{ ctx: AudioContext; src: AudioBufferSourceNode; t0: number; raf: number } | null>(null);
  const data = useMemo(() => (a.buf ? peaks(a.buf, 300) : []), [a.buf]);

  useEffect(() => () => { if (player.current) { cancelAnimationFrame(player.current.raf); player.current.ctx.close(); } }, []);

  if (!a.buf || !a.file) return a.drop("Drop an audio file to trim");
  const buf = a.buf;
  const dur = buf.duration;
  const [s, e] = range;
  const len = (e - s) * dur;

  /** Build the edited clip: slice, gain, fades. */
  const render = () => {
    const from = Math.floor(s * buf.length), to = Math.floor(e * buf.length), n = Math.max(1, to - from);
    const fi = Math.floor(fadeIn * buf.sampleRate), fo = Math.floor(fadeOut * buf.sampleRate), g = gain / 100;
    return Array.from({ length: buf.numberOfChannels }, (_, c) => {
      const src = buf.getChannelData(c), out = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let k = g;
        if (fi && i < fi) k *= i / fi;
        if (fo && i > n - fo) k *= (n - i) / fo;
        out[i] = src[from + i] * k;
      }
      return out;
    });
  };

  const stop = () => { if (player.current) { cancelAnimationFrame(player.current.raf); player.current.ctx.close(); player.current = null; } setPlaying(false); setHead(null); };
  const play = () => {
    stop();
    const chans = render();
    const ctx = new AudioContext();
    const b = ctx.createBuffer(chans.length, chans[0].length, buf.sampleRate);
    chans.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i));
    const src = ctx.createBufferSource();
    src.buffer = b; src.connect(ctx.destination); src.start();
    const t0 = ctx.currentTime;
    const tick = () => { if (!player.current) return; const f = (ctx.currentTime - t0) / b.duration; setHead(s + Math.min(1, f) * (e - s)); player.current.raf = requestAnimationFrame(tick); };
    player.current = { ctx, src, t0, raf: requestAnimationFrame(tick) };
    src.onended = stop;
    setPlaying(true);
  };

  const sec = (k: 0 | 1) => (
    <label className="block"><span className="label">{k ? "End" : "Start"} (seconds)</span>
      <input type="number" step={0.01} min={0} max={dur} className="input font-mono" value={+(range[k] * dur).toFixed(2)} onChange={(ev) => { const v = Math.max(0, Math.min(dur, +ev.target.value)) / dur; setRange(k ? [s, Math.max(s + 0.001, v)] : [Math.min(v, e - 0.001), e]); }} />
    </label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{a.file.name} · {fmtTime(dur)}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { stop(); a.reset(); setRange([0, 1]); }}>Another file</button>}>
        <Waveform data={data} start={s} end={e} playhead={head} />
        <div className="relative mt-3 h-6">
          <input type="range" min={0} max={1} step={0.0005} value={s} onChange={(ev) => setRange([Math.min(+ev.target.value, e - 0.001), e])} className="dual-range absolute inset-0 w-full" aria-label="Start" />
          <input type="range" min={0} max={1} step={0.0005} value={e} onChange={(ev) => setRange([s, Math.max(+ev.target.value, s + 0.001)])} className="dual-range absolute inset-0 w-full" aria-label="End" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {sec(0)}{sec(1)}
          <div className="col-span-2 sm:col-span-1"><Stat label="Clip length" value={fmtTime(len)} /></div>
        </div>
        <button className="btn-secondary mt-4 h-10" onClick={playing ? stop : play}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Stop" : "Preview clip"}</button>
      </Panel>
      <div className="space-y-4">
        <Panel title="Adjust">
          <div className="space-y-4">
            <div><div className="flex justify-between"><span className="label">Volume</span><span className="font-mono text-xs">{gain}%</span></div><input type="range" min={0} max={200} value={gain} onChange={(ev) => setGain(+ev.target.value)} className="w-full" /></div>
            <div><div className="flex justify-between"><span className="label">Fade in</span><span className="font-mono text-xs">{fadeIn.toFixed(1)}s</span></div><input type="range" min={0} max={Math.min(10, len / 2)} step={0.1} value={fadeIn} onChange={(ev) => setFadeIn(+ev.target.value)} className="w-full" /></div>
            <div><div className="flex justify-between"><span className="label">Fade out</span><span className="font-mono text-xs">{fadeOut.toFixed(1)}s</span></div><input type="range" min={0} max={Math.min(10, len / 2)} step={0.1} value={fadeOut} onChange={(ev) => setFadeOut(+ev.target.value)} className="w-full" /></div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" onClick={() => downloadBlob(toWav(render(), buf.sampleRate), `${baseName(a.file!.name)}-trimmed.wav`)}><Download className="size-4" /> Download WAV</button>
        <p className="text-xs text-muted">Exports as lossless WAV, which plays everywhere. Volume above 100% can clip loud parts.</p>
      </div>
    </div>
  );
}

// ---------------- Audio inspector ----------------
export function AudioInspector() {
  const a = useAudio();
  const url = useObjectUrl(a.file);
  const data = useMemo(() => (a.buf ? peaks(a.buf, 400) : []), [a.buf]);
  const stats = useMemo(() => {
    if (!a.buf) return null;
    let peak = 0, sum = 0, n = 0, silent = 0;
    for (let c = 0; c < a.buf.numberOfChannels; c++) {
      const d = a.buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > peak) peak = x; sum += d[i] * d[i]; n++; if (x < 0.001) silent++; }
    }
    const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
    return { peak: db(peak), rms: db(Math.sqrt(sum / n)), silent: silent / n, clipped: peak >= 0.999 };
  }, [a.buf]);

  if (!a.buf || !a.file || !stats) return a.drop("Drop an audio file to inspect");
  const b = a.buf;
  const kbps = (a.file.size * 8) / b.duration / 1000;
  const fmtDb = (x: number) => (isFinite(x) ? `${x.toFixed(1)} dB` : "−∞");

  return (
    <div className="space-y-4">
      <Panel title={<span className="truncate">{a.file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={a.reset}>Another file</button>}>
        <Waveform data={data} start={0} end={1} playhead={null} />
        {url && <audio controls src={url} className="mt-3 w-full" />}
      </Panel>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Duration" value={fmtTime(b.duration)} />
        <Stat label="Sample rate" value={`${(b.sampleRate / 1000).toFixed(1)} kHz`} />
        <Stat label="Channels" value={b.numberOfChannels === 1 ? "Mono" : b.numberOfChannels === 2 ? "Stereo" : b.numberOfChannels} />
        <Stat label="Avg. bitrate" value={`${Math.round(kbps)} kbps`} />
        <Stat label="File size" value={formatBytes(a.file.size)} />
        <Stat label="Peak level" value={fmtDb(stats.peak)} tone={stats.clipped ? "bad" : "good"} />
        <Stat label="RMS loudness" value={fmtDb(stats.rms)} />
        <Stat label="Near-silence" value={`${Math.round(stats.silent * 100)}%`} />
      </div>
      {stats.clipped && <ErrorNote>The audio hits 0 dB, so it’s likely clipping (distortion) in places.</ErrorNote>}
      <p className="text-xs text-muted">Type: {a.file.type || "unknown"}. Bitrate is estimated from file size and length.</p>
    </div>
  );
}

// ---------------- Video helpers ----------------
function useVideo() {
  const [file, setFile] = useState<File | null>(null);
  usePendingFile(setFile);
  const url = useObjectUrl(file);
  const drop = (title: string) => <FileDrop accept="video/*,.mp4,.webm,.mov,.mkv" onFiles={(f) => setFile(f[0])} title={title} hint="MP4, WebM and MOV work in most browsers" />;
  return { file, url, drop, reset: () => setFile(null) };
}

const seek = (v: HTMLVideoElement, t: number) => new Promise<void>((res) => { const done = () => { v.removeEventListener("seeked", done); res(); }; v.addEventListener("seeked", done); v.currentTime = t; });
const grab = (v: HTMLVideoElement, maxW = 0) => {
  const s = maxW && v.videoWidth > maxW ? maxW / v.videoWidth : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
  c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
  return c;
};
const ts = (t: number) => `${Math.floor(t / 60)}m${(t % 60).toFixed(2).padStart(5, "0")}s`;

// ---------------- Frame extractor ----------------
export function VideoFrameExtractor() {
  const v = useVideo();
  const video = useRef<HTMLVideoElement>(null);
  const [fmt, setFmt] = useState<"png" | "jpeg">("png");
  const [frames, setFrames] = useState<{ t: number; url: string; blob: Blob }[]>([]);

  if (!v.file || !v.url) return v.drop("Drop a video to grab frames from");
  const name = baseName(v.file.name);
  const ext = fmt === "jpeg" ? "jpg" : "png";

  const capture = async () => {
    const el = video.current!;
    el.pause();
    const blob = await canvasToBlob(grab(el), `image/${fmt}`, 0.92);
    setFrames((f) => [...f, { t: el.currentTime, url: URL.createObjectURL(blob), blob }]);
  };
  const step = (d: number) => { const el = video.current!; el.pause(); el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + d)); };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={<span className="truncate">{v.file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { v.reset(); setFrames([]); }}>Another video</button>}>
        <video ref={video} src={v.url} controls playsInline className="max-h-[28rem] w-full rounded-lg bg-black" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn-ghost h-9 text-xs" onClick={() => step(-1 / 30)}>◀ 1 frame</button>
          <button className="btn-ghost h-9 text-xs" onClick={() => step(1 / 30)}>1 frame ▶</button>
          <button className="btn-ghost h-9 text-xs" onClick={() => step(-1)}>−1s</button>
          <button className="btn-ghost h-9 text-xs" onClick={() => step(1)}>+1s</button>
          <button className="btn-primary ml-auto h-9" onClick={capture}>Capture frame</button>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title={`Frames (${frames.length})`} actions={<Segmented value={fmt} onChange={setFmt} options={[{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }]} />}>
          {!frames.length ? <p className="text-sm text-muted">Pause on a moment and press Capture. Frames are saved at the video’s full resolution.</p> : (
            <div className="grid max-h-96 grid-cols-2 gap-2 overflow-auto">
              {frames.map((f, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <button key={i} onClick={() => downloadBlob(f.blob, `${name}-${ts(f.t)}.${ext}`)} title="Download"><img src={f.url} alt="" className="rounded-md" /><span className="font-mono text-[10px] text-muted">{ts(f.t)}</span></button>
              ))}
            </div>
          )}
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!frames.length} onClick={async () => {
          const files: Record<string, Uint8Array> = {};
          for (const f of frames) files[`${name}-${ts(f.t)}.${f.blob.type === "image/jpeg" ? "jpg" : "png"}`] = new Uint8Array(await f.blob.arrayBuffer());
          downloadBlob(new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), `${name}-frames.zip`);
        }}><Download className="size-4" /> Download all (ZIP)</button>
      </div>
    </div>
  );
}

// ---------------- Thumbnails / contact sheet ----------------
export function VideoThumbnails() {
  const v = useVideo();
  const [count, setCount] = useState(12);
  const [cols, setCols] = useState(4);
  const [sheet, setSheet] = useState<{ url: string; blob: Blob } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [stamp, setStamp] = useState(true);
  const [error, setError] = useState("");

  if (!v.file || !v.url) return v.drop("Drop a video to make a thumbnail sheet");

  const run = async () => {
    setError(""); setProgress(0);
    try {
      const el = document.createElement("video");
      el.muted = true; el.preload = "auto"; el.src = v.url!;
      await new Promise<void>((res, rej) => { el.onloadeddata = () => res(); el.onerror = () => rej(new Error("This video format can’t be read by your browser.")); });
      const shots: HTMLCanvasElement[] = [];
      for (let i = 0; i < count; i++) {
        const t = (el.duration * (i + 0.5)) / count;
        await seek(el, t);
        const c = grab(el, 480);
        if (stamp) { const ctx = c.getContext("2d")!; const fs = Math.max(12, c.width / 18); ctx.font = `600 ${fs}px system-ui`; const label = ts(t).replace("m", ":").replace("s", ""); const w = ctx.measureText(label).width; ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(c.width - w - fs, c.height - fs * 1.7, w + fs * 0.7, fs * 1.4); ctx.fillStyle = "#fff"; ctx.fillText(label, c.width - w - fs * 0.65, c.height - fs * 0.62); }
        shots.push(c);
        setProgress((i + 1) / count);
      }
      const gap = 8, tw = shots[0].width, th = shots[0].height, rows = Math.ceil(count / cols);
      const out = document.createElement("canvas");
      out.width = cols * tw + (cols + 1) * gap; out.height = rows * th + (rows + 1) * gap + 40;
      const ctx = out.getContext("2d")!;
      ctx.fillStyle = "#111"; ctx.fillRect(0, 0, out.width, out.height);
      ctx.fillStyle = "#ddd"; ctx.font = "600 18px system-ui";
      ctx.fillText(`${v.file!.name} · ${ts(el.duration)} · ${el.videoWidth}×${el.videoHeight}`, gap + 4, 28);
      shots.forEach((s, i) => ctx.drawImage(s, gap + (i % cols) * (tw + gap), 40 + gap + Math.floor(i / cols) * (th + gap)));
      const blob = await canvasToBlob(out, "image/jpeg", 0.9);
      if (sheet) URL.revokeObjectURL(sheet.url);
      setSheet({ url: URL.createObjectURL(blob), blob });
    } catch (e) { setError((e as Error).message); }
    setProgress(null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{v.file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { v.reset(); setSheet(null); }}>Another video</button>}>
        {sheet ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sheet.url} alt="Thumbnail sheet" className="w-full rounded-lg" />
        ) : <video src={v.url} controls playsInline className="max-h-[28rem] w-full rounded-lg bg-black" />}
      </Panel>
      <div className="space-y-4">
        <Panel title="Sheet">
          <div className="space-y-4">
            <div><div className="flex justify-between"><span className="label">Thumbnails</span><span className="font-mono text-xs">{count}</span></div><input type="range" min={4} max={48} value={count} onChange={(e) => setCount(+e.target.value)} className="w-full" /></div>
            <div><span className="label">Columns</span><Segmented value={String(cols)} onChange={(x) => setCols(+x)} options={["3", "4", "5", "6"].map((x) => ({ value: x, label: x }))} /></div>
            <Toggle checked={stamp} onChange={setStamp} label="Timestamp on each frame" />
          </div>
        </Panel>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn-primary h-10 w-full" disabled={progress !== null} onClick={run}>{progress !== null ? `Capturing ${Math.round(progress * 100)}%` : sheet ? "Rebuild sheet" : "Build sheet"}</button>
        {sheet && <button className="btn-secondary h-10 w-full" onClick={() => downloadBlob(sheet.blob, `${baseName(v.file!.name)}-thumbnails.jpg`)}><Download className="size-4" /> Download JPG</button>}
      </div>
    </div>
  );
}

// ---------------- Video → audio ----------------
export function VideoToAudio() {
  const v = useVideo();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; dur: number } | null>(null);
  const [error, setError] = useState("");

  if (!v.file || !v.url) return v.drop("Drop a video to pull out its audio");

  const run = async () => {
    setBusy(true); setError("");
    try {
      const buf = await decode(v.file!);
      const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
      const blob = toWav(chans, buf.sampleRate);
      setResult({ blob, url: URL.createObjectURL(blob), dur: buf.duration });
    } catch {
      setError("Couldn’t read audio from this video. It may have no sound track, or use a codec your browser can’t decode.");
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{v.file.name} · {formatBytes(v.file.size)}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { v.reset(); setResult(null); }}>Another video</button>}>
        <video src={v.url} controls playsInline className="max-h-[24rem] w-full rounded-lg bg-black" />
        {result && <div className="mt-4"><p className="label">Extracted audio · {fmtTime(result.dur)}</p><audio controls src={result.url} className="w-full" /></div>}
      </Panel>
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        {result ? (
          <button className="btn-primary h-10 w-full" onClick={() => downloadBlob(result.blob, `${baseName(v.file!.name)}.wav`)}><Download className="size-4" /> Download WAV · {formatBytes(result.blob.size)}</button>
        ) : (
          <button className="btn-primary h-10 w-full" disabled={busy} onClick={run}>{busy ? "Extracting…" : "Extract audio"}</button>
        )}
        <p className="text-xs text-muted">The whole video is decoded in memory, so very long or large files may be slow. Output is lossless WAV.</p>
      </div>
    </div>
  );
}
