"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import QRCode from "qrcode";
import { downloadBlob } from "@/lib/utils";
import { Panel, Segmented, Toggle } from "./shared";

type Kind = "url" | "text" | "wifi" | "email";
type Level = "L" | "M" | "Q" | "H";

const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

export default function QrGenerator() {
  const [kind, setKind] = useState<Kind>("url");
  const [url, setUrl] = useState("https://example.com");
  const [text, setText] = useState("Hello from DevyKit");
  const [wifi, setWifi] = useState({ ssid: "", password: "", security: "WPA", hidden: false });
  const [email, setEmail] = useState({ to: "", subject: "", body: "" });
  const [fg, setFg] = useState("#0b0b0f");
  const [bg, setBg] = useState("#ffffff");
  const [level, setLevel] = useState<Level>("M");
  const [size, setSize] = useState(512);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  const payload =
    kind === "url" ? url
    : kind === "text" ? text
    : kind === "wifi" ? `WIFI:T:${wifi.security};S:${esc(wifi.ssid)};P:${esc(wifi.password)};${wifi.hidden ? "H:true;" : ""};`
    : `mailto:${email.to}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body)}`;

  useEffect(() => {
    if (!payload.trim()) return;
    let cancelled = false;
    QRCode.toString(payload, { type: "svg", errorCorrectionLevel: level, margin: 2, color: { dark: fg, light: bg } })
      .then((s) => {
        if (cancelled) return;
        setSvg(s);
        setError("");
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [payload, level, fg, bg]);

  const downloadPng = async () => {
    const dataUrl = await QRCode.toDataURL(payload, { errorCorrectionLevel: level, margin: 2, width: size, color: { dark: fg, light: bg } });
    downloadBlob(await (await fetch(dataUrl)).blob(), "qr-code.png");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <Panel title="Content" actions={<Segmented value={kind} onChange={setKind} options={[{ value: "url", label: "Link" }, { value: "text", label: "Text" }, { value: "wifi", label: "Wi-Fi" }, { value: "email", label: "Email" }]} />}>
          {kind === "url" && <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />}
          {kind === "text" && <textarea className="textarea h-28 font-sans" value={text} onChange={(e) => setText(e.target.value)} />}
          {kind === "wifi" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Network name (SSID)</span><input className="input" value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} /></label>
              <label><span className="label">Password</span><input className="input" value={wifi.password} onChange={(e) => setWifi({ ...wifi, password: e.target.value })} /></label>
              <div><span className="label">Security</span><Segmented value={wifi.security} onChange={(v) => setWifi({ ...wifi, security: v })} options={[{ value: "WPA", label: "WPA/WPA2" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "None" }]} /></div>
              <div className="self-end"><Toggle checked={wifi.hidden} onChange={(v) => setWifi({ ...wifi, hidden: v })} label="Hidden network" /></div>
            </div>
          )}
          {kind === "email" && (
            <div className="grid gap-3">
              <label><span className="label">To</span><input className="input" type="email" value={email.to} onChange={(e) => setEmail({ ...email, to: e.target.value })} /></label>
              <label><span className="label">Subject</span><input className="input" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} /></label>
              <label><span className="label">Message</span><textarea className="textarea h-20 font-sans" value={email.body} onChange={(e) => setEmail({ ...email, body: e.target.value })} /></label>
            </div>
          )}
        </Panel>
        <Panel title="Style">
          <div className="grid gap-4 sm:grid-cols-2">
            {[{ label: "Foreground", v: fg, set: setFg }, { label: "Background", v: bg, set: setBg }].map((c) => (
              <label key={c.label}>
                <span className="label">{c.label}</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={c.v} onChange={(e) => c.set(e.target.value)} className="size-9 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
                  <input className="input font-mono" value={c.v} onChange={(e) => c.set(e.target.value)} />
                </div>
              </label>
            ))}
            <div>
              <span className="label">Error correction</span>
              <Segmented value={level} onChange={setLevel} options={[{ value: "L", label: "L" }, { value: "M", label: "M" }, { value: "Q", label: "Q" }, { value: "H", label: "H" }]} />
            </div>
            <div>
              <div className="flex justify-between"><span className="label">PNG size</span><span className="font-mono text-xs">{size}px</span></div>
              <input type="range" min={128} max={2048} step={64} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full" />
            </div>
          </div>
        </Panel>
      </div>
      <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <div className="card p-6">
          <div className="mx-auto aspect-square max-w-72 overflow-hidden rounded-xl [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: payload.trim() ? svg : "" }} />
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary h-10" disabled={!payload.trim()} onClick={downloadPng}><Download className="size-4" /> PNG</button>
          <button className="btn-secondary h-10" disabled={!svg} onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "qr-code.svg")}><Download className="size-4" /> SVG</button>
        </div>
      </div>
    </div>
  );
}
