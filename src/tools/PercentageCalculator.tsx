"use client";

import { useState } from "react";

const fmt = (n: number) => (Number.isFinite(n) ? (+n.toFixed(6)).toLocaleString(undefined, { maximumFractionDigits: 6 }) : "—");

function Num({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input inputMode="decimal" className="input h-10 w-28 text-center font-mono" value={value} onChange={(e) => onChange(e.target.value)} />;
}

function Row({ children, result, note }: { children: React.ReactNode; result: string; note?: string }) {
  return (
    <div className="card flex flex-wrap items-center gap-x-3 gap-y-2 p-4 text-sm">
      {children}
      <span className="text-muted">=</span>
      <span className="ml-auto rounded-lg bg-accent-soft px-3 py-2 font-mono text-base font-medium text-accent">{result}</span>
      {note && <p className="w-full text-xs text-muted">{note}</p>}
    </div>
  );
}

export default function PercentageCalculator() {
  const [a1, setA1] = useState("15"), [b1, setB1] = useState("240");
  const [a2, setA2] = useState("36"), [b2, setB2] = useState("240");
  const [a3, setA3] = useState("80"), [b3, setB3] = useState("100");
  const [a4, setA4] = useState("49.99"), [b4, setB4] = useState("20");
  const [a5, setA5] = useState("1200"), [b5, setB5] = useState("8");

  const n = (s: string) => parseFloat(s.replace(/,/g, ""));
  const change = ((n(b3) - n(a3)) / Math.abs(n(a3))) * 100;

  return (
    <div className="space-y-3">
      <Row result={fmt((n(a1) / 100) * n(b1))}>What is <Num value={a1} onChange={setA1} /> % of <Num value={b1} onChange={setB1} /></Row>
      <Row result={`${fmt((n(a2) / n(b2)) * 100)}%`}><Num value={a2} onChange={setA2} /> is what % of <Num value={b2} onChange={setB2} /></Row>
      <Row result={`${change > 0 ? "+" : ""}${fmt(change)}%`} note={Number.isFinite(change) ? (change >= 0 ? "Increase" : "Decrease") : undefined}>
        % change from <Num value={a3} onChange={setA3} /> to <Num value={b3} onChange={setB3} />
      </Row>
      <Row result={fmt(n(a4) * (1 - n(b4) / 100))} note={`You save ${fmt((n(a4) * n(b4)) / 100)}`}>
        <Num value={a4} onChange={setA4} /> with a <Num value={b4} onChange={setB4} /> % discount
      </Row>
      <Row result={fmt(n(a5) * (1 + n(b5) / 100))} note={`Increase of ${fmt((n(a5) * n(b5)) / 100)}`}>
        <Num value={a5} onChange={setA5} /> plus <Num value={b5} onChange={setB5} /> %
      </Row>
    </div>
  );
}
