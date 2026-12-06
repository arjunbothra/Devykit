"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented, Toggle } from "./shared";
import { cn } from "@/lib/utils";

const SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>/?~",
};
const AMBIGUOUS = /[Il1O0o]/g;
const WORDS = "acorn amber anchor apple arrow aspen atlas autumn badge bamboo banjo beacon berry birch blaze bloom bolt breeze brick brook cabin cactus canyon carbon cedar cherry cider citrus clover cobalt comet coral cosmic crane crisp delta denim dune eagle echo ember fable falcon fern fiesta flint forest fossil frost galaxy garnet glacier granite gravel harbor hazel hollow honey indigo island ivory jasper jungle kayak kernel lagoon lantern lemon lilac linen lotus lunar magnet maple marble meadow meteor mint mosaic nectar noble nova oasis ocean olive onyx orbit orchid otter pebble pepper pilot pine pixel planet plum polar prism quartz quill radar raven reef ripple river rocket saffron sage salmon sierra silver solar spark spruce stone summit tango thunder tiger timber topaz tulip tundra velvet violet walnut willow winter zephyr".split(" ");

function randInt(max: number) {
  // Rejection sampling avoids modulo bias.
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export default function PasswordGenerator() {
  const [mode, setMode] = useState<"password" | "passphrase">("password");
  const [length, setLength] = useState(20);
  const [opts, setOpts] = useState({ upper: true, lower: true, digits: true, symbols: true, noAmbiguous: false });
  const [words, setWords] = useState(5);
  const [sep, setSep] = useState("-");
  const [nonce, setNonce] = useState(0);
  const [history, setHistory] = useState<string[]>([]);

  const pool = (Object.keys(SETS) as (keyof typeof SETS)[])
    .filter((k) => opts[k])
    .map((k) => (opts.noAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k]));
  const chars = pool.join("");

  // Regenerates whenever an option changes or the user asks for a new one.
  const value = useMemo(() => {
    if (mode === "passphrase") return Array.from({ length: words }, () => WORDS[randInt(WORDS.length)]).join(sep);
    if (!chars) return "";
    // Guarantee at least one char from each selected set, then shuffle.
    const out = pool.map((set) => set[randInt(set.length)]);
    while (out.length < length) out.push(chars[randInt(chars.length)]);
    for (let i = out.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out.slice(0, length).join("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, length, chars, words, sep, nonce]);

  const generate = () => {
    if (value) setHistory((h) => [value, ...h.filter((x) => x !== value)].slice(0, 6));
    setNonce((n) => n + 1);
  };

  const entropy = mode === "passphrase" ? words * Math.log2(WORDS.length) : chars ? length * Math.log2(chars.length) : 0;
  const strength = entropy < 40 ? { label: "Weak", tone: "bg-danger", pct: 25 } : entropy < 64 ? { label: "Fair", tone: "bg-amber-500", pct: 50 } : entropy < 100 ? { label: "Strong", tone: "bg-success", pct: 78 } : { label: "Excellent", tone: "bg-success", pct: 100 };

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <code className="min-h-8 flex-1 break-all font-mono text-xl tracking-wide sm:text-2xl">{value || <span className="text-muted">Pick at least one character set</span>}</code>
          <button className="btn-ghost size-10 px-0" onClick={generate} aria-label="Regenerate"><RefreshCw className="size-4" /></button>
          <CopyButton value={value} className="h-10" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className={cn("h-full rounded-full transition-all", strength.tone)} style={{ width: `${strength.pct}%` }} />
          </div>
          <span className="text-sm font-medium">{strength.label}</span>
          <span className="font-mono text-xs text-muted">{Math.round(entropy)} bits</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel title="Options" actions={<Segmented value={mode} onChange={setMode} options={[{ value: "password", label: "Password" }, { value: "passphrase", label: "Passphrase" }]} />}>
          {mode === "password" ? (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between"><span className="label">Length</span><span className="font-mono text-xs">{length}</span></div>
                <input type="range" min={6} max={64} value={length} onChange={(e) => setLength(+e.target.value)} className="w-full" />
              </div>
              <div className="grid gap-x-8 divide-border sm:grid-cols-2">
                <Toggle checked={opts.upper} onChange={(v) => setOpts({ ...opts, upper: v })} label="Uppercase (A–Z)" />
                <Toggle checked={opts.lower} onChange={(v) => setOpts({ ...opts, lower: v })} label="Lowercase (a–z)" />
                <Toggle checked={opts.digits} onChange={(v) => setOpts({ ...opts, digits: v })} label="Numbers (0–9)" />
                <Toggle checked={opts.symbols} onChange={(v) => setOpts({ ...opts, symbols: v })} label="Symbols (!@#…)" />
                <Toggle checked={opts.noAmbiguous} onChange={(v) => setOpts({ ...opts, noAmbiguous: v })} label="Avoid look-alikes (l, 1, O, 0)" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between"><span className="label">Words</span><span className="font-mono text-xs">{words}</span></div>
                <input type="range" min={3} max={10} value={words} onChange={(e) => setWords(+e.target.value)} className="w-full" />
              </div>
              <div>
                <span className="label">Separator</span>
                <Segmented value={sep} onChange={setSep} options={[{ value: "-", label: "-" }, { value: ".", label: "." }, { value: "_", label: "_" }, { value: " ", label: "space" }]} />
              </div>
            </div>
          )}
        </Panel>
        <Panel title="Previous (this session only)">
          {!history.length && <p className="text-sm text-muted">Regenerated passwords stay here until you leave the page.</p>}
          <ul className="space-y-1">
            {history.map((h, i) => (
              <li key={i} className="flex items-center gap-2">
                <code className="flex-1 truncate font-mono text-xs text-muted">{h}</code>
                <CopyButton value={h} iconOnly />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
