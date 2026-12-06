"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

// Example token with made-up claims and a placeholder signature.
const SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjo0MTAyNDQ0ODAwfQ.c2lnbmF0dXJlLXBsYWNlaG9sZGVy";

function b64urlJson(part: string) {
  let s = part.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

const TIME_CLAIMS = ["exp", "iat", "nbf", "auth_time"];

export default function JwtDecoder() {
  const [token, setToken] = useState(SAMPLE);

  const res = useMemo(() => {
    const parts = token.trim().replace(/^Bearer\s+/i, "").split(".");
    if (parts.length < 2) return { error: "A JWT has three dot-separated parts." };
    try {
      return { header: b64urlJson(parts[0]), payload: b64urlJson(parts[1]), sig: parts[2] ?? "", parts };
    } catch {
      return { error: "Couldn’t decode this token. Is it a complete JWT?" };
    }
  }, [token]);

  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const exp = res.payload?.exp as number | undefined;
  const status = exp === undefined ? null : exp < now ? "expired" : "valid";

  return (
    <div className="space-y-4">
      <Panel title="Token">
        <textarea className="textarea h-28 resize-none break-all" value={token} onChange={(e) => setToken(e.target.value)} spellCheck={false} placeholder="Paste a JWT…" />
        {res.parts && (
          <p className="mt-3 break-all font-mono text-xs leading-relaxed">
            <span className="text-rose-500">{res.parts[0]}</span>.<span className="text-violet-500">{res.parts[1]}</span>.<span className="text-sky-500">{res.parts[2]}</span>
          </p>
        )}
      </Panel>
      {res.error ? (
        <p className="text-sm text-danger">{res.error}</p>
      ) : (
        <>
          {status && (
            <div className={cn("rounded-xl border px-4 py-3 text-sm", status === "expired" ? "border-danger/30 bg-danger/10 text-danger" : "border-success/30 bg-success/10 text-success")}>
              {status === "expired" ? "This token has expired" : "This token has not expired"} · exp {new Date(exp! * 1000).toLocaleString()}
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title={<span className="text-rose-500">Header</span>} actions={<CopyButton value={JSON.stringify(res.header, null, 2)} iconOnly />}>
              <pre className="overflow-auto font-mono text-[13px]">{JSON.stringify(res.header, null, 2)}</pre>
            </Panel>
            <Panel title={<span className="text-violet-500">Payload</span>} actions={<CopyButton value={JSON.stringify(res.payload, null, 2)} iconOnly />}>
              <pre className="overflow-auto font-mono text-[13px]">{JSON.stringify(res.payload, null, 2)}</pre>
            </Panel>
          </div>
          <Panel title="Claims">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-border">
                {Object.entries(res.payload ?? {}).map(([k, v]) => (
                  <tr key={k}>
                    <td className="py-1.5 pr-4 font-mono text-accent">{k}</td>
                    <td className="break-all font-mono">{typeof v === "object" ? JSON.stringify(v) : String(v)}</td>
                    <td className="pl-4 text-right text-xs text-muted">{TIME_CLAIMS.includes(k) && typeof v === "number" ? new Date(v * 1000).toLocaleString() : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted">Decoding doesn’t verify the signature. Never trust claims from an unverified token.</p>
          </Panel>
        </>
      )}
    </div>
  );
}
