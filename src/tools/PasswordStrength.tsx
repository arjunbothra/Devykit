"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { cn } from "@/lib/utils";

const COMMON = new Set("password 123456 123456789 12345678 12345 qwerty abc123 password1 111111 123123 admin letmein welcome monkey dragon iloveyou sunshine princess football baseball master shadow superman trustno1 hello login passw0rd qwerty123 1q2w3e4r starwars whatever freedom".split(" "));
const KEYBOARD = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];

function analyze(pw: string) {
  const issues: string[] = [];
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  let bits = pw.length * Math.log2(pool || 1);

  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || COMMON.has(lower.replace(/[^a-z0-9]/g, ""))) { bits = Math.min(bits, 8); issues.push("This is one of the most common passwords."); }
  if (/(.)\1{2,}/.test(pw)) { bits -= 10; issues.push("Repeated characters like “aaa” are easy to guess."); }
  const seq = KEYBOARD.some((row) => { for (let i = 0; i + 4 <= row.length; i++) if (lower.includes(row.slice(i, i + 4))) return true; return false; }) || /(?:abcd|bcde|cdef|0123|2345|3456|4567|5678|6789)/i.test(pw);
  if (seq) { bits -= 15; issues.push("Contains a keyboard or alphabet sequence."); }
  if (/(19|20)\d{2}/.test(pw)) { bits -= 8; issues.push("Contains a year, which attackers try first."); }
  if (/^[A-Z][a-z]+\d+[!@#$%]?$/.test(pw)) { bits -= 12; issues.push("“Word + numbers + symbol” is a very common pattern."); }
  bits = Math.max(0, bits);

  // Offline attack at 10 billion guesses/second; average case is half the space.
  const seconds = 2 ** bits / 2 / 1e10;
  return { bits, seconds, issues, checks: [
    { ok: pw.length >= 12, label: "At least 12 characters" },
    { ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw), label: "Upper and lowercase letters" },
    { ok: /\d/.test(pw), label: "A number" },
    { ok: /[^a-zA-Z0-9]/.test(pw), label: "A symbol" },
    { ok: !issues.length && pw.length > 0, label: "No common patterns" },
  ] };
}

function humanTime(s: number) {
  if (s < 1) return "instantly";
  const units: [number, string][] = [[3.15e16, "billion years"], [3.15e13, "million years"], [3.15e10, "thousand years"], [3.15e7, "years"], [2.6e6, "months"], [86400, "days"], [3600, "hours"], [60, "minutes"], [1, "seconds"]];
  for (const [u, n] of units) if (s >= u) { const v = s / u; return v > 1000 && u === 3.15e16 ? "longer than the universe has existed" : `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString()} ${n}`; }
  return "instantly";
}

const LEVELS = [
  { max: 28, label: "Very weak", tone: "bg-danger", text: "text-danger" },
  { max: 40, label: "Weak", tone: "bg-orange-500", text: "text-orange-500" },
  { max: 60, label: "Fair", tone: "bg-amber-500", text: "text-amber-500" },
  { max: 80, label: "Strong", tone: "bg-emerald-500", text: "text-emerald-500" },
  { max: Infinity, label: "Very strong", tone: "bg-success", text: "text-success" },
];

export default function PasswordStrength() {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const a = analyze(pw);
  const lvl = LEVELS.findIndex((l) => a.bits < l.max);
  const L = LEVELS[lvl];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="card p-5">
        <div className="flex items-center rounded-xl border border-border bg-surface pr-1.5 focus-within:border-accent focus-within:ring-4 focus-within:ring-[var(--ring)]">
          <input autoFocus type={show ? "text" : "password"} className="h-14 flex-1 bg-transparent px-4 font-mono text-lg outline-none" placeholder="Type a password to test" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" spellCheck={false} />
          <button className="btn-ghost size-10 px-0" onClick={() => setShow(!show)} aria-label={show ? "Hide" : "Show"}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
        </div>
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {LEVELS.map((l, i) => <span key={l.label} className={cn("h-1.5 rounded-full transition", pw && i <= lvl ? L.tone : "bg-surface-2")} />)}
        </div>
        {pw ? (
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className={cn("text-xl font-semibold", L.text)}>{L.label}</p>
            <p className="text-sm text-muted">Could be cracked in <span className="font-medium text-fg">{humanTime(a.seconds)}</span> · {Math.round(a.bits)} bits</p>
          </div>
        ) : <p className="mt-4 text-sm text-muted">Checked entirely in your browser. Nothing you type is stored or sent.</p>}
      </div>
      {pw && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-4">
            <p className="mb-2 text-sm font-medium">Checklist</p>
            <ul className="space-y-1.5">
              {a.checks.map((c) => <li key={c.label} className="flex items-center gap-2 text-sm">{c.ok ? <Check className="size-4 text-success" /> : <X className="size-4 text-muted" />}<span className={c.ok ? "" : "text-muted"}>{c.label}</span></li>)}
            </ul>
          </div>
          <div className="card p-4">
            <p className="mb-2 text-sm font-medium">Watch out for</p>
            {a.issues.length ? <ul className="list-disc space-y-1 pl-4 text-sm text-muted">{a.issues.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-sm text-muted">No obvious patterns found. Length is still your best friend.</p>}
          </div>
        </div>
      )}
      <p className="text-center text-xs text-muted">Estimates assume a fast offline attack (10 billion guesses per second). Use a password manager and a unique password per site.</p>
    </div>
  );
}
