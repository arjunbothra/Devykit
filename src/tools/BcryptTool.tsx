"use client";

import { useState } from "react";
import bcrypt from "bcryptjs";
import { Check, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

export default function BcryptTool() {
  const [pw, setPw] = useState("");
  const [rounds, setRounds] = useState(10);
  const [hash, setHash] = useState("");
  const [ms, setMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [vPw, setVPw] = useState("");
  const [vHash, setVHash] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [vErr, setVErr] = useState("");

  const generate = async () => {
    setBusy(true);
    const t = performance.now();
    setHash(await bcrypt.hash(pw, rounds));
    setMs(performance.now() - t);
    setBusy(false);
  };

  const verify = async () => {
    setVErr("");
    try {
      setResult(await bcrypt.compare(vPw, vHash.trim()));
    } catch {
      setResult(null);
      setVErr("That doesn’t look like a bcrypt hash ($2a$, $2b$ or $2y$).");
    }
  };

  const bytes = new TextEncoder().encode(pw).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Hash a password">
        <div className="space-y-4">
          <input type="text" className="input h-10 font-mono" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" spellCheck={false} />
          {bytes > 72 && <p className="text-xs text-amber-600 dark:text-amber-400">Bcrypt only uses the first 72 bytes; the rest is ignored.</p>}
          <div>
            <div className="flex justify-between"><span className="label">Cost (rounds)</span><span className="font-mono text-xs">{rounds} · {2 ** rounds} iterations</span></div>
            <input type="range" min={4} max={15} value={rounds} onChange={(e) => setRounds(+e.target.value)} className="w-full" />
          </div>
          <button className="btn-primary h-10 w-full" disabled={busy || !pw} onClick={generate}>{busy ? "Hashing…" : "Generate hash"}</button>
          {hash && (
            <div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/50 py-2 pl-3 pr-1.5">
                <code className="flex-1 break-all font-mono text-[13px]">{hash}</code>
                <CopyButton value={hash} iconOnly />
              </div>
              <p className="mt-1.5 text-xs text-muted">Took {Math.round(ms)} ms. A fresh random salt is used every time, so the hash changes each run.</p>
            </div>
          )}
        </div>
      </Panel>
      <Panel title="Verify a hash">
        <div className="space-y-3">
          <input type="text" className="input h-10 font-mono" placeholder="Password" value={vPw} onChange={(e) => { setVPw(e.target.value); setResult(null); }} autoComplete="off" spellCheck={false} />
          <textarea className="textarea h-20 resize-none" placeholder="$2b$10$…" value={vHash} onChange={(e) => { setVHash(e.target.value); setResult(null); }} />
          <button className="btn-secondary h-10 w-full" disabled={!vPw || !vHash.trim()} onClick={verify}>Check</button>
          {vErr && <p className="text-sm text-danger">{vErr}</p>}
          {result !== null && (
            <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${result ? "border-success/40 bg-success/10 text-success" : "border-danger/40 bg-danger/10 text-danger"}`}>
              {result ? <Check className="size-4" /> : <X className="size-4" />}{result ? "Match: this password produces that hash." : "No match."}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
