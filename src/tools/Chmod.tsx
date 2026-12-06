"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const WHO = ["Owner", "Group", "Public"];
const PERMS = [{ bit: 4, label: "Read", ch: "r" }, { bit: 2, label: "Write", ch: "w" }, { bit: 1, label: "Execute", ch: "x" }];
const PRESETS = [["755", "Folders, scripts"], ["644", "Regular files"], ["600", "Private keys"], ["700", "Private folders"], ["777", "Everyone, everything"], ["444", "Read-only"]];

export default function Chmod() {
  const [digits, setDigits] = useState([7, 5, 5]);
  const [text, setText] = useState("755");

  const setFromOctal = (v: string) => {
    setText(v);
    if (/^[0-7]{3}$/.test(v)) setDigits([...v].map(Number));
  };
  const toggle = (who: number, bit: number) => {
    const d = digits.map((x, i) => (i === who ? x ^ bit : x));
    setDigits(d);
    setText(d.join(""));
  };

  const octal = digits.join("");
  const symbolic = digits.map((d) => PERMS.map((p) => (d & p.bit ? p.ch : "-")).join("")).join("");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel title="Permissions">
          <table className="w-full text-sm">
            <thead><tr><th /><th className="pb-2 text-left font-medium text-muted">Read</th><th className="pb-2 text-left font-medium text-muted">Write</th><th className="pb-2 text-left font-medium text-muted">Execute</th><th className="pb-2 text-right font-medium text-muted">Value</th></tr></thead>
            <tbody>
              {WHO.map((w, i) => (
                <tr key={w} className="border-t border-border">
                  <td className="py-3 font-medium">{w}</td>
                  {PERMS.map((p) => (
                    <td key={p.bit}>
                      <button
                        onClick={() => toggle(i, p.bit)}
                        aria-pressed={!!(digits[i] & p.bit)}
                        aria-label={`${w} ${p.label}`}
                        className={cn("grid size-9 place-items-center rounded-lg border font-mono transition", digits[i] & p.bit ? "border-accent bg-accent text-accent-fg" : "border-border text-muted hover:border-border-strong")}
                      >
                        {p.ch}
                      </button>
                    </td>
                  ))}
                  <td className="text-right font-mono text-lg">{digits[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <div className="space-y-3">
          <div className="card p-4">
            <span className="label">Octal</span>
            <input className="input h-12 font-mono text-2xl" maxLength={3} value={text} onChange={(e) => setFromOctal(e.target.value.replace(/[^0-7]/g, ""))} />
          </div>
          <div className="card p-4">
            <span className="label">Symbolic</span>
            <p className="font-mono text-2xl tracking-wider">-{symbolic}</p>
          </div>
          <div className="card flex items-center gap-2 p-3">
            <code className="flex-1 font-mono text-sm">chmod {octal} file</code>
            <CopyButton value={`chmod ${octal} `} iconOnly />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map(([p, use]) => (
          <button key={p} onClick={() => setFromOctal(p)} className={cn("rounded-xl border px-3 py-2 text-left transition", octal === p ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong")}>
            <span className="block font-mono font-semibold">{p}</span>
            <span className="block text-xs text-muted">{use}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
