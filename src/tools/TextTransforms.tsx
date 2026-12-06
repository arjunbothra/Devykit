"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle, usePendingFile } from "./shared";
import { parseCsv } from "./CsvJson";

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

// ---------- Remove duplicate lines ----------
const dedupeCfg: Config = {
  sample: "apple\nbanana\nApple\napple\ncherry\nbanana",
  options: [
    { key: "ignoreCase", type: "toggle", label: "Ignore case", default: false },
    { key: "trim", type: "toggle", label: "Ignore extra spaces", default: true },
  ],
  count: (out) => `${out ? out.split("\n").length : 0} unique`,
  transform: (s, o) => {
    const seen = new Set<string>();
    return lines(s).filter((l) => {
      let k = o.trim ? l.trim().replace(/\s+/g, " ") : l;
      if (o.ignoreCase) k = k.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).join("\n");
  },
};
export const RemoveDuplicateLines = () => <TransformTool config={dedupeCfg} />;

// ---------- Sort lines ----------
const sortCfg: Config = {
  sample: "item 10\nitem 2\nBanana\napple\nitem 1",
  options: [
    { key: "mode", type: "segmented", choices: [{ value: "az", label: "A → Z" }, { value: "za", label: "Z → A" }, { value: "len", label: "Length" }, { value: "shuffle", label: "Shuffle" }], default: "az" },
    { key: "natural", type: "toggle", label: "Natural numbers (2 before 10)", default: true },
  ],
  transform: (s, o) => {
    const ls = lines(s);
    if (o.mode === "shuffle") {
      for (let i = ls.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [ls[i], ls[j]] = [ls[j], ls[i]]; }
      return ls.join("\n");
    }
    const col = new Intl.Collator(undefined, { numeric: Boolean(o.natural), sensitivity: "base" });
    if (o.mode === "len") return ls.sort((a, b) => a.length - b.length || col.compare(a, b)).join("\n");
    ls.sort(col.compare);
    return (o.mode === "za" ? ls.reverse() : ls).join("\n");
  },
};
export const SortLines = () => <TransformTool config={sortCfg} />;

// ---------- Remove empty lines ----------
const emptyCfg: Config = {
  sample: "First line\n\n   \nSecond line\n\n\nThird line",
  options: [{ key: "collapse", type: "toggle", label: "Keep single blank lines between paragraphs", default: false }],
  transform: (s, o) => (o.collapse ? s.replace(/\r?\n[ \t]*(\r?\n[ \t]*)+/g, "\n\n").trim() : lines(s).filter((l) => l.trim()).join("\n")),
};
export const RemoveEmptyLines = () => <TransformTool config={emptyCfg} />;

// ---------- Hashtags and mentions ----------
const hashtagCfg: Config = {
  sample: "Loving the new #DevyKit release! Built by @arjunnnnn_b #privacy #webdev #DevyKit",
  options: [
    { key: "what", type: "segmented", choices: [{ value: "tags", label: "#hashtags" }, { value: "mentions", label: "@mentions" }, { value: "both", label: "Both" }], default: "tags" },
    { key: "unique", type: "toggle", label: "Remove duplicates", default: true },
    { key: "sep", type: "segmented", label: "Separate by", choices: [{ value: " ", label: "Space" }, { value: "\n", label: "New line" }, { value: ", ", label: "Comma" }], default: " " },
  ],
  count: (out) => `${out ? out.split(/\s|, /).filter(Boolean).length : 0} found`,
  transform: (s, o) => {
    const re = o.what === "tags" ? /#[\p{L}\p{N}_]+/gu : o.what === "mentions" ? /@[\w.]+/g : /[#@][\p{L}\p{N}_.]+/gu;
    let found: string[] = s.match(re) ?? [];
    if (o.unique) found = [...new Map(found.map((x) => [x.toLowerCase(), x])).values()];
    return found.join(String(o.sep));
  },
};
export const ExtractHashtags = () => <TransformTool config={hashtagCfg} />;

// ---------- Numbers ----------
const numbersCfg: Config = {
  sample: "Order 1: 3 items at $12.50. Order 2: 7 items at $4. Discount -5, total 1,234.75",
  options: [
    { key: "sep", type: "segmented", label: "Separate by", choices: [{ value: "\n", label: "New line" }, { value: ", ", label: "Comma" }], default: "\n" },
    { key: "stats", type: "toggle", label: "Add sum and average", default: true },
  ],
  transform: (s, o) => {
    const nums = (s.match(/-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g) ?? []).map((n) => parseFloat(n.replace(/,/g, "")));
    if (!nums.length) return "";
    let out = nums.join(String(o.sep));
    if (o.stats) {
      const sum = nums.reduce((a, b) => a + b, 0);
      out += `\n\nCount: ${nums.length}\nSum: ${+sum.toFixed(6)}\nAverage: ${+(sum / nums.length).toFixed(6)}\nMin: ${Math.min(...nums)}\nMax: ${Math.max(...nums)}`;
    }
    return out;
  },
};
export const ExtractNumbers = () => <TransformTool config={numbersCfg} />;

// ---------- Word frequency ----------
const STOPWORDS = new Set("the a an and or but of to in on at for with is are was were be been it this that as by from i you he she we they my your our their not no so if then than its it's".split(" "));
const freqCfg: Config = {
  sample: "The quick brown fox jumps over the lazy dog. The dog sleeps. The fox runs, and the fox hides.",
  mono: true,
  options: [
    { key: "stop", type: "toggle", label: "Skip common words (the, and, of…)", default: true },
    { key: "min", type: "number", label: "Min length", default: 2, min: 1, max: 20 },
    { key: "top", type: "number", label: "Show top", default: 30, min: 1, max: 500 },
  ],
  transform: (s, o) => {
    const words = (s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).filter((w) => w.length >= Number(o.min) && !(o.stop && STOPWORDS.has(w)));
    const freq = new Map<string, number>();
    words.forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
    const total = words.length || 1;
    const rows = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Number(o.top));
    const width = Math.max(4, ...rows.map(([w]) => w.length));
    return rows.map(([w, n]) => `${w.padEnd(width)}  ${String(n).padStart(4)}  ${((n / total) * 100).toFixed(1).padStart(5)}%`).join("\n");
  },
};
export const WordFrequency = () => <TransformTool config={freqCfg} />;

// ---------- Invisible characters ----------
const INVISIBLE: Record<string, string> = {
  "​": "zero-width space", "‌": "zero-width non-joiner", "‍": "zero-width joiner", "⁠": "word joiner", "﻿": "byte-order mark",
  " ": "non-breaking space", "­": "soft hyphen", "᠎": "Mongolian vowel separator", " ": "narrow no-break space", " ": "line separator",
  " ": "paragraph separator", "‎": "left-to-right mark", "‏": "right-to-left mark", "‪": "LTR embedding", "‫": "RTL embedding", "‬": "pop directional", "‭": "LTR override", "‮": "RTL override", "ㅤ": "Hangul filler",
};
const invisibleRe = new RegExp(`[${Object.keys(INVISIBLE).join("")}]`, "g");
const invisibleCfg: Config = {
  sample: "Hello​ world — this‍ text has﻿ hidden characters.",
  options: [
    { key: "mode", type: "segmented", choices: [{ value: "clean", label: "Remove them" }, { value: "show", label: "Show them" }, { value: "report", label: "Report" }], default: "clean" },
    { key: "nbsp", type: "toggle", label: "Turn non-breaking spaces into normal spaces", default: true },
  ],
  count: (out) => out.startsWith("No hidden") ? "clean" : "",
  outputLabel: (o) => (o.mode === "report" ? "What was found" : o.mode === "show" ? "Marked up" : "Cleaned text"),
  transform: (s, o) => {
    const hits = s.match(invisibleRe) ?? [];
    if (o.mode === "report") {
      if (!hits.length) return "No hidden characters found.";
      const counts = new Map<string, number>();
      hits.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1));
      return [...counts.entries()].map(([c, n]) => `U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}  ${INVISIBLE[c]}  ×${n}`).join("\n");
    }
    if (o.mode === "show") return s.replace(invisibleRe, (c) => `⟦U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}⟧`);
    return s.replace(invisibleRe, (c) => (c === " " || c === " " ? (o.nbsp ? " " : c) : ""));
  },
};
export const InvisibleChars = () => <TransformTool config={invisibleCfg} />;

// ---------- Base32 ----------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const base32Cfg: Config = {
  sample: "Hello, DevyKit!",
  mono: true,
  options: [
    { key: "dir", type: "segmented", choices: [{ value: "enc", label: "Encode" }, { value: "dec", label: "Decode" }], default: "enc" },
    { key: "pad", type: "toggle", label: "Padding (=)", default: true },
  ],
  transform: (s, o) => {
    if (o.dir === "enc") {
      const bytes = new TextEncoder().encode(s);
      let bits = 0, val = 0, out = "";
      for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
      if (bits) out += B32[(val << (5 - bits)) & 31];
      return o.pad ? out.padEnd(Math.ceil(out.length / 8) * 8, "=") : out;
    }
    const clean = s.toUpperCase().replace(/[\s=]/g, "");
    let bits = 0, val = 0;
    const out: number[] = [];
    for (const c of clean) {
      const i = B32.indexOf(c);
      if (i < 0) throw new Error(`“${c}” isn’t a Base32 character.`);
      val = (val << 5) | i; bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new TextDecoder().decode(new Uint8Array(out));
  },
};
export const Base32Tool = () => <TransformTool config={base32Cfg} />;

// ---------- Caption formatter ----------
const captionCfg: Config = {
  sample: "New drop is live ✨\n\nThree things I learned this week:\n\n1. Ship small\n2. Ask early\n3. Rest well\n\n#buildinpublic #webdev  #DevyKit #webdev",
  options: [
    { key: "breaks", type: "toggle", label: "Keep blank lines (Instagram-safe)", default: true },
    { key: "tags", type: "segmented", label: "Hashtags", choices: [{ value: "keep", label: "Keep" }, { value: "end", label: "Move to end" }, { value: "remove", label: "Remove" }], default: "end" },
    { key: "dedupe", type: "toggle", label: "Remove duplicate hashtags", default: true },
  ],
  count: (out) => `${[...out].length} chars`,
  transform: (s, o) => {
    let tags: string[] = s.match(/#[\p{L}\p{N}_]+/gu) ?? [];
    if (o.dedupe) tags = [...new Map(tags.map((t) => [t.toLowerCase(), t])).values()];
    let body = o.tags === "keep" ? s : s.replace(/#[\p{L}\p{N}_]+/gu, "");
    body = body.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trimEnd()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    // A lone invisible braille blank keeps empty lines from being collapsed by the app.
    if (o.breaks) body = body.replace(/\n\n/g, "\n⠀\n");
    if (o.tags === "end" && tags.length) body += (o.breaks ? "\n⠀\n" : "\n\n") + tags.join(" ");
    return body;
  },
};
export const CaptionFormatter = () => <TransformTool config={captionCfg} />;

// ---------- Thread splitter ----------
const threadCfg: Config = {
  sample: "Most people think privacy-friendly tools must be slow or limited. They don't have to be. Modern browsers can compress images, merge PDFs, hash files and even render PDF pages without sending a single byte to a server. That is why I built DevyKit: 140+ tools that run entirely on your device. No uploads, no sign-up, no tracking. Try it and tell me what tool you want next.",
  options: [
    { key: "limit", type: "segmented", label: "Limit", choices: [{ value: "280", label: "X (280)" }, { value: "500", label: "Threads (500)" }, { value: "300", label: "Bluesky (300)" }], default: "280" },
    { key: "num", type: "segmented", label: "Numbering", choices: [{ value: "slash", label: "1/5" }, { value: "dot", label: "1." }, { value: "none", label: "None" }], default: "slash" },
  ],
  count: (out) => `${out ? out.split("\n\n———\n\n").length : 0} posts`,
  transform: (s, o) => {
    const limit = Number(o.limit);
    const sentences = s.replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]*\s*/g) ?? [];
    const reserve = o.num === "none" ? 0 : 7;
    const posts: string[] = [];
    let cur = "";
    const push = () => { if (cur.trim()) posts.push(cur.trim()); cur = ""; };
    for (const sent of sentences) {
      if ([...(cur + sent)].length + reserve <= limit) { cur += sent; continue; }
      push();
      if ([...sent].length + reserve <= limit) { cur = sent; continue; }
      // Very long sentence: split on words.
      for (const w of sent.split(" ")) {
        if ([...(cur + w + " ")].length + reserve > limit) push();
        cur += w + " ";
      }
    }
    push();
    const n = posts.length;
    return posts.map((p, i) => (o.num === "slash" ? `${p} ${i + 1}/${n}` : o.num === "dot" ? `${i + 1}. ${p}` : p)).join("\n\n———\n\n");
  },
};
export const ThreadSplitter = () => <TransformTool config={threadCfg} />;

// =====================================================================
// Round 3
// =====================================================================

// ---------- Upside-down text ----------
const FLIP: Record<string, string> = {
  a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u", o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "∀", B: "ᗺ", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "⅁", H: "H", I: "I", J: "ſ", K: "ʞ", L: "˥", M: "W", N: "N", O: "O", P: "Ԁ", Q: "Ό", R: "ᴚ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z",
  "1": "Ɩ", "2": "ᄅ", "3": "Ɛ", "4": "ㄣ", "5": "ϛ", "6": "9", "7": "ㄥ", "8": "8", "9": "6", "0": "0",
  ".": "˙", ",": "'", "'": ",", '"': "„", "?": "¿", "!": "¡", "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "&": "⅋", _: "‾",
};
const upsideCfg: Config = {
  sample: "Hello from DevyKit!",
  options: [{ key: "mode", type: "segmented", choices: [{ value: "flip", label: "Upside down" }, { value: "mirror", label: "Mirrored" }], default: "flip" }],
  transform: (s, o) => (o.mode === "flip" ? [...s].reverse().map((c) => FLIP[c] ?? c).join("") : lines(s).map((l) => [...l].reverse().join("")).join("\n")),
};
export const UpsideDownText = () => <TransformTool config={upsideCfg} />;

// ---------- ROT13 / Atbash ----------
const rotCfg: Config = {
  sample: "Why did the chicken cross the road?",
  options: [{ key: "algo", type: "segmented", choices: [{ value: "rot13", label: "ROT13" }, { value: "rot47", label: "ROT47" }, { value: "atbash", label: "Atbash" }], default: "rot13" }],
  transform: (s, o) => {
    if (o.algo === "rot47") return [...s].map((c) => { const k = c.charCodeAt(0); return k >= 33 && k <= 126 ? String.fromCharCode(33 + ((k + 14) % 94)) : c; }).join("");
    return s.replace(/[a-z]/gi, (c) => {
      const base = c <= "Z" ? 65 : 97, i = c.charCodeAt(0) - base;
      return String.fromCharCode(base + (o.algo === "atbash" ? 25 - i : (i + 13) % 26));
    });
  },
};
export const Rot13 = () => <TransformTool config={rotCfg} />;

// ---------- Text ⇄ hex ----------
const hexCfg: Config = {
  sample: "Hi 👋",
  mono: true,
  options: [
    { key: "dir", type: "segmented", choices: [{ value: "enc", label: "Text → Hex" }, { value: "dec", label: "Hex → Text" }], default: "enc" },
    { key: "sep", type: "segmented", label: "Separator", choices: [{ value: " ", label: "Space" }, { value: "", label: "None" }, { value: "0x", label: "0x" }, { value: "\\x", label: "\\x" }], default: " " },
    { key: "upper", type: "toggle", label: "Uppercase", default: false },
  ],
  transform: (s, o) => {
    if (o.dir === "dec") {
      const clean = s.replace(/0x|\\x|[\s,:-]/gi, "");
      if (/[^0-9a-f]/i.test(clean) || clean.length % 2) throw new Error("That isn’t valid hex (expect pairs of 0–9, a–f).");
      return new TextDecoder().decode(new Uint8Array(clean.match(/../g)?.map((h) => parseInt(h, 16)) ?? []));
    }
    const bytes = [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, "0"));
    const out = o.sep === "0x" || o.sep === "\\x" ? bytes.map((b) => String(o.sep) + b).join(" ") : bytes.join(String(o.sep));
    return o.upper ? out.toUpperCase().replace(/0X/g, "0x").replace(/\\X/g, "\\x") : out;
  },
};
export const TextToHex = () => <TransformTool config={hexCfg} />;

// ---------- Unicode inspector ----------
const uniCfg: Config = {
  sample: "Café ☕ — “ok”\u200b!",
  mono: true,
  count: (out) => `${out ? out.split("\n").length : 0} characters`,
  transform: (s) =>
    [...s].map((c) => {
      const cp = c.codePointAt(0)!;
      const hex = "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
      const bytes = [...new TextEncoder().encode(c)].map((b) => b.toString(16).padStart(2, "0")).join(" ");
      const shown = /\s|\p{Cf}|\p{Cc}/u.test(c) ? "·" : c;
      return `${shown}\t${hex}\tdec ${cp}\tutf-8 ${bytes}\t&#${cp};`;
    }).join("\n"),
};
export const UnicodeInspector = () => <TransformTool config={uniCfg} />;

// ---------- Remove accents ----------
const accentCfg: Config = {
  sample: "Crème brûlée, jalapeño, Zoë, Ångström, façade, naïve",
  options: [{ key: "ascii", type: "toggle", label: "Also replace ß, æ, ø, ł…", default: true }],
  transform: (s, o) => {
    let out = s.normalize("NFD").replace(/\p{M}/gu, "");
    if (o.ascii) out = out.replace(/ß/g, "ss").replace(/æ/g, "ae").replace(/Æ/g, "AE").replace(/ø/g, "o").replace(/Ø/g, "O").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/đ/g, "d").replace(/Đ/g, "D");
    return out;
  },
};
export const RemoveAccents = () => <TransformTool config={accentCfg} />;

// ---------- Smart quotes ----------
const quotesCfg: Config = {
  sample: `"It's done," she said -- and it's 'final'... really.`,
  options: [{ key: "dir", type: "segmented", choices: [{ value: "smart", label: "Make curly" }, { value: "straight", label: "Make straight" }], default: "smart" }],
  transform: (s, o) =>
    o.dir === "straight"
      ? s.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/—/g, "--").replace(/–/g, "-").replace(/…/g, "...")
      : s.replace(/(^|[\s([{-])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s([{-])'/g, "$1‘").replace(/'/g, "’").replace(/---?/g, (m) => (m.length === 3 ? "—" : "—")).replace(/\.\.\./g, "…"),
};
export const SmartQuotes = () => <TransformTool config={quotesCfg} />;

// ---------- Wrap text ----------
const wrapCfg: Config = {
  sample: "DevyKit is a collection of private, in-browser tools. Your files never leave your device, so you can compress images, merge PDFs and format JSON without uploading anything.",
  mono: true,
  options: [
    { key: "width", type: "number", label: "Max width", default: 50, min: 5, max: 500 },
    { key: "hard", type: "toggle", label: "Break long words", default: false },
  ],
  transform: (s, o) => {
    const w = Number(o.width);
    return lines(s).map((para) => {
      const out: string[] = [];
      let cur = "";
      for (let word of para.split(/\s+/).filter(Boolean)) {
        while (o.hard && word.length > w) { if (cur) { out.push(cur); cur = ""; } out.push(word.slice(0, w)); word = word.slice(w); }
        if (!cur) cur = word;
        else if ((cur + " " + word).length <= w) cur += " " + word;
        else { out.push(cur); cur = word; }
      }
      out.push(cur);
      return out.join("\n");
    }).join("\n");
  },
};
export const WrapText = () => <TransformTool config={wrapCfg} />;

// ---------- Prefix / suffix ----------
const affixCfg: Config = {
  sample: "apple\nbanana\ncherry",
  options: [
    { key: "pre", type: "text", label: "Prefix", default: "- ", placeholder: "e.g. - " },
    { key: "suf", type: "text", label: "Suffix", default: "", placeholder: "e.g. ," },
    { key: "skip", type: "toggle", label: "Skip empty lines", default: true },
  ],
  transform: (s, o) => lines(s).map((l) => (o.skip && !l.trim() ? l : `${o.pre}${l}${o.suf}`)).join("\n"),
};
export const PrefixSuffixLines = () => <TransformTool config={affixCfg} />;

// ---------- Shuffle lines ----------
const shuffleCfg: Config = {
  sample: "Alice\nBob\nCharlie\nDiana\nEthan\nFiona",
  options: [{ key: "seed", type: "number", label: "Shuffle #", default: 1, min: 1, max: 9999 }],
  transform: (s, o) => {
    // Seeded so the output is stable while you type; change the number to reshuffle.
    let x = Number(o.seed) * 2654435761 % 4294967296 || 1;
    const rand = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const arr = lines(s).filter((l) => l.trim());
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr.join("\n");
  },
};
export const ShuffleLines = () => <TransformTool config={shuffleCfg} />;

// ---------- List ⇄ delimited ----------
const listCfg: Config = {
  sample: "apple\nbanana\ncherry",
  options: [
    { key: "dir", type: "segmented", choices: [{ value: "join", label: "Lines → list" }, { value: "split", label: "List → lines" }], default: "join" },
    { key: "sep", type: "text", label: "Separator", default: ", " },
    { key: "quote", type: "segmented", label: "Quote", choices: [{ value: "", label: "None" }, { value: "'", label: "'a'" }, { value: '"', label: '"a"' }], default: "" },
  ],
  transform: (s, o) => {
    const q = String(o.quote), sep = String(o.sep) || ",";
    if (o.dir === "split") return s.split(sep.trim() ? new RegExp(`\\s*${sep.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`) : sep).map((x) => x.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean).join("\n");
    return lines(s).map((l) => l.trim()).filter(Boolean).map((l) => q + l + q).join(sep);
  },
};
export const ListConverter = () => <TransformTool config={listCfg} />;

// ---------- Strip HTML ----------
const stripCfg: Config = {
  sample: "<h1>Hello</h1>\n<p>This is <b>bold</b> &amp; <a href=\"#\">a link</a>.</p>\n<script>alert(1)</script>",
  options: [{ key: "breaks", type: "toggle", label: "Keep paragraphs", default: true }],
  transform: (s, o) => {
    const doc = new DOMParser().parseFromString(s, "text/html");
    doc.querySelectorAll("script,style,noscript,template").forEach((n) => n.remove());
    if (o.breaks) doc.querySelectorAll("p,div,br,li,h1,h2,h3,h4,h5,h6,tr,section,article").forEach((n) => n.after("\n"));
    return (doc.body.textContent ?? "").replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
  },
};
export const StripHtml = () => <TransformTool config={stripCfg} />;

// ---------- Remove emojis ----------
const emojiCfg: Config = {
  sample: "Shipped it 🚀🎉 Thanks team 🙌🏽 ❤️ #win",
  count: (out) => `${out.length} chars`,
  options: [{ key: "mode", type: "segmented", choices: [{ value: "remove", label: "Remove emojis" }, { value: "keep", label: "Keep only emojis" }], default: "remove" }],
  transform: (s, o) => {
    const re = /\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\uFE0F|\u200D\p{Extended_Pictographic})*|\p{Regional_Indicator}{2}/gu;
    return o.mode === "keep" ? (s.match(re) ?? []).join("") : s.replace(re, "").replace(/[\uFE0F\u200D]/g, "").replace(/ {2,}/g, " ").trim();
  },
};
export const RemoveEmojis = () => <TransformTool config={emojiCfg} />;

export const ExtractPhones = () => (
  <TransformTool config={extractor(/(?<![\w])\+?\(?\d[\d\s().-]{7,}\d(?!\w)/g, "Call +1 (415) 555-0132 or 020 7946 0958.\nWhatsApp: +91 98765 43210, office 555-0199 ext 2", "numbers")} />
);

// ---------- URL parser ----------
const urlCfg: Config = {
  sample: "https://user:pass@shop.example.com:8080/products/shoes?color=red&size=42&utm_source=x#reviews",
  mono: true,
  transform: (s) => {
    const u = new URL(s.trim());
    const rows: [string, string][] = [["protocol", u.protocol], ["username", u.username], ["password", u.password], ["host", u.hostname], ["port", u.port], ["origin", u.origin], ["path", u.pathname], ["query", u.search], ["hash", u.hash]];
    const params = [...u.searchParams].map(([k, v]) => `  ${k} = ${v}`);
    return rows.filter(([, v]) => v).map(([k, v]) => `${k.padEnd(9)} ${decodeURIComponent(v)}`).join("\n") + (params.length ? `\n\nparameters (${params.length})\n${params.join("\n")}` : "");
  },
};
export const UrlParser = () => <TransformTool config={urlCfg} />;

// ---------- Query string ⇄ JSON ----------
const qsCfg: Config = {
  sample: "q=devykit&page=2&tags=pdf&tags=image&sort=new",
  mono: true,
  options: [{ key: "dir", type: "segmented", choices: [{ value: "toJson", label: "Query → JSON" }, { value: "toQs", label: "JSON → Query" }], default: "toJson" }],
  transform: (s, o) => {
    if (o.dir === "toQs") {
      const obj = JSON.parse(s) as Record<string, unknown>;
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(obj)) (Array.isArray(v) ? v : [v]).forEach((x) => p.append(k, typeof x === "object" ? JSON.stringify(x) : String(x)));
      return p.toString();
    }
    const p = new URLSearchParams(s.trim().replace(/^.*\?/, "").replace(/#.*$/, ""));
    const out: Record<string, string | string[]> = {};
    for (const [k, v] of p) out[k] = k in out ? [...([] as string[]).concat(out[k]), v] : v;
    return JSON.stringify(out, null, 2);
  },
};
export const QueryStringJson = () => <TransformTool config={qsCfg} />;

// ---------- .env → JSON ----------
const envCfg: Config = {
  sample: "# Database\nDB_HOST=localhost\nDB_PORT=5432\nexport API_KEY=\"abc 123\"\nDEBUG=true\nGREETING='hello # not a comment'",
  mono: true,
  options: [
    { key: "dir", type: "segmented", choices: [{ value: "toJson", label: ".env → JSON" }, { value: "toEnv", label: "JSON → .env" }], default: "toJson" },
    { key: "types", type: "toggle", label: "Detect numbers & booleans", default: false },
  ],
  transform: (s, o) => {
    if (o.dir === "toEnv") return Object.entries(JSON.parse(s) as Record<string, unknown>).map(([k, v]) => { const val = String(v); return `${k}=${/[\s#"'=]/.test(val) ? JSON.stringify(val) : val}`; }).join("\n");
    const out: Record<string, unknown> = {};
    for (const raw of lines(s)) {
      const m = raw.match(/^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*)?$/);
      if (!m) continue;
      let v = (m[2] ?? "").trim();
      if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\n/g, "\n").replace(/\\"/g, '"');
      else if (/^'.*'$/.test(v)) v = v.slice(1, -1);
      else v = v.replace(/\s+#.*$/, "");
      out[m[1]] = o.types ? (v === "true" ? true : v === "false" ? false : v !== "" && !isNaN(+v) ? +v : v) : v;
    }
    return JSON.stringify(out, null, 2);
  },
};
export const EnvToJson = () => <TransformTool config={envCfg} />;

// ---------- cURL → fetch ----------
function shellWords(s: string) {
  const out: string[] = [];
  const re = /'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g;
  let m;
  const flat = s.replace(/\\\r?\n/g, " ");
  while ((m = re.exec(flat))) out.push(m[1] ?? m[2]?.replace(/\\(.)/g, "$1") ?? m[3]);
  return out;
}
const curlCfg: Config = {
  sample: `curl -X POST https://api.example.com/v1/items \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer TOKEN" \\\n  -d '{"name":"DevyKit","free":true}'`,
  mono: true,
  options: [{ key: "style", type: "segmented", choices: [{ value: "await", label: "async/await" }, { value: "then", label: ".then()" }], default: "await" }],
  transform: (s, o) => {
    const w = shellWords(s.trim());
    if (w[0] !== "curl") throw new Error("Paste a command that starts with curl");
    let url = "", method = "";
    const headers: Record<string, string> = {};
    let body: string | null = null;
    for (let i = 1; i < w.length; i++) {
      const a = w[i];
      if (a === "-X" || a === "--request") method = w[++i];
      else if (a === "-H" || a === "--header") { const [k, ...v] = w[++i].split(":"); headers[k.trim()] = v.join(":").trim(); }
      else if (["-d", "--data", "--data-raw", "--data-binary", "--json"].includes(a)) { body = w[++i]; if (a === "--json") headers["Content-Type"] ??= "application/json"; }
      else if (a === "-u" || a === "--user") headers.Authorization = `Basic ${btoa(w[++i])}`;
      else if (a === "-A" || a === "--user-agent") headers["User-Agent"] = w[++i];
      else if (a === "-b" || a === "--cookie") headers.Cookie = w[++i];
      else if (!a.startsWith("-") && !url) url = a;
    }
    if (!method) method = body ? "POST" : "GET";
    const opts: string[] = [];
    if (method !== "GET") opts.push(`  method: "${method}",`);
    if (Object.keys(headers).length) opts.push(`  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, "\n  ")},`);
    if (body !== null) {
      let b = JSON.stringify(body);
      try { b = `JSON.stringify(${JSON.stringify(JSON.parse(body), null, 2).replace(/\n/g, "\n  ")})`; } catch { /* not JSON */ }
      opts.push(`  body: ${b},`);
    }
    const call = `fetch(${JSON.stringify(url)}${opts.length ? `, {\n${opts.join("\n")}\n}` : ""})`;
    return o.style === "await" ? `const res = await ${call};\nconst data = await res.json();` : `${call}\n  .then((res) => res.json())\n  .then((data) => console.log(data));`;
  },
};
export const CurlToFetch = () => <TransformTool config={curlCfg} />;

// ---------- Markdown TOC ----------
const tocCfg: Config = {
  sample: "# DevyKit\n\n## Getting started\n### Install\n### First tool\n## Privacy\n## FAQ\n### Is it free?",
  mono: true,
  options: [
    { key: "min", type: "number", label: "From level", default: 2, min: 1, max: 6 },
    { key: "max", type: "number", label: "To level", default: 3, min: 1, max: 6 },
    { key: "style", type: "segmented", choices: [{ value: "-", label: "Bullets" }, { value: "1.", label: "Numbers" }], default: "-" },
  ],
  transform: (s, o) => {
    const used = new Map<string, number>();
    let inCode = false;
    return lines(s).flatMap((l) => {
      if (/^```/.test(l)) inCode = !inCode;
      const m = !inCode && l.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (!m) return [];
      const lvl = m[1].length;
      if (lvl < Number(o.min) || lvl > Number(o.max)) return [];
      let slug = m[2].toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-");
      const n = used.get(slug) ?? 0; used.set(slug, n + 1); if (n) slug += `-${n}`;
      return [`${"  ".repeat(lvl - Number(o.min))}${o.style} [${m[2].replace(/[[\]]/g, "")}](#${slug})`];
    }).join("\n");
  },
};
export const MarkdownToc = () => <TransformTool config={tocCfg} />;

// ---------- JSON → JSON Schema ----------
function schemaOf(v: unknown): Record<string, unknown> {
  if (v === null) return { type: "null" };
  if (Array.isArray(v)) return { type: "array", items: v.length ? schemaOf(v[0]) : {} };
  if (typeof v === "object") {
    const props = Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, schemaOf(x)]));
    return { type: "object", properties: props, required: Object.keys(props) };
  }
  if (typeof v === "number") return { type: Number.isInteger(v) ? "integer" : "number" };
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return { type: "string", format: "date-time" };
    if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(v)) return { type: "string", format: "email" };
    if (/^https?:\/\//.test(v)) return { type: "string", format: "uri" };
  }
  return { type: typeof v };
}
const schemaCfg: Config = {
  sample: '{\n  "id": 42,\n  "name": "Asha",\n  "email": "asha@example.com",\n  "score": 9.5,\n  "tags": ["pdf", "image"],\n  "createdAt": "2026-01-02T10:00:00Z",\n  "address": { "city": "Pune", "zip": "411001" }\n}',
  mono: true,
  transform: (s) => JSON.stringify({ $schema: "https://json-schema.org/draft/2020-12/schema", ...schemaOf(JSON.parse(s)) }, null, 2),
};
export const JsonToSchema = () => <TransformTool config={schemaCfg} />;

// ---------- CSV → SQL ----------
const sqlCfg: Config = {
  sample: "id,name,email,active\n1,Asha,asha@example.com,true\n2,Ben O'Neil,ben@example.com,false",
  mono: true,
  options: [
    { key: "table", type: "text", label: "Table", default: "users" },
    { key: "batch", type: "toggle", label: "One INSERT for all rows", default: true },
    { key: "create", type: "toggle", label: "Add CREATE TABLE", default: false },
  ],
  transform: (s, o) => {
    const [head, ...body] = parseCsv(s.trim(), ",");
    if (!head) return "";
    const cols = head.map((h) => `"${h.trim()}"`).join(", ");
    const val = (v: string) => (v === "" ? "NULL" : /^-?\d+(\.\d+)?$/.test(v) ? v : /^(true|false)$/i.test(v) ? v.toUpperCase() : `'${v.replace(/'/g, "''")}'`);
    const t = `"${String(o.table) || "my_table"}"`;
    const tuples = body.map((r) => `(${head.map((_, i) => val(r[i] ?? "")).join(", ")})`);
    let out = o.batch ? `INSERT INTO ${t} (${cols}) VALUES\n  ${tuples.join(",\n  ")};` : tuples.map((tp) => `INSERT INTO ${t} (${cols}) VALUES ${tp};`).join("\n");
    if (o.create) {
      const type = (i: number) => (body.every((r) => /^-?\d+$/.test(r[i] ?? "")) ? "INTEGER" : body.every((r) => /^-?\d+(\.\d+)?$/.test(r[i] ?? "")) ? "NUMERIC" : body.every((r) => /^(true|false)$/i.test(r[i] ?? "")) ? "BOOLEAN" : "TEXT");
      out = `CREATE TABLE ${t} (\n${head.map((h, i) => `  "${h.trim()}" ${type(i)}`).join(",\n")}\n);\n\n${out}`;
    }
    return out;
  },
};
export const CsvToSql = () => <TransformTool config={sqlCfg} />;

// ---------- JSON → XML ----------
const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const xmlTag = (k: string) => (/^[A-Za-z_][\w.-]*$/.test(k) ? k : "item");
function toXml(v: unknown, tag: string, ind: string): string {
  if (Array.isArray(v)) return v.map((x) => toXml(x, tag, ind)).join("\n");
  if (v !== null && typeof v === "object") {
    const inner = Object.entries(v).map(([k, x]) => toXml(x, xmlTag(k), ind + "  ")).join("\n");
    return `${ind}<${tag}>\n${inner}\n${ind}</${tag}>`;
  }
  return v === null ? `${ind}<${tag}/>` : `${ind}<${tag}>${xmlEsc(String(v))}</${tag}>`;
}
const xmlCfg: Config = {
  sample: '{\n  "book": {\n    "title": "Clean Code",\n    "year": 2008,\n    "authors": { "author": ["Robert Martin"] },\n    "inStock": true\n  }\n}',
  mono: true,
  options: [{ key: "root", type: "text", label: "Root tag", default: "root" }, { key: "decl", type: "toggle", label: "XML declaration", default: true }],
  transform: (s, o) => {
    const v = JSON.parse(s);
    const body = toXml(Array.isArray(v) ? { item: v } : v, xmlTag(String(o.root) || "root"), "");
    return (o.decl ? '<?xml version="1.0" encoding="UTF-8"?>\n' : "") + body;
  },
};
export const JsonToXml = () => <TransformTool config={xmlCfg} />;

// ---------- Sum numbers ----------
const sumCfg: Config = {
  sample: "12.50\n7\n$1,200\n-3.25\n44%",
  mono: true,
  outputLabel: () => "Totals",
  transform: (s) => {
    const nums = (s.match(/-?\d[\d,]*(?:\.\d+)?|-?\.\d+/g) ?? []).map((x) => parseFloat(x.replace(/,/g, ""))).filter(Number.isFinite);
    if (!nums.length) return "No numbers found.";
    const sum = nums.reduce((a, b) => a + b, 0);
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = sorted.length / 2;
    const median = sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
    const mean = sum / nums.length;
    const sd = Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length);
    const f = (x: number) => (+x.toFixed(6)).toLocaleString(undefined, { maximumFractionDigits: 6 });
    return [["Count", nums.length], ["Sum", sum], ["Average", mean], ["Median", median], ["Min", sorted[0]], ["Max", sorted[sorted.length - 1]], ["Range", sorted[sorted.length - 1] - sorted[0]], ["Std. deviation", sd]].map(([k, v]) => `${String(k).padEnd(15)}${f(v as number)}`).join("\n");
  },
};
export const SumNumbers = () => <TransformTool config={sumCfg} />;
