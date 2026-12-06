"use client";

import { useState } from "react";
import { Panel, Segmented, Toggle } from "./shared";

const DAY = 86_400_000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return y ? new Date(y, m - 1, d) : null;
};
const today = () => iso(new Date());

/** Calendar difference in years, months and days. */
function ymd(a: Date, b: Date) {
  const [from, to] = a <= b ? [a, b] : [b, a];
  let y = to.getFullYear() - from.getFullYear();
  let m = to.getMonth() - from.getMonth();
  let d = to.getDate() - from.getDate();
  if (d < 0) {
    m--;
    d += new Date(to.getFullYear(), to.getMonth(), 0).getDate();
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  return { y, m, d };
}

function businessDays(a: Date, b: Date) {
  const [from, to] = a <= b ? [a, b] : [b, a];
  let n = 0;
  for (let t = new Date(from); t < to; t.setDate(t.getDate() + 1)) if (t.getDay() % 6 !== 0) n++;
  return n;
}

const plural = (n: number, w: string) => `${n.toLocaleString()} ${w}${n === 1 ? "" : "s"}`;

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 px-3 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-0.5 font-mono text-lg font-medium">{value}</p>
    </div>
  );
}

export default function DateCalculator() {
  const [mode, setMode] = useState<"between" | "add" | "age">("between");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(() => iso(new Date(Date.now() + 100 * DAY)));
  const [inclusive, setInclusive] = useState(false);
  const [amount, setAmount] = useState(30);
  const [unit, setUnit] = useState<"days" | "weeks" | "months" | "years">("days");
  const [sign, setSign] = useState<"+" | "-">("+");
  const [birth, setBirth] = useState("1995-06-15");

  const a = parse(start), b = parse(end);

  return (
    <div className="space-y-4">
      <Segmented value={mode} onChange={setMode} options={[{ value: "between", label: "Between dates" }, { value: "add", label: "Add / subtract" }, { value: "age", label: "Age" }]} />

      {mode === "between" && (
        <Panel>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Start</span><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <label><span className="label">End</span><input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
          <div className="mt-2 w-56"><Toggle checked={inclusive} onChange={setInclusive} label="Include end date" /></div>
          {a && b && (() => {
            const days = Math.round(Math.abs(b.getTime() - a.getTime()) / DAY) + (inclusive ? 1 : 0);
            const { y, m, d } = ymd(a, b);
            return (
              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                <Big label="Days" value={days.toLocaleString()} />
                <Big label="Weeks" value={`${Math.floor(days / 7)}w ${days % 7}d`} />
                <Big label="Business days" value={(businessDays(a, b) + (inclusive && b.getDay() % 6 ? 1 : 0)).toLocaleString()} />
                <Big label="Calendar" value={`${y}y ${m}m ${d}d`} />
              </div>
            );
          })()}
        </Panel>
      )}

      {mode === "add" && (
        <Panel>
          <div className="flex flex-wrap items-end gap-3">
            <label><span className="label">Date</span><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <Segmented value={sign} onChange={setSign} options={[{ value: "+", label: "+" }, { value: "-", label: "−" }]} />
            <label><span className="label">Amount</span><input type="number" className="input w-24 font-mono" value={amount} onChange={(e) => setAmount(+e.target.value || 0)} /></label>
            <Segmented value={unit} onChange={setUnit} options={[{ value: "days", label: "Days" }, { value: "weeks", label: "Weeks" }, { value: "months", label: "Months" }, { value: "years", label: "Years" }]} />
          </div>
          {a && (() => {
            const r = new Date(a);
            const k = sign === "+" ? amount : -amount;
            if (unit === "days") r.setDate(r.getDate() + k);
            if (unit === "weeks") r.setDate(r.getDate() + k * 7);
            if (unit === "months") r.setMonth(r.getMonth() + k);
            if (unit === "years") r.setFullYear(r.getFullYear() + k);
            return (
              <div className="mt-5 rounded-xl bg-accent-soft px-4 py-4">
                <p className="text-sm text-muted">Result</p>
                <p className="text-2xl font-semibold text-accent">{r.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
              </div>
            );
          })()}
        </Panel>
      )}

      {mode === "age" && (
        <Panel>
          <label className="block max-w-xs"><span className="label">Date of birth</span><input type="date" className="input" value={birth} onChange={(e) => setBirth(e.target.value)} /></label>
          {parse(birth) && (() => {
            const bd = parse(birth)!;
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const { y, m, d } = ymd(bd, now);
            let next = new Date(now.getFullYear(), bd.getMonth(), bd.getDate());
            if (next < now) next = new Date(now.getFullYear() + 1, bd.getMonth(), bd.getDate());
            const until = Math.round((next.getTime() - now.getTime()) / DAY);
            const days = Math.round((now.getTime() - bd.getTime()) / DAY);
            return (
              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                <Big label="Age" value={`${y}y ${m}m ${d}d`} />
                <Big label="Total days" value={days.toLocaleString()} />
                <Big label="Total weeks" value={Math.floor(days / 7).toLocaleString()} />
                <Big label="Next birthday" value={until === 0 ? "Today 🎉" : `in ${plural(until, "day")}`} />
              </div>
            );
          })()}
        </Panel>
      )}
    </div>
  );
}
