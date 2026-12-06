"use client";

import { useMemo, useState } from "react";
import { format, type SqlLanguage } from "sql-formatter";
import { CopyButton } from "@/components/CopyButton";
import { Panel, Segmented } from "./shared";

const SAMPLE = `select u.id, u.name, count(o.id) as orders, sum(o.total) as revenue from users u left join orders o on o.user_id = u.id where u.created_at >= '2026-01-01' and u.status in ('active','trial') group by u.id, u.name having count(o.id) > 2 order by revenue desc limit 20;`;

const DIALECTS: { value: SqlLanguage; label: string }[] = [
  { value: "sql", label: "Standard SQL" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "sqlite", label: "SQLite" },
  { value: "tsql", label: "SQL Server" },
  { value: "bigquery", label: "BigQuery" },
  { value: "snowflake", label: "Snowflake" },
  { value: "plsql", label: "Oracle PL/SQL" },
];

export default function SqlFormatter() {
  const [sql, setSql] = useState(SAMPLE);
  const [dialect, setDialect] = useState<SqlLanguage>("postgresql");
  const [kwCase, setKwCase] = useState<"upper" | "lower" | "preserve">("upper");
  const [indent, setIndent] = useState("2");
  const [mode, setMode] = useState<"format" | "minify">("format");

  const out = useMemo(() => {
    if (!sql.trim()) return { text: "" };
    if (mode === "minify") {
      // Collapse whitespace outside quoted strings.
      return { text: sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/('(?:[^']|'')*'|"(?:[^"]|"")*")|\s+/g, (m, q) => q ?? " ").replace(/\s*([(),;=<>+*/-])\s*/g, "$1").trim() };
    }
    try {
      return { text: format(sql, { language: dialect, keywordCase: kwCase, tabWidth: indent === "tab" ? 2 : +indent, useTabs: indent === "tab", linesBetweenQueries: 2 }) };
    } catch (e) {
      return { text: "", error: (e as Error).message.split("\n")[0] };
    }
  }, [sql, dialect, kwCase, indent, mode]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-x-5 gap-y-3 p-4">
        <Segmented value={mode} onChange={setMode} options={[{ value: "format", label: "Format" }, { value: "minify", label: "Minify" }]} />
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Dialect</span>
          <select className="input h-8 w-40" value={dialect} onChange={(e) => setDialect(e.target.value as SqlLanguage)}>{DIALECTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select>
        </label>
        {mode === "format" && (
          <>
            <Segmented value={kwCase} onChange={setKwCase} options={[{ value: "upper", label: "UPPER" }, { value: "lower", label: "lower" }, { value: "preserve", label: "Keep" }]} />
            <Segmented value={indent} onChange={setIndent} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }]} />
          </>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="SQL" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setSql("")}>Clear</button>}>
          <textarea className="textarea h-[28rem] resize-none" value={sql} onChange={(e) => setSql(e.target.value)} spellCheck={false} />
        </Panel>
        <Panel title={mode === "format" ? "Formatted" : "Minified"} actions={<CopyButton value={out.text} iconOnly />}>
          {out.error ? <p className="h-[28rem] text-sm text-danger">{out.error}</p> : <pre className="h-[28rem] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed">{out.text}</pre>}
        </Panel>
      </div>
    </div>
  );
}
