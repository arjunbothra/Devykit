"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Linear = { kind: "linear"; units: Record<string, number> };
type Temp = { kind: "temp"; units: Record<string, string> };
type Group = (Linear | Temp) & { name: string };

// Linear factors are relative to the base unit (first entry = 1).
const GROUPS: Record<string, Group> = {
  length: { name: "Length", kind: "linear", units: { Meter: 1, Kilometer: 1000, Centimeter: 0.01, Millimeter: 0.001, Mile: 1609.344, Yard: 0.9144, Foot: 0.3048, Inch: 0.0254, "Nautical mile": 1852 } },
  mass: { name: "Mass", kind: "linear", units: { Kilogram: 1, Gram: 0.001, Milligram: 1e-6, "Metric ton": 1000, Pound: 0.45359237, Ounce: 0.028349523125, Stone: 6.35029318 } },
  temp: { name: "Temperature", kind: "temp", units: { Celsius: "°C", Fahrenheit: "°F", Kelvin: "K" } },
  area: { name: "Area", kind: "linear", units: { "Square meter": 1, "Square kilometer": 1e6, Hectare: 1e4, Acre: 4046.8564224, "Square foot": 0.09290304, "Square inch": 0.00064516, "Square mile": 2589988.110336 } },
  volume: { name: "Volume", kind: "linear", units: { Liter: 1, Milliliter: 0.001, "Cubic meter": 1000, "US gallon": 3.785411784, "US cup": 0.2365882365, "US fl oz": 0.0295735295625, "UK gallon": 4.54609, Tablespoon: 0.01478676478125, Teaspoon: 0.00492892159375 } },
  speed: { name: "Speed", kind: "linear", units: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, Knot: 0.514444444, "ft/s": 0.3048 } },
  data: { name: "Data", kind: "linear", units: { Byte: 1, Kilobyte: 1e3, Megabyte: 1e6, Gigabyte: 1e9, Terabyte: 1e12, Kibibyte: 1024, Mebibyte: 1024 ** 2, Gibibyte: 1024 ** 3, Bit: 0.125 } },
  time: { name: "Time", kind: "linear", units: { Second: 1, Millisecond: 0.001, Minute: 60, Hour: 3600, Day: 86400, Week: 604800, Month: 2629746, Year: 31556952 } },
  pressure: { name: "Pressure", kind: "linear", units: { Pascal: 1, Kilopascal: 1000, Bar: 1e5, Atmosphere: 101325, PSI: 6894.757293168, "mmHg": 133.322387415 } },
  energy: { name: "Energy", kind: "linear", units: { Joule: 1, Kilojoule: 1000, Calorie: 4.184, Kilocalorie: 4184, "Watt-hour": 3600, "Kilowatt-hour": 3.6e6, BTU: 1055.05585262 } },
};

const toC = (v: number, u: string) => (u === "Celsius" ? v : u === "Fahrenheit" ? ((v - 32) * 5) / 9 : v - 273.15);
const fromC = (c: number, u: string) => (u === "Celsius" ? c : u === "Fahrenheit" ? (c * 9) / 5 + 32 : c + 273.15);

function convert(g: Group, v: number, from: string, to: string) {
  if (g.kind === "temp") return fromC(toC(v, from), to);
  return (v * g.units[from]) / g.units[to];
}

const fmt = (n: number) => {
  if (!Number.isFinite(n)) return "—";
  if (n !== 0 && (Math.abs(n) >= 1e12 || Math.abs(n) < 1e-6)) return n.toExponential(6);
  return (+n.toPrecision(10)).toLocaleString(undefined, { maximumFractionDigits: 8 });
};

export default function UnitConverter() {
  const [gid, setGid] = useState("length");
  const g = GROUPS[gid];
  const names = Object.keys(g.units);
  const [from, setFrom] = useState(names[0]);
  const [to, setTo] = useState(names[1]);
  const [value, setValue] = useState("1");

  const pickGroup = (id: string) => {
    setGid(id);
    const n = Object.keys(GROUPS[id].units);
    setFrom(n[0]);
    setTo(n[1]);
  };

  const num = parseFloat(value);
  const valid = Number.isFinite(num);
  const result = valid ? convert(g, num, from, to) : NaN;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(GROUPS).map(([id, grp]) => (
          <button
            key={id}
            onClick={() => pickGroup(id)}
            className={cn("rounded-full border px-3 py-1.5 text-sm transition", id === gid ? "border-accent bg-accent-soft font-medium text-accent" : "border-border bg-surface text-muted hover:text-fg")}
          >
            {grp.name}
          </button>
        ))}
      </div>

      <div className="card p-5">
        <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-2">
            <span className="label">From</span>
            <select className="input" value={from} onChange={(e) => setFrom(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
            <input className="input h-14 font-mono text-2xl" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
          <button className="btn-secondary mb-3 size-10 justify-self-center px-0" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap units">
            <ArrowLeftRight className="size-4" />
          </button>
          <div className="space-y-2">
            <span className="label">To</span>
            <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
            <div className="flex h-14 items-center rounded-lg border border-border bg-surface-2/60 px-3 font-mono text-2xl">{fmt(result)}</div>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-border px-4 py-3 text-sm font-medium">{valid ? fmt(num) : "—"} {from} in every unit</div>
        <ul className="grid divide-border sm:grid-cols-2 sm:divide-x">
          {names.map((n) => (
            <li key={n} className={cn("flex justify-between border-b border-border px-4 py-2.5 text-sm", n === to && "bg-accent-soft")}>
              <span className="text-muted">{n}</span>
              <span className="font-mono">{valid ? fmt(convert(g, num, from, n)) : "—"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
