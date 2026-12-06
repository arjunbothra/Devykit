"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";

/** Map A–Z, a–z, 0–9 onto a run of Unicode "Mathematical Alphanumeric Symbols". */
function alpha(upper: number, lower: number, digit?: number, exceptions: Record<string, string> = {}) {
  return (s: string) =>
    [...s]
      .map((c) => {
        if (exceptions[c]) return exceptions[c];
        const code = c.codePointAt(0)!;
        if (code >= 65 && code <= 90) return String.fromCodePoint(upper + code - 65);
        if (code >= 97 && code <= 122) return String.fromCodePoint(lower + code - 97);
        if (digit !== undefined && code >= 48 && code <= 57) return String.fromCodePoint(digit + code - 48);
        return c;
      })
      .join("");
}

const combine = (mark: string) => (s: string) => [...s].map((c) => (c.trim() ? c + mark : c)).join("");
const mapChars = (from: string, to: string[]) => (s: string) => [...s].map((c) => { const i = from.indexOf(c); return i >= 0 ? to[i] : c; }).join("");

const AZ = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const SMALLCAPS = [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ0123456789"];
const BUBBLE = [..."ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ⓪①②③④⑤⑥⑦⑧⑨"];
const SQUARE = [..."🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉0123456789"];
const UPSIDE_FROM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'\"()[]{}<>_&";
const UPSIDE_TO = [..."ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ꓭƆꓷƎℲ⅁HIſꓘ˥WNOԀῸꓤS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86˙'¡¿,„)(][}{><‾⅋"];

const STYLES: { name: string; fn: (s: string) => string }[] = [
  { name: "Bold", fn: alpha(0x1d400, 0x1d41a, 0x1d7ce) },
  { name: "Italic", fn: alpha(0x1d434, 0x1d44e, undefined, { h: "ℎ" }) },
  { name: "Bold italic", fn: alpha(0x1d468, 0x1d482) },
  { name: "Sans bold", fn: alpha(0x1d5d4, 0x1d5ee, 0x1d7ec) },
  { name: "Sans italic", fn: alpha(0x1d608, 0x1d622) },
  { name: "Script", fn: alpha(0x1d49c, 0x1d4b6, undefined, { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" }) },
  { name: "Bold script", fn: alpha(0x1d4d0, 0x1d4ea) },
  { name: "Fraktur", fn: alpha(0x1d504, 0x1d51e, undefined, { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" }) },
  { name: "Double-struck", fn: alpha(0x1d538, 0x1d552, 0x1d7d8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" }) },
  { name: "Monospace", fn: alpha(0x1d670, 0x1d68a, 0x1d7f6) },
  { name: "Wide", fn: (s) => [...s].map((c) => { const n = c.codePointAt(0)!; return n >= 33 && n <= 126 ? String.fromCodePoint(n + 0xfee0) : c === " " ? "　" : c; }).join("") },
  { name: "Small caps", fn: mapChars(AZ, SMALLCAPS) },
  { name: "Bubble", fn: mapChars(AZ, BUBBLE) },
  { name: "Squared", fn: mapChars(AZ, SQUARE) },
  { name: "Strikethrough", fn: combine("̶") },
  { name: "Underline", fn: combine("̲") },
  { name: "Upside down", fn: (s) => [...s].reverse().map((c) => { const i = UPSIDE_FROM.indexOf(c); return i >= 0 ? UPSIDE_TO[i] : c; }).join("") },
];

export default function FancyText() {
  const [text, setText] = useState("DevyKit makes life easier");
  return (
    <div className="space-y-4">
      <div className="card p-4">
        <input autoFocus className="input h-12 text-base" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type something…" />
        <p className="mt-2 text-xs text-muted">These are real Unicode characters, so they paste anywhere: bios, posts, usernames. Screen readers may read them oddly, so avoid them for important text.</p>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {STYLES.map((s) => {
          const out = s.fn(text);
          return (
            <div key={s.name} className="card flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{s.name}</p>
                <p className="truncate text-lg">{out || "—"}</p>
              </div>
              <CopyButton value={out} iconOnly />
            </div>
          );
        })}
      </div>
    </div>
  );
}
