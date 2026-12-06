"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

/** RFC 4648 Base32 → bytes (spaces and padding ignored). */
function base32(s: string) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = s.toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of clean) {
    const i = A.indexOf(c);
    if (i < 0) throw new Error(`“${c}” isn’t a Base32 character.`);
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}

/** RFC 6238 TOTP. */
async function totp(secret: Uint8Array, step: number, digits: number, algo: string, t = Date.now()) {
  const counter = Math.floor(t / 1000 / step);
  const msg = new ArrayBuffer(8);
  new DataView(msg).setUint32(4, counter);
  new DataView(msg).setUint32(0, Math.floor(counter / 2 ** 32));
  const key = await crypto.subtle.importKey("raw", secret as BufferSource, { name: "HMAC", hash: algo }, false, ["sign"]);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = h[h.length - 1] & 15;
  const n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 10 ** digits;
  return String(n).padStart(digits, "0");
}

/** Accept a bare secret or a full otpauth:// URI from a QR code. */
function parseInput(s: string) {
  if (s.trim().startsWith("otpauth://")) {
    const u = new URL(s.trim());
    const p = u.searchParams;
    return { secret: p.get("secret") ?? "", digits: +(p.get("digits") ?? 6), period: +(p.get("period") ?? 30), algo: (p.get("algorithm") ?? "SHA1").toUpperCase().replace("SHA", "SHA-"), label: decodeURIComponent(u.pathname.slice(1)) };
  }
  return { secret: s, label: "" };
}

export default function TotpGenerator() {
  const [input, setInput] = useState("JBSWY3DPEHPK3PXP");
  const [digits, setDigits] = useState("6");
  const [period, setPeriod] = useState("30");
  const [algo, setAlgo] = useState("SHA-1");
  const [now, setNow] = useState(() => Date.now());
  const [codes, setCodes] = useState<{ prev: string; cur: string; next: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const parsed = parseInput(input);
  const d = parsed.digits ?? +digits, p = parsed.period ?? +period, a = parsed.algo ?? algo;
  const slot = Math.floor(now / 1000 / p);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const key = base32(parsed.secret);
        if (key.length < 10) throw new Error("Secrets are usually 16 or more Base32 characters.");
        const t = slot * p * 1000;
        const [prev, cur, next] = await Promise.all([t - p * 1000, t, t + p * 1000].map((x) => totp(key, p, d, a, x)));
        if (!cancelled) { setCodes({ prev, cur, next }); setError(""); }
      } catch (e) {
        if (!cancelled) { setCodes(null); setError((e as Error).message); }
      }
    })();
    return () => { cancelled = true; };
  }, [parsed.secret, d, p, a, slot]);

  const left = p - ((now / 1000) % p);
  const fmt = (c: string) => (c.length === 6 ? `${c.slice(0, 3)} ${c.slice(3)}` : c);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="card p-6 text-center">
          {codes ? (
            <>
              {parsed.label && <p className="mb-1 text-sm text-muted">{parsed.label}</p>}
              <div className="flex items-center justify-center gap-3">
                <p className="font-mono text-5xl font-semibold tracking-wider tabular-nums">{fmt(codes.cur)}</p>
                <CopyButton value={codes.cur} iconOnly />
              </div>
              <div className="mx-auto mt-5 h-1.5 max-w-sm overflow-hidden rounded-full bg-surface-2">
                <div className={`h-full rounded-full transition-[width] duration-200 ${left < 6 ? "bg-danger" : "bg-accent"}`} style={{ width: `${(left / p) * 100}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted">Refreshes in {Math.ceil(left)}s</p>
              <p className="mt-4 font-mono text-xs text-muted">previous {codes.prev} · next {codes.next}</p>
            </>
          ) : <p className="py-10 text-sm text-danger">{error || "Enter a secret"}</p>}
        </div>
        <p className="text-xs leading-relaxed text-muted">Use this for testing or as a backup. Don’t paste secrets for important accounts into any website you don’t trust, this one included. Your secret never leaves this tab and isn’t saved.</p>
      </div>
      <Panel title="Secret">
        <div className="space-y-4">
          <textarea className="textarea h-24 resize-none" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Base32 secret or otpauth:// link" spellCheck={false} />
          {!parsed.label && (
            <>
              <div><span className="label">Digits</span><Segmented value={digits} onChange={setDigits} options={[{ value: "6", label: "6" }, { value: "8", label: "8" }]} /></div>
              <div><span className="label">Period</span><Segmented value={period} onChange={setPeriod} options={[{ value: "30", label: "30s" }, { value: "60", label: "60s" }]} /></div>
              <div><span className="label">Algorithm</span><Segmented value={algo} onChange={setAlgo} options={[{ value: "SHA-1", label: "SHA-1" }, { value: "SHA-256", label: "SHA-256" }, { value: "SHA-512", label: "SHA-512" }]} /></div>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
