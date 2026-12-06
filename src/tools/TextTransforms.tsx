"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";

/**
 * A tiny engine for "text in → text out" tools. Each tool is just a config:
 * its sample input, its options, and a pure transform function.
 */
type Option =
  | { key: string; type: "segmented"; label?: string; choices: { value: string; label: string }[]; default: string }
  | { key: string; type: "number"; label: string; default: number; min?: number; max?: number }
  | { key: string; type: "text"; label: string; default: string; placeholder?: string }
  | { key: string; type: "toggle"; label: string; default: boolean };

type Opts = Record<string, string | number | boolean>;

type Config = {
  sample: string;
  options?: Option[];
  transform: (input: string, o: Opts) => string;
  outputLabel?: (o: Opts) => string;
  inputLabel?: (o: Opts) => string;
  /** Count shown in the output header, e.g. number of matches. */
  count?: (output: string) => string;
  mono?: boolean;
};

function TransformTool({ config }: { config: Config }) {
  const [input, setInput] = useState(config.sample);
  const [opts, setOpts] = useState<Opts>(() => Object.fromEntries((config.options ?? []).map((o) => [o.key, o.default])));
  usePendingFile(async (f) => setInput(await f.text()));

  const output = useMemo(() => {
    try {
      return { text: config.transform(input, opts) };
    } catch (e) {
      return { text: "", error: (e as Error).message };
    }
  }, [input, opts, config]);

  const set = (k: string, v: string | number | boolean) => setOpts((o) => ({ ...o, [k]: v }));
  const mono = config.mono ? "font-mono text-[13px]" : "font-sans text-[15px]";

  return (
    <div className="space-y-4">
      {config.options && (
        <div className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
          {config.options.map((o) =>
            o.type === "segmented" ? (
              <div key={o.key} className="flex items-center gap-2 text-sm">
                {o.label && <span className="text-muted">{o.label}</span>}
                <Segmented value={String(opts[o.key])} onChange={(v) => set(o.key, v)} options={o.choices} />
              </div>
            ) : o.type === "number" ? (
              <label key={o.key} className="flex items-center gap-2 text-sm">
                <span className="text-muted">{o.label}</span>
                <input type="number" className="input h-8 w-20 font-mono" min={o.min} max={o.max} value={Number(opts[o.key])} onChange={(e) => set(o.key, Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, +e.target.value || 0)))} />
              </label>
            ) : o.type === "text" ? (
              <label key={o.key} className="flex items-center gap-2 text-sm">
                <span className="text-muted">{o.label}</span>
                <input className="input h-8 w-36 font-mono" placeholder={o.placeholder} value={String(opts[o.key])} onChange={(e) => set(o.key, e.target.value)} />
              </label>
            ) : (
              <div key={o.key} className="w-52"><Toggle checked={Boolean(opts[o.key])} onChange={(v) => set(o.key, v)} label={o.label} /></div>
            ),
          )}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={config.inputLabel?.(opts) ?? "Input"} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setInput("")}>Clear</button>}>
          <textarea className={`textarea h-80 resize-none ${mono}`} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel
          title={<span className="flex items-center gap-2">{config.outputLabel?.(opts) ?? "Output"}{config.count && output.text && <span className="chip">{config.count(output.text)}</span>}</span>}
          actions={<CopyButton value={output.text} iconOnly />}
        >
          {output.error ? <p className="h-80 text-sm text-danger">{output.error}</p> : <textarea readOnly className={`textarea h-80 resize-none bg-surface-2/50 ${mono}`} value={output.text} />}
        </Panel>
      </div>
    </div>
  );
}

const lines = (s: string) => s.split(/\r?\n/);

// ---------- Reverse ----------
const reverseCfg: Config = {
  sample: "Hello, world!\nDevyKit runs in your browser.",
  options: [{ key: "mode", type: "segmented", choices: [{ value: "chars", label: "Characters" }, { value: "words", label: "Words" }, { value: "lines", label: "Lines" }, { value: "each", label: "Each line" }], default: "chars" }],
  transform: (s, o) => {
    const rev = (x: string) => [...x].reverse().join("");
    if (o.mode === "words") return lines(s).map((l) => l.split(/(\s+)/).reverse().join("")).join("\n");
    if (o.mode === "lines") return lines(s).reverse().join("\n");
    if (o.mode === "each") return lines(s).map(rev).join("\n");
    return rev(s);
  },
};
export const ReverseText = () => <TransformTool config={reverseCfg} />;

// ---------- Remove line breaks ----------
const unbreakCfg: Config = {
  sample: "This text was copied\nfrom a PDF and has\nline breaks everywhere.\n\nThis is a second\nparagraph.",
  options: [
    { key: "keepParas", type: "toggle", label: "Keep paragraph breaks", default: true },
    { key: "sep", type: "text", label: "Join with", default: " ", placeholder: "space" },
  ],
  transform: (s, o) => {
    const join = (t: string) => lines(t).map((l) => l.trim()).filter(Boolean).join(String(o.sep));
    return o.keepParas ? s.split(/\n\s*\n/).map(join).filter(Boolean).join("\n\n") : join(s);
  },
};
export const RemoveLineBreaks = () => <TransformTool config={unbreakCfg} />;

// ---------- Line numbers ----------
const numberCfg: Config = {
  sample: "apples\nbananas\ncherries\n\ndates",
  mono: true,
  options: [
    { key: "start", type: "number", label: "Start at", default: 1 },
    { key: "fmt", type: "text", label: "Format", default: "{n}. ", placeholder: "{n}. " },
    { key: "pad", type: "toggle", label: "Pad with zeros", default: false },
    { key: "skipEmpty", type: "toggle", label: "Skip empty lines", default: false },
  ],
  transform: (s, o) => {
    const ls = lines(s);
    const total = ls.length + Number(o.start);
    let n = Number(o.start);
    return ls
      .map((l) => {
        if (o.skipEmpty && !l.trim()) return l;
        const num = o.pad ? String(n).padStart(String(total).length, "0") : String(n);
        n++;
        return String(o.fmt).replace(/\{n\}/g, num) + l;
      })
      .join("\n");
  },
};
export const AddLineNumbers = () => <TransformTool config={numberCfg} />;

// ---------- Text ⇄ binary/hex/decimal ----------
const BASES: Record<string, { radix: number; width: number }> = { binary: { radix: 2, width: 8 }, hex: { radix: 16, width: 2 }, decimal: { radix: 10, width: 0 }, octal: { radix: 8, width: 3 } };
const binaryCfg: Config = {
  sample: "Hi 👋",
  mono: true,
  options: [
    { key: "dir", type: "segmented", choices: [{ value: "encode", label: "Text → Code" }, { value: "decode", label: "Code → Text" }], default: "encode" },
    { key: "base", type: "segmented", choices: [{ value: "binary", label: "Binary" }, { value: "hex", label: "Hex" }, { value: "decimal", label: "Decimal" }, { value: "octal", label: "Octal" }], default: "binary" },
  ],
  inputLabel: (o) => (o.dir === "encode" ? "Text" : `${o.base} bytes (space separated)`),
  outputLabel: (o) => (o.dir === "encode" ? `${o.base} (UTF-8 bytes)` : "Text"),
  transform: (s, o) => {
    const { radix, width } = BASES[String(o.base)];
    if (o.dir === "encode") return [...new TextEncoder().encode(s)].map((b) => b.toString(radix).padStart(width, "0")).join(" ");
    const parts = s.trim().split(/[\s,]+/).filter(Boolean);
    const bytes = parts.map((p) => {
      const n = parseInt(p.replace(/^0[xbo]/i, ""), radix);
      if (isNaN(n) || n > 255) throw new Error(`“${p}” isn’t a valid ${o.base} byte.`);
      return n;
    });
    return new TextDecoder().decode(new Uint8Array(bytes));
  },
};
export const TextToBinary = () => <TransformTool config={binaryCfg} />;

// ---------- Caesar / ROT13 ----------
const caesarCfg: Config = {
  sample: "The quick brown fox jumps over the lazy dog.",
  options: [
    { key: "shift", type: "number", label: "Shift", default: 13, min: -25, max: 25 },
    { key: "dir", type: "segmented", choices: [{ value: "enc", label: "Encode" }, { value: "dec", label: "Decode" }], default: "enc" },
  ],
  outputLabel: (o) => (Number(o.shift) === 13 ? "ROT13" : `Shift ${o.shift}`),
  transform: (s, o) => {
    const k = (((o.dir === "dec" ? -1 : 1) * Number(o.shift)) % 26 + 26) % 26;
    return s.replace(/[a-z]/gi, (c) => {
      const b = c <= "Z" ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - b + k) % 26) + b);
    });
  },
};
export const CaesarCipher = () => <TransformTool config={caesarCfg} />;

// ---------- Extractors ----------
const extractor = (re: RegExp, sample: string, noun: string): Config => ({
  sample,
  options: [
    { key: "unique", type: "toggle", label: "Remove duplicates", default: true },
    { key: "sort", type: "toggle", label: "Sort A→Z", default: false },
    { key: "sep", type: "segmented", label: "Separate by", choices: [{ value: "\n", label: "New line" }, { value: ", ", label: "Comma" }, { value: "; ", label: "Semicolon" }], default: "\n" },
  ],
  count: (out) => `${out ? out.split(/\n|, |; /).length : 0} ${noun}`,
  transform: (s, o) => {
    let found = (s.match(re) ?? []).map((x) => x.replace(/[.,;:)\]]+$/, ""));
    if (o.unique) found = [...new Set(found.map((x) => x.toLowerCase()))].map((l) => found.find((x) => x.toLowerCase() === l)!);
    if (o.sort) found.sort((a, b) => a.localeCompare(b));
    return found.join(String(o.sep));
  },
});
export const ExtractEmails = () => (
  <TransformTool config={extractor(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "Contact ada@example.com or sales@example.co.uk.\nCC: Ada@Example.com, grace.hopper+news@navy.mil", "emails")} />
);
export const ExtractUrls = () => (
  <TransformTool config={extractor(/\bhttps?:\/\/[^\s<>"'`]+|\bwww\.[^\s<>"'`]+/gi, "Docs at https://example.com/docs?id=1, mirror www.example.org.\nSee (https://github.com/example/repo) too.", "links")} />
);

// ---------- NATO ----------
const NATO: Record<string, string> = {
  A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India", J: "Juliett", K: "Kilo", L: "Lima", M: "Mike",
  N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo", S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu",
  "0": "Zero", "1": "One", "2": "Two", "3": "Three", "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Niner", ".": "Stop", "-": "Dash",
};
const natoCfg: Config = {
  sample: "DevyKit 42",
  options: [{ key: "layout", type: "segmented", choices: [{ value: "line", label: "One line" }, { value: "list", label: "One per line" }], default: "line" }],
  transform: (s, o) => {
    const words = s.toUpperCase().split(/\s+/).filter(Boolean).map((w) => [...w].map((c) => NATO[c] ?? c).join(" "));
    return o.layout === "list" ? words.map((w) => w.split(" ").join("\n")).join("\n—\n") : words.join("  /  ");
  },
};
export const NatoPhonetic = () => <TransformTool config={natoCfg} />;

// ---------- Repeater ----------
const repeatCfg: Config = {
  sample: "Hello!",
  options: [
    { key: "times", type: "number", label: "Times", default: 5, min: 1, max: 10000 },
    { key: "sep", type: "segmented", label: "Separator", choices: [{ value: "\n", label: "New line" }, { value: " ", label: "Space" }, { value: "", label: "None" }, { value: ", ", label: "Comma" }], default: "\n" },
  ],
  count: (out) => `${out.length.toLocaleString()} chars`,
  transform: (s, o) => Array.from({ length: Number(o.times) }, () => s).join(String(o.sep)),
};
export const TextRepeater = () => <TransformTool config={repeatCfg} />;
