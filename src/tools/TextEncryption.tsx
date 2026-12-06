"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, Unlock } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

/*
 * Format: base64( "DK1" | salt(16) | iv(12) | AES-256-GCM ciphertext+tag )
 * Key: PBKDF2-SHA256, 250k iterations, from the password and salt.
 */
const MAGIC = new TextEncoder().encode("DK1");
const ITER = 250_000;

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/\s+/g, "")), (c) => c.charCodeAt(0));

async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function encrypt(text: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await deriveKey(password, salt), new TextEncoder().encode(text)));
  const out = new Uint8Array(3 + 16 + 12 + ct.length);
  out.set(MAGIC, 0); out.set(salt, 3); out.set(iv, 19); out.set(ct, 31);
  return b64(out);
}

async function decrypt(data: string, password: string) {
  const buf = unb64(data);
  if (buf.length < 32 || new TextDecoder().decode(buf.subarray(0, 3)) !== "DK1") throw new Error("This isn’t text encrypted by DevyKit.");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.subarray(19, 31) }, await deriveKey(password, buf.subarray(3, 19)), buf.subarray(31));
  return new TextDecoder().decode(pt);
}

export default function TextEncryption() {
  const [mode, setMode] = useState<"enc" | "dec">("enc");
  const [input, setInput] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [out, setOut] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setError("");
    setOut("");
    try {
      setOut(mode === "enc" ? await encrypt(input, pw) : await decrypt(input, pw));
    } catch (e) {
      setError(e instanceof DOMException ? "Wrong password, or the text was changed." : (e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Segmented value={mode} onChange={(m) => { setMode(m); setOut(""); setError(""); if (out) setInput(out); }} options={[{ value: "enc", label: "Encrypt" }, { value: "dec", label: "Decrypt" }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={mode === "enc" ? "Secret text" : "Encrypted text"}>
          <textarea className={`textarea h-56 resize-none ${mode === "enc" ? "font-sans text-[15px]" : ""}`} value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === "enc" ? "Type the message to protect…" : "Paste the encrypted text…"} spellCheck={false} />
          <div className="mt-3 flex gap-2">
            <div className="flex flex-1 items-center rounded-lg border border-border bg-surface pr-1 focus-within:border-accent focus-within:ring-4 focus-within:ring-[var(--ring)]">
              <input type={show ? "text" : "password"} className="h-10 flex-1 bg-transparent px-3 text-sm outline-none" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              <button className="btn-ghost size-8 px-0" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </div>
            <button className="btn-primary h-10 px-4" disabled={busy || !input || !pw} onClick={run}>
              {mode === "enc" ? <Lock className="size-4" /> : <Unlock className="size-4" />} {busy ? "Working…" : mode === "enc" ? "Encrypt" : "Decrypt"}
            </button>
          </div>
        </Panel>
        <Panel title={mode === "enc" ? "Encrypted (safe to share)" : "Decrypted"} actions={<CopyButton value={out} iconOnly />}>
          {error ? <p className="h-56 text-sm text-danger">{error}</p> : <textarea readOnly className={`textarea h-56 resize-none bg-surface-2/50 ${mode === "dec" ? "font-sans text-[15px]" : ""}`} value={out} />}
        </Panel>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        AES-256-GCM with a key derived from your password (PBKDF2-SHA256, {ITER.toLocaleString()} iterations, random salt). Anyone with the password can decrypt it, so share the password separately. If you forget it, the text can’t be recovered.
      </p>
    </div>
  );
}
