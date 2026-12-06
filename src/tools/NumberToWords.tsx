"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const INTL = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion"];

function below1000(n: number, and: boolean): string {
  const h = Math.floor(n / 100), r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} hundred`);
  if (r) {
    const t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : "");
    parts.push(h && and ? `and ${t}` : t);
  }
  return parts.join(" ");
}

/** Short scale (thousand, million…) or Indian system (thousand, lakh, crore). */
function intToWords(n: bigint, system: "intl" | "indian", and: boolean): string {
  if (n === 0n) return "zero";
  if (system === "indian") {
    const parts: string[] = [];
    const crore = n / 10000000n, rest = n % 10000000n;
    if (crore) parts.push(`${intToWords(crore, "indian", and)} crore`);
    const lakh = Number(rest / 100000n), thousand = Number((rest % 100000n) / 1000n), last = Number(rest % 1000n);
    if (lakh) parts.push(`${below1000(lakh, and)} lakh`);
    if (thousand) parts.push(`${below1000(thousand, and)} thousand`);
    if (last) parts.push(below1000(last, and));
    return parts.join(" ");
  }
  const groups: number[] = [];
  let x = n;
  while (x > 0n) { groups.push(Number(x % 1000n)); x /= 1000n; }
  if (groups.length > INTL.length) throw new Error("That number is too large.");
  return groups.map((g, i) => (g ? `${below1000(g, and)}${INTL[i] ? ` ${INTL[i]}` : ""}` : "")).reverse().filter(Boolean).join(" ");
}

function convert(input: string, system: "intl" | "indian", style: "plain" | "cheque" | "ordinal", currency: string, and: boolean) {
  const s = input.replace(/[,\s_]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error("Enter a number like 1234.56");
  const neg = s.startsWith("-");
  const [int, frac = ""] = s.replace("-", "").split(".");
  const intWords = intToWords(BigInt(int), system, and);
  if (style === "ordinal") {
    if (frac) throw new Error("Ordinals need a whole number.");
    const irregular: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
    return intWords.replace(/(\w+)$/, (w) => irregular[w] ?? (w.endsWith("y") ? w.slice(0, -1) + "ieth" : w + "th"));
  }
  if (style === "cheque") {
    const cents = Math.round(Number(`0.${frac || "0"}`) * 100);
    const [major, minor] = currency.split("/");
    const cap = (t: string) => t.replace(/\b\w/g, (c) => c.toUpperCase());
    return `${neg ? "Minus " : ""}${cap(intWords)} ${major}${cents ? ` and ${cap(intToWords(BigInt(cents), "intl", false))} ${minor}` : ""} Only`;
  }
  const fracWords = frac ? ` point ${[...frac].map((d) => ONES[+d]).join(" ")}` : "";
  return `${neg ? "minus " : ""}${intWords}${fracWords}`;
}

export default function NumberToWords() {
  const [input, setInput] = useState("1234567.89");
  const [system, setSystem] = useState<"intl" | "indian">("intl");
  const [style, setStyle] = useState<"plain" | "cheque" | "ordinal">("plain");
  const [currency, setCurrency] = useState("Dollars/Cents");
  const [and, setAnd] = useState(true);

  let out = "", err = "";
  try { out = convert(input, system, style, currency, and); } catch (e) { err = (e as Error).message; }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <input className="input h-14 font-mono text-2xl" inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Segmented value={style} onChange={setStyle} options={[{ value: "plain", label: "Words" }, { value: "cheque", label: "Cheque" }, { value: "ordinal", label: "Ordinal" }]} />
          <Segmented value={system} onChange={setSystem} options={[{ value: "intl", label: "Million / billion" }, { value: "indian", label: "Lakh / crore" }]} />
          <Segmented value={and ? "and" : "no"} onChange={(v) => setAnd(v === "and")} options={[{ value: "and", label: "with “and”" }, { value: "no", label: "without" }]} />
          {style === "cheque" && (
            <select className="input h-8 w-44" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {["Dollars/Cents", "Euros/Cents", "Pounds/Pence", "Rupees/Paise", "Dirhams/Fils"].map((c) => <option key={c} value={c}>{c.replace("/", " / ")}</option>)}
            </select>
          )}
        </div>
      </div>
      <Panel title="In words" actions={<CopyButton value={out} iconOnly />}>
        {err ? <p className="text-sm text-danger">{err}</p> : <p className="text-xl leading-relaxed first-letter:uppercase">{out}</p>}
      </Panel>
    </div>
  );
}
