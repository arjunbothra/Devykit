"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel } from "./shared";

const BASES = [
  { base: 2, name: "Binary", prefix: "0b", re: /^[01]+$/ },
  { base: 8, name: "Octal", prefix: "0o", re: /^[0-7]+$/ },
  { base: 10, name: "Decimal", prefix: "", re: /^\d+$/ },
  { base: 16, name: "Hexadecimal", prefix: "0x", re: /^[0-9a-f]+$/i },
];

function parse(v: string, base: number): bigint | null {
  let s = v.trim().replace(/[\s_]/g, "").toLowerCase();
  const neg = s.startsWith("-");
  if (neg) s = s.slice(1);
  s = s.replace(/^0[box]/, "");
  const def = BASES.find((b) => b.base === base)!;
  if (!s || !def.re.test(s)) return null;
  let n = 0n;
  for (const ch of s) n = n * BigInt(base) + BigInt(parseInt(ch, base));
  return neg ? -n : n;
}

const group = (s: string, size: number) => s.replace(new RegExp(`\\B(?=(.{${size}})+$)`, "g"), " ");

export default function NumberBase() {
  const [value, setValue] = useState<bigint | null>(255n);
  const [edit, setEdit] = useState<{ base: number; text: string } | null>(null);
  const [custom, setCustom] = useState(36);

  const display = (base: number) => {
    if (edit?.base === base) return edit.text;
    return value === null ? "" : value.toString(base);
  };

  const all = [...BASES, { base: custom, name: `Base ${custom}`, prefix: "", re: /./ }];

  return (
    <div className="space-y-4">
      <Panel title="Convert">
        <div className="space-y-3">
          {BASES.map((b) => {
            const invalid = edit?.base === b.base && edit.text.trim() !== "" && parse(edit.text, b.base) === null;
            return (
              <label key={b.base} className="block">
                <span className="label">{b.name} <span className="font-mono">(base {b.base})</span></span>
                <div className="flex gap-2">
                  <input
                    className={`input h-11 font-mono text-base ${invalid ? "border-danger" : ""}`}
                    value={display(b.base)}
                    onFocus={() => setEdit({ base: b.base, text: display(b.base) })}
                    onBlur={() => setEdit(null)}
                    onChange={(e) => {
                      setEdit({ base: b.base, text: e.target.value });
                      const n = parse(e.target.value, b.base);
                      if (n !== null || !e.target.value.trim()) setValue(n);
                    }}
                    spellCheck={false}
                  />
                  <CopyButton value={value === null ? "" : b.prefix + value.toString(b.base)} iconOnly className="size-11" />
                </div>
              </label>
            );
          })}
        </div>
      </Panel>
      {value !== null && (
        <Panel title="Details">
          <dl className="grid gap-y-2 text-sm sm:grid-cols-[160px_1fr]">
            <dt className="text-muted">Binary, grouped</dt><dd className="break-all font-mono">{group((value < 0n ? -value : value).toString(2), 4)}</dd>
            <dt className="text-muted">Hex, grouped</dt><dd className="break-all font-mono">{group((value < 0n ? -value : value).toString(16).toUpperCase(), 2)}</dd>
            <dt className="text-muted">Bit length</dt><dd className="font-mono">{(value < 0n ? -value : value).toString(2).length}</dd>
            <dt className="flex items-center gap-2 text-muted">
              Base
              <input type="number" min={2} max={36} value={custom} onChange={(e) => setCustom(Math.min(36, Math.max(2, +e.target.value || 2)))} className="input h-7 w-16 font-mono" />
            </dt>
            <dd className="break-all font-mono">{value.toString(all[4].base)}</dd>
          </dl>
        </Panel>
      )}
    </div>
  );
}
