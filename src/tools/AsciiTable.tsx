"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

const CONTROL = ["NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL", "BS", "TAB", "LF", "VT", "FF", "CR", "SO", "SI", "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB", "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US"];
const DESC: Record<number, string> = { 0: "Null", 7: "Bell", 8: "Backspace", 9: "Horizontal tab", 10: "Line feed (\\n)", 13: "Carriage return (\\r)", 27: "Escape", 32: "Space", 127: "Delete" };

const ROWS = Array.from({ length: 128 }, (_, n) => ({
  n,
  char: n < 32 ? CONTROL[n] : n === 127 ? "DEL" : n === 32 ? "SP" : String.fromCharCode(n),
  control: n < 33 || n === 127,
  desc: DESC[n] ?? (n < 32 ? "Control character" : /[A-Z]/.test(String.fromCharCode(n)) ? "Uppercase letter" : /[a-z]/.test(String.fromCharCode(n)) ? "Lowercase letter" : /\d/.test(String.fromCharCode(n)) ? "Digit" : "Symbol"),
}));

export default function AsciiTable() {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const query = q.trim().toLowerCase();
  const list = ROWS.filter((r) => !query || r.char.toLowerCase() === query || String(r.n) === query || r.n.toString(16) === query.replace(/^0x/, "") || r.desc.toLowerCase().includes(query) || r.char.toLowerCase().includes(query));

  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-2 px-3">
        <Search className="size-4 text-muted" />
        <input className="h-11 flex-1 bg-transparent text-sm outline-none" placeholder="Search a character, code (65, 0x41) or name (“tab”)" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-hidden">
        <div className="max-h-[36rem] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2 text-left text-xs text-muted">
              <tr>{["Char", "Dec", "Hex", "Oct", "Binary", "HTML", "Description"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {list.map((r) => (
                <tr
                  key={r.n}
                  className={cn("cursor-pointer hover:bg-surface-2/60", copied === r.n && "bg-accent-soft")}
                  onClick={() => {
                    if (!r.control) navigator.clipboard?.writeText(String.fromCharCode(r.n));
                    setCopied(r.n);
                    setTimeout(() => setCopied(null), 800);
                  }}
                  title={r.control ? "" : "Click to copy"}
                >
                  <td className={cn("px-3 py-1.5 text-base", r.control && "text-xs text-muted")}>{r.char}</td>
                  <td className="px-3">{r.n}</td>
                  <td className="px-3">{r.n.toString(16).toUpperCase().padStart(2, "0")}</td>
                  <td className="px-3">{r.n.toString(8).padStart(3, "0")}</td>
                  <td className="px-3 text-muted">{r.n.toString(2).padStart(8, "0")}</td>
                  <td className="px-3 text-muted">&amp;#{r.n};</td>
                  <td className="px-3 font-sans text-muted">{copied === r.n && !r.control ? "Copied!" : r.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
