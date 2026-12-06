"use client";

import { useState } from "react";
import { Panel, Segmented } from "./shared";
import { cn } from "@/lib/utils";

/**
 * A small engine for "fill in a few numbers → see results" calculators.
 * Each calculator is a config of fields and a pure compute function.
 */
type Field =
  | { key: string; label: string; type?: "number"; default: number; suffix?: string; prefix?: string; step?: number }
  | { key: string; label: string; type: "choice"; default: string; options: { value: string; label: string }[] };

type Result = { label: string; value: string; big?: boolean; tone?: "good" | "bad" };
type Config = { fields: Field[]; compute: (v: Record<string, number | string>) => Result[]; note?: string };

const n = (x: number, d = 2) => (Number.isFinite(x) ? x.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
const int = (x: number) => (Number.isFinite(x) ? Math.round(x).toLocaleString() : "—");

function CalcTool({ config }: { config: Config }) {
  const [v, setV] = useState<Record<string, number | string>>(() => Object.fromEntries(config.fields.map((f) => [f.key, f.default])));
  const results = config.compute(v);
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Panel title="Inputs">
        <div className="space-y-3">
          {config.fields.map((f) =>
            f.type === "choice" ? (
              <div key={f.key}>
                <span className="label">{f.label}</span>
                <Segmented value={String(v[f.key])} onChange={(x) => setV({ ...v, [f.key]: x })} options={f.options} className="flex-wrap" />
              </div>
            ) : (
              <label key={f.key} className="block">
                <span className="label">{f.label}</span>
                <div className="flex items-center rounded-lg border border-border bg-surface focus-within:border-accent focus-within:ring-4 focus-within:ring-[var(--ring)]">
                  {f.prefix && <span className="pl-3 text-sm text-muted">{f.prefix}</span>}
                  <input type="number" step={f.step ?? "any"} className="h-10 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none" value={Number.isFinite(v[f.key] as number) ? (v[f.key] as number) : ""} onChange={(e) => setV({ ...v, [f.key]: parseFloat(e.target.value) })} />
                  {f.suffix && <span className="pr-3 text-sm text-muted">{f.suffix}</span>}
                </div>
              </label>
            ),
          )}
        </div>
      </Panel>
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          {results.map((r) => (
            <div key={r.label} className={cn("rounded-xl border border-border bg-surface-2/50 px-4 py-3", r.big && "sm:col-span-2")}>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{r.label}</p>
              <p className={cn("mt-0.5 font-mono font-semibold tabular-nums", r.big ? "text-4xl text-accent" : "text-2xl", r.tone === "good" && "text-success", r.tone === "bad" && "text-danger")}>{r.value}</p>
            </div>
          ))}
        </div>
        {config.note && <p className="text-xs text-muted">{config.note}</p>}
      </div>
    </div>
  );
}

const num = (x: number | string) => Number(x);

export const ProfitMargin = () => (
  <CalcTool config={{
    fields: [
      { key: "cost", label: "Cost", default: 40, prefix: "$" },
      { key: "price", label: "Selling price", default: 65, prefix: "$" },
    ],
    compute: ({ cost, price }) => {
      const c = num(cost), p = num(price), profit = p - c;
      return [
        { label: "Gross margin", value: `${n((profit / p) * 100)}%`, big: true },
        { label: "Profit", value: `$${n(profit)}`, tone: profit >= 0 ? "good" : "bad" },
        { label: "Markup", value: `${n((profit / c) * 100)}%` },
      ];
    },
    note: "Margin is profit as a share of the selling price; markup is profit as a share of cost.",
  }} />
);

export const MarkupCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "cost", label: "Cost", default: 25, prefix: "$" },
      { key: "markup", label: "Markup", default: 60, suffix: "%" },
    ],
    compute: ({ cost, markup }) => {
      const c = num(cost), price = c * (1 + num(markup) / 100);
      return [
        { label: "Selling price", value: `$${n(price)}`, big: true },
        { label: "Profit per unit", value: `$${n(price - c)}`, tone: "good" },
        { label: "Resulting margin", value: `${n(((price - c) / price) * 100)}%` },
      ];
    },
  }} />
);

export const BreakEven = () => (
  <CalcTool config={{
    fields: [
      { key: "fixed", label: "Fixed costs (per month)", default: 5000, prefix: "$" },
      { key: "price", label: "Price per unit", default: 49, prefix: "$" },
      { key: "variable", label: "Variable cost per unit", default: 19, prefix: "$" },
    ],
    compute: ({ fixed, price, variable }) => {
      const contribution = num(price) - num(variable);
      const units = num(fixed) / contribution;
      return contribution <= 0
        ? [{ label: "Break-even", value: "Never", big: true, tone: "bad" }, { label: "Why", value: "Price ≤ cost" }]
        : [
          { label: "Break-even units", value: int(Math.ceil(units)), big: true },
          { label: "Break-even revenue", value: `$${n(Math.ceil(units) * num(price))}` },
          { label: "Contribution per unit", value: `$${n(contribution)}`, tone: "good" },
          { label: "Contribution margin", value: `${n((contribution / num(price)) * 100)}%` },
        ];
    },
  }} />
);

export const VatCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "mode", label: "I have the", type: "choice", default: "net", options: [{ value: "net", label: "Price before tax" }, { value: "gross", label: "Price including tax" }] },
      { key: "amount", label: "Amount", default: 100, prefix: "$" },
      { key: "rate", label: "Tax rate", default: 18, suffix: "%" },
    ],
    compute: ({ mode, amount, rate }) => {
      const a = num(amount), r = num(rate) / 100;
      const net = mode === "net" ? a : a / (1 + r), gross = mode === "net" ? a * (1 + r) : a;
      return [
        { label: mode === "net" ? "Price including tax" : "Price before tax", value: `$${n(mode === "net" ? gross : net)}`, big: true },
        { label: "Tax amount", value: `$${n(gross - net)}` },
        { label: mode === "net" ? "Price before tax" : "Price including tax", value: `$${n(mode === "net" ? net : gross)}` },
      ];
    },
    note: "Common rates: UK VAT 20%, EU 19–25%, India GST 5/12/18/28%, Australia GST 10%.",
  }} />
);

const ACTIVITY: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, athlete: 1.9 };
export const BmrCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "sex", label: "Sex", type: "choice", default: "female", options: [{ value: "female", label: "Female" }, { value: "male", label: "Male" }] },
      { key: "age", label: "Age", default: 28, suffix: "years", step: 1 },
      { key: "height", label: "Height", default: 168, suffix: "cm" },
      { key: "weight", label: "Weight", default: 62, suffix: "kg" },
      { key: "activity", label: "Activity", type: "choice", default: "moderate", options: [{ value: "sedentary", label: "Desk" }, { value: "light", label: "Light" }, { value: "moderate", label: "Moderate" }, { value: "active", label: "Active" }, { value: "athlete", label: "Athlete" }] },
    ],
    compute: ({ sex, age, height, weight, activity }) => {
      // Mifflin–St Jeor
      const bmr = 10 * num(weight) + 6.25 * num(height) - 5 * num(age) + (sex === "male" ? 5 : -161);
      const tdee = bmr * ACTIVITY[String(activity)];
      return [
        { label: "Daily calories to maintain", value: `${int(tdee)} kcal`, big: true },
        { label: "BMR (at rest)", value: `${int(bmr)} kcal` },
        { label: "Mild weight loss (−0.25 kg/wk)", value: `${int(tdee - 250)} kcal` },
        { label: "Weight loss (−0.5 kg/wk)", value: `${int(tdee - 500)} kcal` },
        { label: "Weight gain (+0.25 kg/wk)", value: `${int(tdee + 250)} kcal` },
      ];
    },
    note: "Uses the Mifflin–St Jeor equation. An estimate, not medical advice.",
  }} />
);

export const SalaryCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "per", label: "I'm paid", type: "choice", default: "year", options: [{ value: "hour", label: "Hourly" }, { value: "day", label: "Daily" }, { value: "month", label: "Monthly" }, { value: "year", label: "Yearly" }] },
      { key: "amount", label: "Amount", default: 60000, prefix: "$" },
      { key: "hours", label: "Hours per week", default: 40 },
      { key: "days", label: "Days per week", default: 5 },
      { key: "weeks", label: "Paid weeks per year", default: 52 },
    ],
    compute: ({ per, amount, hours, days, weeks }) => {
      const h = num(hours), d = num(days), w = num(weeks), a = num(amount);
      const yearly = per === "hour" ? a * h * w : per === "day" ? a * d * w : per === "month" ? a * 12 : a;
      return [
        { label: "Yearly", value: `$${n(yearly, 0)}`, big: true },
        { label: "Monthly", value: `$${n(yearly / 12)}` },
        { label: "Weekly", value: `$${n(yearly / w)}` },
        { label: "Daily", value: `$${n(yearly / w / d)}` },
        { label: "Hourly", value: `$${n(yearly / w / h)}` },
      ];
    },
    note: "Before tax. Adjust paid weeks if you take unpaid holiday.",
  }} />
);

// =====================================================================
// Round 3
// =====================================================================

export const DiscountCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "price", label: "Original price", default: 80, prefix: "$" },
      { key: "off", label: "Discount", default: 25, suffix: "%" },
      { key: "extra", label: "Extra discount on top", default: 0, suffix: "%" },
      { key: "tax", label: "Sales tax", default: 0, suffix: "%" },
    ],
    compute: ({ price, off, extra, tax }) => {
      const p = num(price), after = p * (1 - num(off) / 100) * (1 - num(extra) / 100), total = after * (1 + num(tax) / 100);
      return [
        { label: "You pay", value: `$${n(total)}`, big: true },
        { label: "You save", value: `$${n(p - after)}`, tone: "good" },
        { label: "Effective discount", value: `${n(((p - after) / p) * 100)}%` },
        { label: "Price before tax", value: `$${n(after)}` },
      ];
    },
    note: "Stacked discounts multiply: 20% then 10% off is 28% off, not 30%.",
  }} />
);

export const SavingsGoal = () => (
  <CalcTool config={{
    fields: [
      { key: "goal", label: "Savings goal", default: 10000, prefix: "$" },
      { key: "have", label: "Already saved", default: 1000, prefix: "$" },
      { key: "months", label: "Months to reach it", default: 24 },
      { key: "rate", label: "Annual interest", default: 4, suffix: "%" },
    ],
    compute: ({ goal, have, months, rate }) => {
      const r = num(rate) / 100 / 12, m = num(months), fv0 = num(have) * (1 + r) ** m, need = num(goal) - fv0;
      const pmt = need <= 0 ? 0 : r ? (need * r) / ((1 + r) ** m - 1) : need / m;
      return [
        { label: "Save each month", value: `$${n(pmt)}`, big: true },
        { label: "Total you put in", value: `$${n(pmt * m + num(have))}` },
        { label: "Interest earned", value: `$${n(Math.max(0, num(goal) - pmt * m - num(have)))}`, tone: "good" },
      ];
    },
  }} />
);

export const RoiCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "cost", label: "Amount invested", default: 5000, prefix: "$" },
      { key: "ret", label: "Amount returned", default: 6800, prefix: "$" },
      { key: "years", label: "Over how many years", default: 2 },
    ],
    compute: ({ cost, ret, years }) => {
      const c = num(cost), r = num(ret), roi = (r - c) / c;
      return [
        { label: "ROI", value: `${n(roi * 100)}%`, big: true, tone: roi >= 0 ? "good" : "bad" },
        { label: "Profit", value: `$${n(r - c)}`, tone: r >= c ? "good" : "bad" },
        { label: "Annualized ROI", value: `${n(((r / c) ** (1 / num(years)) - 1) * 100)}%` },
      ];
    },
  }} />
);

export const CagrCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "start", label: "Starting value", default: 10000, prefix: "$" },
      { key: "end", label: "Ending value", default: 19500, prefix: "$" },
      { key: "years", label: "Years", default: 5 },
    ],
    compute: ({ start, end, years }) => {
      const g = (num(end) / num(start)) ** (1 / num(years)) - 1;
      return [
        { label: "CAGR", value: `${n(g * 100)}%`, big: true, tone: g >= 0 ? "good" : "bad" },
        { label: "Total growth", value: `${n((num(end) / num(start) - 1) * 100)}%` },
        { label: "Years to double at this rate", value: g > 0 ? n(Math.log(2) / Math.log(1 + g), 1) : "—" },
      ];
    },
  }} />
);

export const SipCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "monthly", label: "Monthly investment", default: 5000, prefix: "₹" },
      { key: "rate", label: "Expected annual return", default: 12, suffix: "%" },
      { key: "years", label: "Years", default: 10 },
      { key: "stepup", label: "Yearly step-up", default: 0, suffix: "%" },
    ],
    compute: ({ monthly, rate, years, stepup }) => {
      const r = num(rate) / 100 / 12;
      let value = 0, invested = 0, amt = num(monthly);
      for (let m = 0; m < num(years) * 12; m++) {
        if (m && m % 12 === 0) amt *= 1 + num(stepup) / 100;
        value = (value + amt) * (1 + r);
        invested += amt;
      }
      return [
        { label: "Estimated value", value: `₹${n(value, 0)}`, big: true },
        { label: "Amount invested", value: `₹${n(invested, 0)}` },
        { label: "Estimated returns", value: `₹${n(value - invested, 0)}`, tone: "good" },
      ];
    },
    note: "Assumes a steady return, invested at the start of each month. Real market returns vary.",
  }} />
);

export const InflationCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "amount", label: "Amount today", default: 1000, prefix: "$" },
      { key: "rate", label: "Annual inflation", default: 3, suffix: "%" },
      { key: "years", label: "Years", default: 10 },
    ],
    compute: ({ amount, rate, years }) => {
      const f = (1 + num(rate) / 100) ** num(years);
      return [
        { label: "Will cost in the future", value: `$${n(num(amount) * f)}`, big: true },
        { label: "Today's money will buy", value: `$${n(num(amount) / f)}`, tone: "bad" },
        { label: "Purchasing power lost", value: `${n((1 - 1 / f) * 100)}%` },
      ];
    },
  }} />
);

export const FuelCost = () => (
  <CalcTool config={{
    fields: [
      { key: "unit", label: "Units", type: "choice", default: "metric", options: [{ value: "metric", label: "km · L/100km" }, { value: "us", label: "miles · MPG" }] },
      { key: "dist", label: "Trip distance", default: 350 },
      { key: "eff", label: "Fuel economy", default: 7 },
      { key: "price", label: "Fuel price per litre / gallon", default: 1.8, prefix: "$" },
      { key: "people", label: "Split between", default: 1 },
    ],
    compute: ({ unit, dist, eff, price, people }) => {
      const fuel = unit === "metric" ? (num(dist) * num(eff)) / 100 : num(dist) / num(eff);
      const cost = fuel * num(price);
      return [
        { label: "Trip cost", value: `$${n(cost)}`, big: true },
        { label: unit === "metric" ? "Fuel needed (L)" : "Fuel needed (gal)", value: n(fuel) },
        { label: "Per person", value: `$${n(cost / Math.max(1, num(people)))}` },
        { label: "Round trip", value: `$${n(cost * 2)}` },
      ];
    },
  }} />
);

export const BodyFat = () => (
  <CalcTool config={{
    fields: [
      { key: "sex", label: "Sex", type: "choice", default: "m", options: [{ value: "m", label: "Male" }, { value: "f", label: "Female" }] },
      { key: "height", label: "Height", default: 178, suffix: "cm" },
      { key: "neck", label: "Neck", default: 38, suffix: "cm" },
      { key: "waist", label: "Waist (at navel)", default: 84, suffix: "cm" },
      { key: "hip", label: "Hip (women only)", default: 96, suffix: "cm" },
      { key: "weight", label: "Weight", default: 75, suffix: "kg" },
    ],
    compute: ({ sex, height, neck, waist, hip, weight }) => {
      const h = num(height), bf = sex === "m"
        ? 495 / (1.0324 - 0.19077 * Math.log10(num(waist) - num(neck)) + 0.15456 * Math.log10(h)) - 450
        : 495 / (1.29579 - 0.35004 * Math.log10(num(waist) + num(hip) - num(neck)) + 0.221 * Math.log10(h)) - 450;
      const cat = sex === "m" ? (bf < 6 ? "Essential" : bf < 14 ? "Athletic" : bf < 18 ? "Fit" : bf < 25 ? "Average" : "Above average") : (bf < 14 ? "Essential" : bf < 21 ? "Athletic" : bf < 25 ? "Fit" : bf < 32 ? "Average" : "Above average");
      return [
        { label: "Body fat", value: `${n(bf, 1)}%`, big: true },
        { label: "Category", value: cat },
        { label: "Fat mass", value: `${n((num(weight) * bf) / 100, 1)} kg` },
        { label: "Lean mass", value: `${n(num(weight) * (1 - bf / 100), 1)} kg` },
      ];
    },
    note: "US Navy tape-measure method. Accurate to roughly ±3%. Not medical advice.",
  }} />
);

export const IdealWeight = () => (
  <CalcTool config={{
    fields: [
      { key: "sex", label: "Sex", type: "choice", default: "m", options: [{ value: "m", label: "Male" }, { value: "f", label: "Female" }] },
      { key: "height", label: "Height", default: 175, suffix: "cm" },
    ],
    compute: ({ sex, height }) => {
      const inch = num(height) / 2.54 - 60, m = sex === "m";
      const devine = (m ? 50 : 45.5) + 2.3 * inch, robinson = (m ? 52 : 49) + (m ? 1.9 : 1.7) * inch, miller = (m ? 56.2 : 53.1) + (m ? 1.41 : 1.36) * inch;
      const hm = (num(height) / 100) ** 2;
      return [
        { label: "Healthy BMI range", value: `${n(18.5 * hm, 1)}–${n(24.9 * hm, 1)} kg`, big: true },
        { label: "Devine formula", value: `${n(devine, 1)} kg` },
        { label: "Robinson formula", value: `${n(robinson, 1)} kg` },
        { label: "Miller formula", value: `${n(miller, 1)} kg` },
      ];
    },
    note: "Formulas are rough guides for adults; build and muscle mass matter a lot.",
  }} />
);

export const PaceCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "unit", label: "Distance in", type: "choice", default: "km", options: [{ value: "km", label: "Kilometres" }, { value: "mi", label: "Miles" }] },
      { key: "dist", label: "Distance", default: 10 },
      { key: "h", label: "Hours", default: 0 },
      { key: "m", label: "Minutes", default: 52 },
      { key: "s", label: "Seconds", default: 30 },
    ],
    compute: ({ unit, dist, h, m, s }) => {
      const secs = num(h) * 3600 + num(m) * 60 + num(s), d = num(dist), pace = secs / d;
      const t = (x: number) => { const hh = Math.floor(x / 3600), mm = Math.floor((x % 3600) / 60), ss = Math.round(x % 60); return `${hh ? hh + ":" : ""}${String(mm).padStart(hh ? 2 : 1, "0")}:${String(ss).padStart(2, "0")}`; };
      const km = unit === "km" ? d : d * 1.609344;
      const perKm = secs / km;
      return [
        { label: `Pace per ${unit}`, value: t(pace), big: true },
        { label: "Speed", value: `${n((d / secs) * 3600, 1)} ${unit}/h` },
        { label: "5K at this pace", value: t(perKm * 5) },
        { label: "Half marathon", value: t(perKm * 21.0975) },
        { label: "Marathon", value: t(perKm * 42.195) },
      ];
    },
  }} />
);

export const FreelanceRate = () => (
  <CalcTool config={{
    fields: [
      { key: "income", label: "Take-home income you want (yearly)", default: 60000, prefix: "$" },
      { key: "costs", label: "Business costs (yearly)", default: 6000, prefix: "$" },
      { key: "tax", label: "Tax rate", default: 25, suffix: "%" },
      { key: "weeks", label: "Weeks off per year", default: 6 },
      { key: "hours", label: "Billable hours per week", default: 25 },
    ],
    compute: ({ income, costs, tax, weeks, hours }) => {
      const gross = num(income) / (1 - num(tax) / 100) + num(costs), billable = (52 - num(weeks)) * num(hours);
      const hr = gross / billable;
      return [
        { label: "Minimum hourly rate", value: `$${n(hr)}`, big: true },
        { label: "Day rate (8h)", value: `$${n(hr * 8, 0)}` },
        { label: "Revenue needed", value: `$${n(gross, 0)}` },
        { label: "Billable hours / year", value: int(billable) },
      ];
    },
    note: "Billable hours are usually 50–70% of hours worked; the rest goes to admin and sales.",
  }} />
);

export const OhmsLaw = () => (
  <CalcTool config={{
    fields: [
      { key: "solve", label: "I know", type: "choice", default: "vr", options: [{ value: "vr", label: "Voltage + resistance" }, { value: "vi", label: "Voltage + current" }, { value: "ir", label: "Current + resistance" }] },
      { key: "v", label: "Voltage", default: 12, suffix: "V" },
      { key: "i", label: "Current", default: 0.5, suffix: "A" },
      { key: "r", label: "Resistance", default: 24, suffix: "Ω" },
    ],
    compute: ({ solve, v, i, r }) => {
      let V = num(v), I = num(i), R = num(r);
      if (solve === "vr") I = V / R; else if (solve === "vi") R = V / I; else V = I * R;
      return [
        { label: solve === "vr" ? "Current" : solve === "vi" ? "Resistance" : "Voltage", value: solve === "vr" ? `${n(I, 4)} A` : solve === "vi" ? `${n(R, 2)} Ω` : `${n(V, 3)} V`, big: true },
        { label: "Power", value: `${n(V * I, 3)} W` },
        { label: "V · I · R", value: `${n(V, 2)} V · ${n(I, 3)} A · ${n(R, 1)} Ω` },
      ];
    },
    note: "The field you're solving for is ignored. V = I × R, P = V × I.",
  }} />
);

export const CpmCalc = () => (
  <CalcTool config={{
    fields: [
      { key: "cost", label: "Campaign cost", default: 500, prefix: "$" },
      { key: "imps", label: "Impressions", default: 125000 },
      { key: "clicks", label: "Clicks", default: 1800 },
      { key: "conv", label: "Conversions", default: 45 },
    ],
    compute: ({ cost, imps, clicks, conv }) => [
      { label: "CPM (per 1,000 views)", value: `$${n((num(cost) / num(imps)) * 1000)}`, big: true },
      { label: "CTR", value: `${n((num(clicks) / num(imps)) * 100)}%` },
      { label: "CPC", value: `$${n(num(cost) / num(clicks))}` },
      { label: "Conversion rate", value: `${n((num(conv) / num(clicks)) * 100)}%` },
      { label: "Cost per acquisition", value: `$${n(num(cost) / num(conv))}` },
    ],
  }} />
);

export const ElectricityCost = () => (
  <CalcTool config={{
    fields: [
      { key: "watts", label: "Device power", default: 150, suffix: "W" },
      { key: "hours", label: "Hours used per day", default: 5 },
      { key: "price", label: "Price per kWh", default: 0.17, prefix: "$" },
    ],
    compute: ({ watts, hours, price }) => {
      const kwhDay = (num(watts) * num(hours)) / 1000, c = kwhDay * num(price);
      return [
        { label: "Per month", value: `$${n(c * 30.42)}`, big: true },
        { label: "Per day", value: `$${n(c, 3)}` },
        { label: "Per year", value: `$${n(c * 365)}` },
        { label: "Energy per year", value: `${n(kwhDay * 365, 1)} kWh` },
      ];
    },
  }} />
);

export const DownloadTime = () => (
  <CalcTool config={{
    fields: [
      { key: "size", label: "File size", default: 4.7 },
      { key: "sunit", label: "Size unit", type: "choice", default: "GB", options: ["MB", "GB", "TB"].map((x) => ({ value: x, label: x })) },
      { key: "speed", label: "Connection speed", default: 100 },
      { key: "vunit", label: "Speed unit", type: "choice", default: "Mbps", options: ["Mbps", "Gbps", "MB/s"].map((x) => ({ value: x, label: x })) },
    ],
    compute: ({ size, sunit, speed, vunit }) => {
      const bits = num(size) * { MB: 1e6, GB: 1e9, TB: 1e12 }[sunit as "MB"] * 8;
      const bps = num(speed) * { Mbps: 1e6, Gbps: 1e9, "MB/s": 8e6 }[vunit as "Mbps"];
      const t = bits / bps;
      const f = (x: number) => (x < 60 ? `${n(x, 1)} s` : x < 3600 ? `${Math.floor(x / 60)} min ${Math.round(x % 60)} s` : `${Math.floor(x / 3600)} h ${Math.round((x % 3600) / 60)} min`);
      return [
        { label: "Download time", value: f(t), big: true },
        { label: "Realistic (≈80% speed)", value: f(t / 0.8) },
      ];
    },
  }} />
);

export const ScreenPpi = () => (
  <CalcTool config={{
    fields: [
      { key: "w", label: "Width", default: 2560, suffix: "px" },
      { key: "h", label: "Height", default: 1440, suffix: "px" },
      { key: "d", label: "Diagonal", default: 27, suffix: "in" },
    ],
    compute: ({ w, h, d }) => {
      const diagPx = Math.hypot(num(w), num(h)), ppi = diagPx / num(d), ar = num(w) / num(h);
      const wIn = num(d) * Math.cos(Math.atan(1 / ar)), hIn = wIn / ar;
      return [
        { label: "Pixel density", value: `${n(ppi, 1)} PPI`, big: true },
        { label: "Dot pitch", value: `${n(25.4 / ppi, 4)} mm` },
        { label: "Screen size", value: `${n(wIn * 2.54, 1)} × ${n(hIn * 2.54, 1)} cm` },
        { label: "Total pixels", value: `${n((num(w) * num(h)) / 1e6, 2)} MP` },
      ];
    },
  }} />
);
