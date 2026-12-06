"use client";

import { useMemo, useState } from "react";
import { Panel, Segmented } from "./shared";
import { cn } from "@/lib/utils";

const money = (n: number, cur = "") => (Number.isFinite(n) ? `${cur}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—");

function Field({ label, value, onChange, suffix, step = "any" }: { label: string; value: number; onChange: (v: number) => void; suffix?: string; step?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="flex items-center rounded-lg border border-border bg-surface focus-within:border-accent focus-within:ring-4 focus-within:ring-[var(--ring)]">
        <input type="number" step={step} className="h-10 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none" value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(parseFloat(e.target.value))} />
        {suffix && <span className="pr-3 text-sm text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

function Big({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("mt-0.5 font-mono text-2xl font-semibold tabular-nums", tone)}>{value}</p>
    </div>
  );
}

// ---------------- BMI ----------------
const BMI_BANDS = [
  { max: 18.5, label: "Underweight", tone: "text-sky-500", bar: "bg-sky-500" },
  { max: 25, label: "Healthy weight", tone: "text-success", bar: "bg-emerald-500" },
  { max: 30, label: "Overweight", tone: "text-amber-500", bar: "bg-amber-500" },
  { max: Infinity, label: "Obesity", tone: "text-danger", bar: "bg-rose-500" },
];

export function BmiCalculator() {
  const [units, setUnits] = useState<"metric" | "imperial">("metric");
  const [cm, setCm] = useState(175);
  const [kg, setKg] = useState(70);
  const [ft, setFt] = useState(5);
  const [inch, setInch] = useState(9);
  const [lb, setLb] = useState(154);

  const m = units === "metric" ? cm / 100 : (ft * 12 + inch) * 0.0254;
  const w = units === "metric" ? kg : lb * 0.45359237;
  const bmi = w / (m * m);
  const band = BMI_BANDS.find((b) => bmi < b.max)!;
  const lo = 18.5 * m * m, hi = 24.9 * m * m;
  const fmtW = (x: number) => (units === "metric" ? `${x.toFixed(1)} kg` : `${(x / 0.45359237).toFixed(0)} lb`);
  const pos = Math.min(100, Math.max(0, ((bmi - 12) / (40 - 12)) * 100));

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Panel title="Your measurements" actions={<Segmented value={units} onChange={setUnits} options={[{ value: "metric", label: "Metric" }, { value: "imperial", label: "Imperial" }]} />}>
        <div className="space-y-3">
          {units === "metric" ? (
            <>
              <Field label="Height" value={cm} onChange={setCm} suffix="cm" />
              <Field label="Weight" value={kg} onChange={setKg} suffix="kg" />
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2"><Field label="Height" value={ft} onChange={setFt} suffix="ft" /><Field label={"\u00a0"} value={inch} onChange={setInch} suffix="in" /></div>
              <Field label="Weight" value={lb} onChange={setLb} suffix="lb" />
            </>
          )}
        </div>
      </Panel>
      <div className="space-y-4">
        <div className="card p-5">
          <p className="text-sm text-muted">Your BMI</p>
          <p className={cn("font-mono text-5xl font-semibold", band?.tone)}>{Number.isFinite(bmi) ? bmi.toFixed(1) : "—"}</p>
          <p className={cn("mt-1 font-medium", band?.tone)}>{Number.isFinite(bmi) ? band.label : ""}</p>
          <div className="relative mt-5">
            <div className="flex h-2.5 overflow-hidden rounded-full">
              <span className="bg-sky-500" style={{ width: `${((18.5 - 12) / 28) * 100}%` }} />
              <span className="bg-emerald-500" style={{ width: `${(6.5 / 28) * 100}%` }} />
              <span className="bg-amber-500" style={{ width: `${(5 / 28) * 100}%` }} />
              <span className="flex-1 bg-rose-500" />
            </div>
            {Number.isFinite(bmi) && <span className="absolute -top-1 size-4.5 -translate-x-1/2 rounded-full border-[3px] border-surface bg-fg shadow" style={{ left: `${pos}%` }} />}
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted"><span>12</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
          </div>
        </div>
        {Number.isFinite(m) && m > 0 && <p className="text-sm text-muted">A healthy weight for your height is roughly <span className="font-medium text-fg">{fmtW(lo)} – {fmtW(hi)}</span>.</p>}
        <p className="text-xs text-muted">BMI is a rough screening measure. It doesn’t account for muscle, age, sex or ethnicity. Talk to a doctor for health advice.</p>
      </div>
    </div>
  );
}

// ---------------- Loan / EMI ----------------
export function LoanCalculator() {
  const [amount, setAmount] = useState(500000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(5);
  const [showAll, setShowAll] = useState(false);

  const n = Math.round(years * 12);
  const r = rate / 100 / 12;
  const emi = r ? (amount * r * (1 + r) ** n) / ((1 + r) ** n - 1) : amount / n;
  const total = emi * n;
  const interest = total - amount;

  const schedule = useMemo(() => {
    const rows: { m: number; principal: number; interest: number; balance: number }[] = [];
    let bal = amount;
    for (let m = 1; m <= n && m <= 600; m++) {
      const i = bal * r;
      const p = emi - i;
      bal = Math.max(0, bal - p);
      rows.push({ m, principal: p, interest: i, balance: bal });
    }
    return rows;
  }, [amount, r, n, emi]);

  const pctInterest = total ? (interest / total) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Panel title="Loan">
          <div className="space-y-3">
            <Field label="Loan amount" value={amount} onChange={setAmount} />
            <Field label="Interest rate (yearly)" value={rate} onChange={setRate} suffix="%" />
            <Field label="Term" value={years} onChange={setYears} suffix="years" />
          </div>
        </Panel>
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Big label="Monthly payment" value={money(emi)} tone="text-accent" />
            <Big label="Total interest" value={money(interest)} />
            <Big label="Total paid" value={money(total)} />
          </div>
          <div className="card p-4">
            <div className="flex h-3 overflow-hidden rounded-full">
              <span className="bg-accent" style={{ width: `${100 - pctInterest}%` }} />
              <span className="bg-fuchsia-400" style={{ width: `${pctInterest}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted"><span><span className="mr-1 inline-block size-2 rounded-full bg-accent" />Principal {Math.round(100 - pctInterest)}%</span><span><span className="mr-1 inline-block size-2 rounded-full bg-fuchsia-400" />Interest {Math.round(pctInterest)}%</span></div>
          </div>
        </div>
      </div>
      {Number.isFinite(emi) && schedule.length > 0 && (
        <Panel title="Amortization schedule" actions={schedule.length > 12 && <button className="btn-ghost h-8 text-xs" onClick={() => setShowAll(!showAll)}>{showAll ? "Show first year" : `Show all ${schedule.length} months`}</button>}>
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-right font-mono text-sm">
              <thead className="sticky top-0 bg-surface text-xs text-muted"><tr><th className="py-1.5 text-left font-medium">Month</th><th className="font-medium">Principal</th><th className="font-medium">Interest</th><th className="font-medium">Balance</th></tr></thead>
              <tbody className="divide-y divide-border">
                {(showAll ? schedule : schedule.slice(0, 12)).map((row) => (
                  <tr key={row.m}><td className="py-1.5 text-left text-muted">{row.m}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.balance)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}

// ---------------- Compound interest ----------------
export function CompoundInterest() {
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(500);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(20);
  const [freq, setFreq] = useState("12");

  const rows = useMemo(() => {
    const k = +freq, r = rate / 100;
    let bal = principal, contributed = principal;
    const out = [{ year: 0, balance: bal, contributed }];
    for (let y = 1; y <= Math.min(years, 100); y++) {
      for (let m = 0; m < 12; m++) {
        bal += monthly;
        contributed += monthly;
        // Apply compounding at the chosen frequency.
        if (((m + 1) * k) % 12 === 0 || k > 12) bal *= (1 + r / k) ** (k > 12 ? k / 12 : 1);
      }
      out.push({ year: y, balance: bal, contributed });
    }
    return out;
  }, [principal, monthly, rate, years, freq]);

  const last = rows[rows.length - 1];
  const maxBal = Math.max(...rows.map((r) => r.balance), 1);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Panel title="Inputs">
          <div className="space-y-3">
            <Field label="Starting amount" value={principal} onChange={setPrincipal} />
            <Field label="Monthly contribution" value={monthly} onChange={setMonthly} />
            <Field label="Annual return" value={rate} onChange={setRate} suffix="%" />
            <Field label="Years" value={years} onChange={setYears} />
            <div><span className="label">Compounded</span><Segmented value={freq} onChange={setFreq} options={[{ value: "1", label: "Yearly" }, { value: "4", label: "Quarterly" }, { value: "12", label: "Monthly" }, { value: "365", label: "Daily" }]} /></div>
          </div>
        </Panel>
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Big label="Final balance" value={money(last.balance)} tone="text-accent" />
            <Big label="You put in" value={money(last.contributed)} />
            <Big label="Growth" value={money(last.balance - last.contributed)} tone="text-success" />
          </div>
          <div className="card p-4">
            <div className="flex h-48 items-end gap-[2px]">
              {rows.slice(1).map((r) => (
                <div key={r.year} className="group relative flex flex-1 flex-col justify-end" style={{ height: "100%" }} title={`Year ${r.year}: ${money(r.balance)}`}>
                  <div className="rounded-t-sm bg-emerald-400/80" style={{ height: `${((r.balance - r.contributed) / maxBal) * 100}%` }} />
                  <div className="bg-accent" style={{ height: `${(r.contributed / maxBal) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted"><span>Year 1</span><span><span className="mr-1 inline-block size-2 rounded-full bg-accent" />Contributions <span className="ml-3 mr-1 inline-block size-2 rounded-full bg-emerald-400" />Growth</span><span>Year {last.year}</span></div>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted">For illustration only, not financial advice. Real returns vary year to year and aren’t guaranteed.</p>
    </div>
  );
}

// ---------------- Tip ----------------
export function TipCalculator() {
  const [bill, setBill] = useState(84.5);
  const [tip, setTip] = useState(15);
  const [people, setPeople] = useState(3);
  const [roundUp, setRoundUp] = useState(false);

  const tipAmt = (bill * tip) / 100;
  let each = (bill + tipAmt) / Math.max(1, people);
  if (roundUp) each = Math.ceil(each);
  const total = each * Math.max(1, people);

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Panel title="Bill">
        <div className="space-y-4">
          <Field label="Bill amount" value={bill} onChange={setBill} />
          <div>
            <span className="label">Tip</span>
            <div className="grid grid-cols-5 gap-1.5">
              {[10, 12, 15, 18, 20].map((t) => <button key={t} onClick={() => setTip(t)} className={cn("rounded-lg border py-2 text-sm", tip === t ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-fg")}>{t}%</button>)}
            </div>
            <input type="range" min={0} max={40} value={tip} onChange={(e) => setTip(+e.target.value)} className="mt-3 w-full" />
            <p className="text-right font-mono text-xs">{tip}%</p>
          </div>
          <Field label="People" value={people} onChange={(v) => setPeople(Math.max(1, Math.round(v || 1)))} step="1" />
          <label className="flex items-center justify-between text-sm">Round up each share <input type="checkbox" checked={roundUp} onChange={(e) => setRoundUp(e.target.checked)} className="size-4 accent-[var(--accent)]" /></label>
        </div>
      </Panel>
      <div className="grid content-start gap-2 sm:grid-cols-2">
        <div className="card p-6 sm:col-span-2">
          <p className="text-sm text-muted">Each person pays</p>
          <p className="font-mono text-5xl font-semibold text-accent">{money(each)}</p>
        </div>
        <Big label="Tip total" value={money(roundUp ? total - bill : tipAmt)} />
        <Big label="Grand total" value={money(total)} />
      </div>
    </div>
  );
}
