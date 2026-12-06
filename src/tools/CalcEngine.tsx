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
