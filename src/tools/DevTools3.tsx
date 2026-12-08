"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { canvasToBlob, cn, downloadBlob } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, Stat, Toggle } from "./shared";

// ================= JSON diff =================
type Change = { path: string; kind: "added" | "removed" | "changed" | "type"; before?: unknown; after?: unknown };
const show = (v: unknown) => (v === undefined ? "" : JSON.stringify(v));
const typeOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);

function diffJson(a: unknown, b: unknown, path: string, out: Change[], sortArrays: boolean) {
  const ta = typeOf(a), tb = typeOf(b);
  if (ta !== tb) { out.push({ path: path || "(root)", kind: "type", before: a, after: b }); return; }
  if (ta === "object") {
    const A = a as Record<string, unknown>, B = b as Record<string, unknown>;
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const p = path ? (/^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`) : k;
      if (!(k in A)) out.push({ path: p, kind: "added", after: B[k] });
      else if (!(k in B)) out.push({ path: p, kind: "removed", before: A[k] });
      else diffJson(A[k], B[k], p, out, sortArrays);
    }
    return;
  }
  if (ta === "array") {
    let A = a as unknown[], B = b as unknown[];
    if (sortArrays) { const key = (x: unknown) => JSON.stringify(x); A = [...A].sort((x, y) => key(x).localeCompare(key(y))); B = [...B].sort((x, y) => key(x).localeCompare(key(y))); }
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
      const p = `${path}[${i}]`;
      if (i >= A.length) out.push({ path: p, kind: "added", after: B[i] });
      else if (i >= B.length) out.push({ path: p, kind: "removed", before: A[i] });
      else diffJson(A[i], B[i], p, out, sortArrays);
    }
    return;
  }
  if (a !== b) out.push({ path: path || "(root)", kind: "changed", before: a, after: b });
}

const SAMPLE_A = `{\n  "name": "DevyKit",\n  "version": "1.2.0",\n  "private": true,\n  "tags": ["tools", "pdf"],\n  "author": { "name": "Ada", "url": "https://example.com" }\n}`;
const SAMPLE_B = `{\n  "name": "DevyKit",\n  "version": "1.3.0",\n  "tags": ["tools", "pdf", "images"],\n  "author": { "name": "Ada Lovelace", "url": "https://example.com" },\n  "license": "MIT"\n}`;

export function JsonDiff() {
  const [a, setA] = useState(SAMPLE_A);
  const [b, setB] = useState(SAMPLE_B);
  const [sortArrays, setSortArrays] = useState(false);
  const result = useMemo(() => {
    let A: unknown, B: unknown;
    try { A = JSON.parse(a); } catch (e) { return { error: `Left side: ${(e as Error).message}` }; }
    try { B = JSON.parse(b); } catch (e) { return { error: `Right side: ${(e as Error).message}` }; }
    const out: Change[] = [];
    diffJson(A, B, "", out, sortArrays);
    return { changes: out };
  }, [a, b, sortArrays]);
  const changes = result.changes ?? [];
  const count = (k: Change["kind"]) => changes.filter((c) => c.kind === k).length;
  const report = changes.map((c) => `${{ added: "+", removed: "-", changed: "~", type: "~" }[c.kind]} ${c.path}${c.kind === "added" ? ` = ${show(c.after)}` : c.kind === "removed" ? ` (was ${show(c.before)})` : `: ${show(c.before)} → ${show(c.after)}`}`).join("\n");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Original (A)"><textarea className="textarea h-72 font-mono text-[13px]" value={a} onChange={(e) => setA(e.target.value)} spellCheck={false} /></Panel>
        <Panel title="Changed (B)"><textarea className="textarea h-72 font-mono text-[13px]" value={b} onChange={(e) => setB(e.target.value)} spellCheck={false} /></Panel>
      </div>
      <ErrorNote>{result.error}</ErrorNote>
      {!result.error && (
        <Panel title={changes.length ? `${changes.length} difference${changes.length > 1 ? "s" : ""}` : "No differences: the JSON is equivalent"} actions={<><Toggle checked={sortArrays} onChange={setSortArrays} label="Ignore array order" /><CopyButton value={report} iconOnly /></>}>
          {changes.length > 0 && (
            <>
              <div className="mb-3 flex flex-wrap gap-2 text-xs">
                <span className="chip border-success/40 text-success">{count("added")} added</span>
                <span className="chip border-danger/40 text-danger">{count("removed")} removed</span>
                <span className="chip border-amber-500/40 text-amber-500">{count("changed") + count("type")} changed</span>
              </div>
              <div className="max-h-[28rem] space-y-1 overflow-auto font-mono text-[13px]">
                {changes.map((c, i) => (
                  <div key={i} className={cn("rounded-md px-2.5 py-1.5", c.kind === "added" ? "bg-success/10" : c.kind === "removed" ? "bg-danger/10" : "bg-amber-500/10")}>
                    <span className={cn("mr-2 font-semibold", c.kind === "added" ? "text-success" : c.kind === "removed" ? "text-danger" : "text-amber-500")}>{c.kind === "added" ? "+" : c.kind === "removed" ? "−" : "~"}</span>
                    <span className="font-medium">{c.path}</span>
                    <span className="break-all text-muted">
                      {c.kind === "added" && <> = {show(c.after)}</>}
                      {c.kind === "removed" && <> (was {show(c.before)})</>}
                      {(c.kind === "changed" || c.kind === "type") && <>: <span className="line-through">{show(c.before)}</span> → <span className="text-fg">{show(c.after)}</span>{c.kind === "type" && " (type changed)"}</>}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}

// ================= Mock data generator =================
const FIRST = ["Aarav", "Maya", "Liam", "Sofia", "Noah", "Zara", "Ethan", "Ananya", "Lucas", "Isla", "Kabir", "Mia", "Leo", "Aisha", "Oliver", "Chloe", "Arjun", "Emma", "Mateo", "Hana", "Ravi", "Nora", "Omar", "Ivy", "Felix", "Priya", "Jonas", "Lea", "Yuki", "Diego"];
const LAST = ["Sharma", "Smith", "Garcia", "Chen", "Patel", "Müller", "Kim", "Silva", "Nguyen", "Brown", "Khan", "Rossi", "Okafor", "Novak", "Haddad", "Tanaka", "Lopez", "Iyer", "Johansson", "Martin", "Singh", "Walker", "Costa", "Dubois", "Ahmed"];
const CITIES = [["Mumbai", "India"], ["Berlin", "Germany"], ["Austin", "United States"], ["Toronto", "Canada"], ["Lisbon", "Portugal"], ["Tokyo", "Japan"], ["Nairobi", "Kenya"], ["Sydney", "Australia"], ["São Paulo", "Brazil"], ["Seoul", "South Korea"], ["Dublin", "Ireland"], ["Bengaluru", "India"], ["Paris", "France"], ["Mexico City", "Mexico"], ["Singapore", "Singapore"]];
const COMPANY_A = ["Blue", "Bright", "North", "Silver", "Rapid", "Green", "Pixel", "Cloud", "Quantum", "Lumen", "Atlas", "Nova"];
const COMPANY_B = ["Labs", "Works", "Systems", "Studio", "Dynamics", "Logistics", "Foods", "Health", "Media", "Analytics", "Partners", "Retail"];
const JOBS = ["Software Engineer", "Product Manager", "Designer", "Data Analyst", "Sales Lead", "Support Specialist", "Marketing Manager", "DevOps Engineer", "Accountant", "HR Partner", "QA Engineer", "Content Writer"];
const WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris".split(" ");
const PRODUCTS = ["Wireless Mouse", "Desk Lamp", "Notebook", "Water Bottle", "Backpack", "Headphones", "Coffee Mug", "Phone Stand", "Keyboard", "Plant Pot", "Sneakers", "Sunglasses"];

const FIELD_TYPES = {
  id: "Row number", uuid: "UUID", firstName: "First name", lastName: "Last name", fullName: "Full name", email: "Email", username: "Username", phone: "Phone",
  company: "Company", jobTitle: "Job title", city: "City", country: "Country", date: "Date (past 2 years)", datetime: "Date & time", age: "Age (18–70)",
  integer: "Integer (1–1000)", price: "Price", boolean: "Boolean", product: "Product name", url: "URL", ipv4: "IPv4 address", color: "Hex colour", sentence: "Sentence", status: "Status",
} as const;
type FieldType = keyof typeof FIELD_TYPES;
type Field = { id: number; name: string; type: FieldType };

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: readonly T[]) => a[rand(a.length)];
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");

function makeRow(fields: Field[], i: number) {
  const first = pick(FIRST), last = pick(LAST), [city, country] = pick(CITIES), company = `${pick(COMPANY_A)} ${pick(COMPANY_B)}`;
  const row: Record<string, string | number | boolean> = {};
  for (const f of fields) {
    const v: string | number | boolean = (() => {
      switch (f.type) {
        case "id": return i + 1;
        case "uuid": return crypto.randomUUID();
        case "firstName": return first;
        case "lastName": return last;
        case "fullName": return `${first} ${last}`;
        case "email": return `${slugify(first)}.${slugify(last)}${rand(90) + 10}@example.com`;
        case "username": return `${slugify(first)}_${slugify(last).slice(0, 4)}${rand(999)}`;
        case "phone": return `+1-555-${String(rand(900) + 100)}-${String(rand(9000) + 1000)}`;
        case "company": return company;
        case "jobTitle": return pick(JOBS);
        case "city": return city;
        case "country": return country;
        case "date": return new Date(Date.now() - rand(730) * 864e5).toISOString().slice(0, 10);
        case "datetime": return new Date(Date.now() - rand(730 * 864e5)).toISOString().slice(0, 19) + "Z";
        case "age": return 18 + rand(53);
        case "integer": return 1 + rand(1000);
        case "price": return +(rand(50000) / 100 + 1).toFixed(2);
        case "boolean": return Math.random() < 0.5;
        case "product": return pick(PRODUCTS);
        case "url": return `https://${slugify(company)}.example.com`;
        case "ipv4": return `${rand(223) + 1}.${rand(256)}.${rand(256)}.${rand(254) + 1}`;
        case "color": return `#${rand(0xffffff).toString(16).padStart(6, "0")}`;
        case "sentence": { const s = Array.from({ length: 6 + rand(8) }, () => pick(WORDS)).join(" "); return s[0].toUpperCase() + s.slice(1) + "."; }
        case "status": return pick(["active", "pending", "inactive", "archived"]);
      }
    })();
    row[f.name || f.type] = v;
  }
  return row;
}

const csvCell = (v: unknown) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const sqlVal = (v: unknown) => (typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : `'${String(v).replace(/'/g, "''")}'`);
let fieldId = 100;
const DEFAULT_FIELDS: Field[] = [
  { id: 1, name: "id", type: "id" }, { id: 2, name: "name", type: "fullName" }, { id: 3, name: "email", type: "email" },
  { id: 4, name: "company", type: "company" }, { id: 5, name: "city", type: "city" }, { id: 6, name: "signed_up", type: "date" }, { id: 7, name: "active", type: "boolean" },
];

export function MockData() {
  const [fields, setFields] = useState<Field[]>(DEFAULT_FIELDS);
  const [count, setCount] = useState(25);
  const [format, setFormat] = useState<"json" | "csv" | "sql">("json");
  const [table, setTable] = useState("users");
  const [seed, setSeed] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- `seed` re-rolls the random data on demand
  const rows = useMemo(() => Array.from({ length: Math.min(10000, Math.max(1, count)) }, (_, i) => makeRow(fields, i)), [fields, count, seed]);
  const output = useMemo(() => {
    if (format === "json") return JSON.stringify(rows, null, 2);
    const cols = fields.map((f) => f.name || f.type);
    if (format === "csv") return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n");
    const t = table.replace(/[^\w]/g, "") || "data";
    return rows.map((r) => `INSERT INTO ${t} (${cols.join(", ")}) VALUES (${cols.map((c) => sqlVal(r[c])).join(", ")});`).join("\n");
  }, [rows, format, fields, table]);
  const update = (id: number, patch: Partial<Field>) => setFields((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <Panel title="Fields" actions={<button className="btn-ghost h-8 text-xs" onClick={() => setFields((f) => [...f, { id: fieldId++, name: `field_${f.length + 1}`, type: "sentence" }])}><Plus className="size-3.5" /> Add</button>}>
          <div className="space-y-2">
            {fields.map((f) => (
              <div key={f.id} className="flex gap-1.5">
                <input className="input h-9 min-w-0 flex-1 font-mono text-xs" value={f.name} onChange={(e) => update(f.id, { name: e.target.value })} aria-label="Field name" />
                <select className="input h-9 w-40 text-xs" value={f.type} onChange={(e) => update(f.id, { type: e.target.value as FieldType })} aria-label="Field type">
                  {Object.entries(FIELD_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className="btn-ghost size-9 shrink-0 px-0" aria-label="Remove field" disabled={fields.length < 2} onClick={() => setFields((fs) => fs.filter((x) => x.id !== f.id))}><Trash2 className="size-3.5" /></button>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Output">
          <div className="space-y-3">
            <label className="block"><span className="label">Rows (max 10,000)</span><input type="number" min={1} max={10000} className="input mt-1" value={count} onChange={(e) => setCount(+e.target.value || 1)} /></label>
            <Segmented value={format} onChange={setFormat} options={[{ value: "json", label: "JSON" }, { value: "csv", label: "CSV" }, { value: "sql", label: "SQL" }]} />
            {format === "sql" && <label className="block"><span className="label">Table name</span><input className="input mt-1 font-mono" value={table} onChange={(e) => setTable(e.target.value)} /></label>}
            <p className="text-xs text-muted">All data is made up. Emails use example.com and phone numbers use the 555 range, so nothing reaches a real person.</p>
          </div>
        </Panel>
      </div>
      <Panel title={`${rows.length.toLocaleString()} rows`} actions={<>
        <button className="btn-ghost h-8 text-xs" onClick={() => setSeed((s) => s + 1)}><RefreshCw className="size-3.5" /> Regenerate</button>
        <CopyButton value={output} iconOnly />
        <button className="btn-ghost size-8 px-0" aria-label="Download" onClick={() => downloadBlob(new Blob([output], { type: "text/plain" }), `mock-data.${format}`)}><Download className="size-4" /></button>
      </>}>
        <textarea readOnly className="textarea h-[34rem] font-mono text-[12px]" value={output.length > 400_000 ? output.slice(0, 400_000) + "\n… (preview cut; download for the full file)" : output} />
      </Panel>
    </div>
  );
}

// ================= HTML / CSS / JS playground =================
const PG_KEY = "dk:playground";
const PG_DEFAULT = {
  html: `<main>\n  <h1>Hello, playground 👋</h1>\n  <p>Edit the HTML, CSS and JavaScript. The preview updates as you type.</p>\n  <button id="btn">Click me</button>\n</main>`,
  css: `body {\n  font-family: system-ui, sans-serif;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: linear-gradient(135deg, #eef2ff, #fdf2f8);\n}\nbutton {\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 10px;\n  background: #6d5efc;\n  color: white;\n  font-size: 15px;\n  cursor: pointer;\n}`,
  js: `let clicks = 0;\ndocument.getElementById("btn").addEventListener("click", () => {\n  clicks++;\n  console.log("Clicked", clicks, "times");\n});`,
};
const BRIDGE = `<script>(function(){var s=function(t,a){try{parent.postMessage({__dk:1,t:t,a:[].map.call(a,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}})},"*")}catch(e){}};["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){s(k,arguments);o.apply(console,arguments)}});addEventListener("error",function(e){var j=document.getElementById("__dkjs"),o=j?j.dataset.line*1:0;s("error",[e.message+(e.lineno&&e.lineno>o?" (line "+(e.lineno-o)+")":"")])});addEventListener("unhandledrejection",function(e){s("error",["Unhandled promise rejection: "+(e.reason&&e.reason.message||e.reason)])})})()<\/script>`;

export function CodePlayground() {
  const [code, setCode] = useState(() => { try { const saved = localStorage.getItem(PG_KEY); return saved ? { ...PG_DEFAULT, ...JSON.parse(saved) } as typeof PG_DEFAULT : PG_DEFAULT; } catch { return PG_DEFAULT; } });
  const [tab, setTab] = useState<"html" | "css" | "js">("html");
  const [auto, setAuto] = useState(true);
  const [doc, setDoc] = useState("");
  const [runs, setRuns] = useState(0);
  const [logs, setLogs] = useState<{ t: string; a: string[] }[]>([]);
  const frame = useRef<HTMLIFrameElement>(null);

  const build = (c = code) => {
    const head = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${BRIDGE}<style>${c.css}</style></head><body>${c.html}`;
    // Errors report page line numbers; data-line lets the bridge make them relative to the JS panel.
    const offset = head.split("\n").length;
    return `${head}<script id="__dkjs" data-line="${offset}">\n${c.js.replace(/<\/script/gi, "<\\/script")}<\/script></body></html>`;
  };
  const run = () => { setLogs([]); setDoc(build()); setRuns((n) => n + 1); };

  useEffect(() => {
    localStorage.setItem(PG_KEY, JSON.stringify(code));
    if (!auto) return;
    const t = setTimeout(() => { setLogs([]); setDoc(build(code)); }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, auto]);

  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.source === frame.current?.contentWindow && e.data?.__dk) setLogs((l) => [...l.slice(-199), { t: e.data.t, a: e.data.a }]); };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget, s = el.selectionStart, en = el.selectionEnd, v = el.value;
      const next = v.slice(0, s) + "  " + v.slice(en);
      setCode((c) => ({ ...c, [tab]: next }));
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 2; });
    }
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); run(); }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="card flex min-h-[32rem] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          <Segmented value={tab} onChange={setTab} options={[{ value: "html", label: "HTML" }, { value: "css", label: "CSS" }, { value: "js", label: "JavaScript" }]} />
          <div className="ml-auto flex items-center gap-1">
            <Toggle checked={auto} onChange={setAuto} label="Auto-run" />
            <button className="btn-primary h-8 text-xs" onClick={run} title="Run (Ctrl/⌘ + Enter)"><Play className="size-3.5" /> Run</button>
          </div>
        </div>
        <textarea className="min-h-0 flex-1 resize-none bg-transparent p-4 font-mono text-[13px] leading-relaxed outline-none" spellCheck={false} value={code[tab]} onChange={(e) => setCode((c) => ({ ...c, [tab]: e.target.value }))} onKeyDown={onKey} aria-label={`${tab} code`} />
        <div className="flex items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted">
          <span className="flex-1">Saved in this browser.</span>
          <button className="btn-ghost h-7 text-xs" onClick={() => { if (confirm("Reset all three editors to the example?")) setCode(PG_DEFAULT); }}>Reset</button>
          <button className="btn-ghost h-7 text-xs" onClick={() => downloadBlob(new Blob([build().replace(BRIDGE, "")], { type: "text/html" }), "playground.html")}><Download className="size-3.5" /> HTML file</button>
        </div>
      </section>
      <div className="flex min-h-[32rem] flex-col gap-4">
        <section className="card flex-1 overflow-hidden bg-white">
          <iframe key={runs} ref={frame} title="Preview" sandbox="allow-scripts allow-modals allow-forms" srcDoc={doc} className="size-full min-h-80 bg-white" />
        </section>
        <Panel title={`Console${logs.length ? ` (${logs.length})` : ""}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setLogs([])}>Clear</button>}>
          <div className="max-h-44 min-h-16 overflow-auto font-mono text-[12px]">
            {!logs.length ? <p className="text-muted">console.log output appears here.</p> : logs.map((l, i) => (
              <div key={i} className={cn("border-b border-border/60 py-1", l.t === "error" && "text-danger", l.t === "warn" && "text-amber-500")}>{l.a.join(" ")}</div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ================= Subnet calculator =================
const ipToInt = (ip: string) => { const p = ip.trim().split("."); if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return p.reduce((a, x) => (a << 8) + +x, 0) >>> 0; };
const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
const toBin = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, "0")).join(".");

export function SubnetCalc() {
  const [input, setInput] = useState("192.168.1.10/24");
  const [split, setSplit] = useState(0);
  const r = useMemo(() => {
    const m = input.trim().match(/^([\d.]+)\s*(?:\/\s*(\d{1,2})|\s+([\d.]+))?$/);
    if (!m) return { error: "Enter an address like 192.168.1.10/24 or 10.0.0.1 255.255.0.0" };
    const ip = ipToInt(m[1]);
    if (ip === null) return { error: "That isn’t a valid IPv4 address." };
    let prefix = m[2] !== undefined ? +m[2] : 24;
    if (m[3]) {
      const mask = ipToInt(m[3]);
      if (mask === null) return { error: "That subnet mask isn’t valid." };
      const bits = toBin(mask).replace(/\./g, "");
      if (!/^1*0*$/.test(bits)) return { error: "A subnet mask must be ones followed by zeros, like 255.255.255.0." };
      prefix = bits.indexOf("0") === -1 ? 32 : bits.indexOf("0");
    }
    if (prefix > 32) return { error: "The prefix must be between 0 and 32." };
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ip & mask) >>> 0, broadcast = (network | ~mask) >>> 0;
    const total = 2 ** (32 - prefix);
    const usable = prefix >= 31 ? total : total - 2;
    const first = prefix >= 31 ? network : network + 1, last = prefix >= 31 ? broadcast : broadcast - 1;
    const a = ip >>> 24, b = (ip >>> 16) & 255;
    const cls = a < 128 ? "A" : a < 192 ? "B" : a < 224 ? "C" : a < 240 ? "D (multicast)" : "E (reserved)";
    const scope = a === 10 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) ? "Private (RFC 1918)" : a === 127 ? "Loopback" : a === 169 && b === 254 ? "Link-local" : a === 100 && b >= 64 && b < 128 ? "Carrier-grade NAT" : a >= 224 ? "Multicast / reserved" : "Public";
    return { ip, prefix, mask, network, broadcast, total, usable, first, last, cls, scope };
  }, [input]);

  const subnets = useMemo(() => {
    if (!("network" in r) || r.network === undefined || !split) return [];
    const p = r.prefix + split;
    if (p > 32) return [];
    const size = 2 ** (32 - p);
    return Array.from({ length: Math.min(256, 2 ** split) }, (_, i) => { const n = (r.network + i * size) >>> 0; return { cidr: `${intToIp(n)}/${p}`, first: intToIp(p >= 31 ? n : n + 1), last: intToIp(p >= 31 ? n + size - 1 : n + size - 2), hosts: p >= 31 ? size : size - 2 }; });
  }, [r, split]);

  return (
    <div className="space-y-4">
      <Panel title="IPv4 address and prefix">
        <input className="input font-mono text-base" value={input} onChange={(e) => setInput(e.target.value)} placeholder="192.168.1.10/24" spellCheck={false} />
        <div className="mt-2 flex flex-wrap gap-1.5">{["10.0.0.0/8", "172.16.5.4/20", "192.168.1.10/24", "192.168.1.130/26", "203.0.113.7/30"].map((x) => <button key={x} className="chip font-mono" onClick={() => setInput(x)}>{x}</button>)}</div>
      </Panel>
      {"error" in r ? <ErrorNote>{r.error}</ErrorNote> : (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Stat label="Network" value={`${intToIp(r.network!)}/${r.prefix}`} />
            <Stat label="Broadcast" value={intToIp(r.broadcast!)} />
            <Stat label="Usable hosts" value={r.usable!.toLocaleString()} />
            <Stat label="Total addresses" value={r.total!.toLocaleString()} />
          </div>
          <Panel title="Details">
            <div className="grid gap-x-8 gap-y-1.5 font-mono text-sm md:grid-cols-2">
              {[["Address", intToIp(r.ip!)], ["Subnet mask", intToIp(r.mask!)], ["Wildcard mask", intToIp(~r.mask! >>> 0)], ["First host", intToIp(r.first!)], ["Last host", intToIp(r.last!)], ["Host range", `${intToIp(r.first!)} – ${intToIp(r.last!)}`], ["Class", r.cls!], ["Type", r.scope!], ["Address (binary)", toBin(r.ip!)], ["Mask (binary)", toBin(r.mask!)]].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 border-b border-border/60 py-1"><span className="font-sans text-xs text-muted">{k}</span><span className="break-all text-right">{v}</span></div>
              ))}
            </div>
          </Panel>
          <Panel title="Split into smaller subnets" actions={<select className="input h-8 w-44 text-xs" value={split} onChange={(e) => setSplit(+e.target.value)}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].filter((s) => r.prefix! + s <= 32).map((s) => <option key={s} value={s}>{s ? `${2 ** s} subnets (/${r.prefix! + s})` : "Don’t split"}</option>)}</select>}>
            {!subnets.length ? <p className="text-sm text-muted">Pick how many equal subnets to divide this network into.</p> : (
              <div className="max-h-80 overflow-auto">
                <table className="w-full font-mono text-xs"><thead className="text-left text-muted"><tr><th className="py-1">Subnet</th><th>First host</th><th>Last host</th><th className="text-right">Hosts</th></tr></thead>
                  <tbody>{subnets.map((s) => <tr key={s.cidr} className="border-t border-border/60"><td className="py-1">{s.cidr}</td><td>{s.first}</td><td>{s.last}</td><td className="text-right">{s.hosts.toLocaleString()}</td></tr>)}</tbody></table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

// ================= .gitignore generator =================
const GITIGNORE: Record<string, string> = {
  "Node.js": "node_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\npnpm-debug.log*\n.npm/\n.yarn/cache/\n.pnp.*\ncoverage/\n*.tsbuildinfo\n.eslintcache",
  "Next.js": ".next/\nout/\nnext-env.d.ts\n.vercel/",
  "React / Vite": "dist/\ndist-ssr/\n*.local\n.vite/",
  "Python": "__pycache__/\n*.py[cod]\n*.egg-info/\n.eggs/\nbuild/\ndist/\n.venv/\nvenv/\nenv/\n.pytest_cache/\n.mypy_cache/\n.ruff_cache/\n.coverage\nhtmlcov/\n.ipynb_checkpoints/",
  "Django": "*.log\nlocal_settings.py\ndb.sqlite3\ndb.sqlite3-journal\nmedia/\nstaticfiles/",
  "Java": "*.class\n*.jar\n*.war\n*.ear\nhs_err_pid*\ntarget/\nbuild/\n.gradle/\nout/",
  "Android": "*.apk\n*.aab\n.gradle/\nlocal.properties\n/build/\n/captures/\n.externalNativeBuild/\n.cxx/\n*.keystore",
  "Swift / Xcode": "xcuserdata/\n*.xcscmblueprint\n*.xccheckout\nDerivedData/\n*.ipa\n*.dSYM.zip\n*.dSYM\nPods/\n.build/\nCarthage/Build/",
  "Flutter": ".dart_tool/\n.flutter-plugins\n.flutter-plugins-dependencies\n.packages\n.pub-cache/\n.pub/\nbuild/\n*.iml",
  "Go": "*.exe\n*.exe~\n*.dll\n*.so\n*.dylib\n*.test\n*.out\nvendor/\ngo.work.sum",
  "Rust": "target/\n**/*.rs.bk\n*.pdb",
  "C / C++": "*.o\n*.obj\n*.a\n*.lib\n*.so\n*.dylib\n*.dll\n*.exe\n*.out\nbuild/\ncmake-build-*/\nCMakeFiles/\nCMakeCache.txt",
  ".NET / C#": "bin/\nobj/\n*.user\n*.suo\n.vs/\n*.userprefs\nTestResults/\n*.nupkg",
  "PHP / Laravel": "/vendor/\n/node_modules/\n/public/hot\n/public/storage\n/storage/*.key\n.phpunit.result.cache\nHomestead.json",
  "Ruby / Rails": "*.gem\n/.bundle/\n/vendor/bundle\n/log/*\n/tmp/*\n/storage/*\n/public/assets\n.byebug_history",
  "Unity": "[Ll]ibrary/\n[Tt]emp/\n[Oo]bj/\n[Bb]uild/\n[Bb]uilds/\n[Ll]ogs/\n[Uu]ser[Ss]ettings/\n*.csproj\n*.sln\n*.pidb\n*.apk",
  "Terraform": ".terraform/\n*.tfstate\n*.tfstate.*\ncrash.log\n*.tfvars\n.terraform.lock.hcl",
  "Environment files": ".env\n.env.*\n!.env.example",
  "macOS": ".DS_Store\n.AppleDouble\n.LSOverride\n._*\n.Spotlight-V100\n.Trashes",
  "Windows": "Thumbs.db\nehthumbs.db\nDesktop.ini\n$RECYCLE.BIN/\n*.lnk",
  "Linux": "*~\n.fuse_hidden*\n.directory\n.Trash-*\n.nfs*",
  "VS Code": ".vscode/*\n!.vscode/settings.json\n!.vscode/tasks.json\n!.vscode/launch.json\n!.vscode/extensions.json\n*.code-workspace",
  "JetBrains": ".idea/\n*.iml\n*.iws\nout/",
  "Logs": "logs/\n*.log",
};

export function GitignoreGen() {
  const [sel, setSel] = useState<string[]>(["Node.js", "Next.js", "Environment files", "macOS", "VS Code"]);
  const [q, setQ] = useState("");
  const out = sel.map((k) => `# ${k}\n${GITIGNORE[k]}`).join("\n\n") + (sel.length ? "\n" : "");
  const keys = Object.keys(GITIGNORE).filter((k) => k.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Panel title={`Templates (${sel.length} selected)`} actions={sel.length ? <button className="btn-ghost h-8 text-xs" onClick={() => setSel([])}>Clear</button> : undefined}>
        <input className="input mb-3" placeholder="Search: python, unity, macos…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-1.5">
          {keys.map((k) => (
            <button key={k} className={cn("chip", sel.includes(k) && "border-accent bg-accent-soft text-accent")} onClick={() => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}>{k}</button>
          ))}
        </div>
      </Panel>
      <Panel title=".gitignore" actions={<><CopyButton value={out} iconOnly /><button className="btn-ghost size-8 px-0" aria-label="Download .gitignore" disabled={!out} onClick={() => downloadBlob(new Blob([out], { type: "text/plain" }), ".gitignore")}><Download className="size-4" /></button></>}>
        <textarea readOnly className="textarea h-[30rem] font-mono text-[13px]" value={out} placeholder="Pick one or more templates." />
      </Panel>
    </div>
  );
}

// ================= Code to image =================
type Tok = { t: string; k: "kw" | "str" | "num" | "com" | "fn" | "pun" | "tag" | "attr" | "txt" };
const KW: Record<string, string> = {
  javascript: "const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of this null undefined true false yield static get set super delete void",
  typescript: "const let var function return if else for while do switch case break continue new class extends implements interface type enum import from export default async await try catch finally throw typeof instanceof in of this null undefined true false readonly public private protected as keyof satisfies declare namespace abstract static",
  python: "def return if elif else for while in not and or is class import from as with try except finally raise lambda pass break continue yield global nonlocal None True False async await assert del print self",
  java: "public private protected class interface extends implements static final void int long double float boolean char new return if else for while do switch case break continue try catch finally throw throws import package this super null true false var record enum",
  go: "func package import return if else for range switch case break continue go defer chan map struct interface type var const nil true false select default fallthrough",
  rust: "fn let mut pub use mod struct enum impl trait match if else for while loop return break continue as ref self Self crate super where async await move unsafe const static true false Some None Ok Err",
  c: "int char float double void long short unsigned signed struct union enum typedef static const return if else for while do switch case break continue sizeof include define class public private protected new delete namespace using template typename auto nullptr true false",
  sql: "select from where and or not insert into values update set delete create table alter drop index join left right inner outer on group by order having limit offset as distinct union all null is like in between case when then else end primary key foreign references default exists count sum avg min max",
  bash: "if then else elif fi for in do done while case esac function return export local echo cd ls sudo exit source alias read",
  css: "important media keyframes from to root hover focus before after",
  html: "",
  json: "true false null",
};
const LANGS = [["javascript", "JavaScript"], ["typescript", "TypeScript"], ["python", "Python"], ["java", "Java"], ["go", "Go"], ["rust", "Rust"], ["c", "C / C++ / C#"], ["sql", "SQL"], ["bash", "Shell"], ["html", "HTML"], ["css", "CSS"], ["json", "JSON"]] as const;

function tokenize(src: string, lang: string): Tok[] {
  const kw = new Set(KW[lang].split(" ").filter(Boolean));
  const ci = lang === "sql";
  const out: Tok[] = [];
  if (lang === "html") {
    const re = /(<!--[\s\S]*?-->)|(<\/?[\w-]+)|(\s[\w-:@]+)(?==)|("[^"]*"|'[^']*')|(\/?>)|([^<"']+|.)/g;
    for (const m of src.matchAll(re)) out.push({ t: m[0], k: m[1] ? "com" : m[2] ? "tag" : m[3] ? "attr" : m[4] ? "str" : m[5] ? "tag" : "txt" });
    return out;
  }
  const comment = lang === "python" || lang === "bash" ? String.raw`#[^\n]*` : lang === "sql" ? String.raw`--[^\n]*|\/\*[\s\S]*?\*\/` : lang === "json" ? String.raw`(?!)` : String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`;
  const re = new RegExp(String.raw`(${comment})|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\\n])*'|` + "`(?:\\\\.|[^`\\\\])*`" + String.raw`)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b|\b0x[\da-f]+\b)|([A-Za-z_$][\w$-]*)(?=\s*\()|([A-Za-z_$@][\w$]*)|([{}()[\];,.<>=+\-*/%!&|^~?:#]+)|(\s+|.)`, "gi");
  for (const m of src.matchAll(re)) {
    if (m[1]) out.push({ t: m[0], k: "com" });
    else if (m[2]) out.push({ t: m[0], k: "str" });
    else if (m[3]) out.push({ t: m[0], k: "num" });
    else if (m[4]) out.push({ t: m[0], k: kw.has(ci ? m[0].toLowerCase() : m[0]) ? "kw" : "fn" });
    else if (m[5]) out.push({ t: m[0], k: kw.has(ci ? m[0].toLowerCase() : m[0]) ? "kw" : lang === "css" && /^[a-z-]+$/.test(m[0]) ? "attr" : "txt" });
    else if (m[6]) out.push({ t: m[0], k: "pun" });
    else out.push({ t: m[0], k: "txt" });
  }
  return out;
}

const THEMES = {
  midnight: { name: "Midnight", bg: "#1e1e2e", fg: "#cdd6f4", kw: "#cba6f7", str: "#a6e3a1", num: "#fab387", com: "#6c7086", fn: "#89b4fa", pun: "#9399b2", tag: "#f38ba8", attr: "#f9e2af", bar: "#181825", ln: "#585b70" },
  ocean: { name: "Ocean", bg: "#0f1b2d", fg: "#d6e4f0", kw: "#c792ea", str: "#c3e88d", num: "#f78c6c", com: "#546e7a", fn: "#82aaff", pun: "#89ddff", tag: "#f07178", attr: "#ffcb6b", bar: "#0b1524", ln: "#3b4b63" },
  daylight: { name: "Daylight", bg: "#ffffff", fg: "#24292f", kw: "#cf222e", str: "#0a3069", num: "#0550ae", com: "#6e7781", fn: "#8250df", pun: "#57606a", tag: "#116329", attr: "#953800", bar: "#f6f8fa", ln: "#afb8c1" },
} as const;
const BACKDROPS = [
  ["Violet", "linear-gradient(135deg,#8b5cf6,#ec4899)", ["#8b5cf6", "#ec4899"]], ["Sunset", "linear-gradient(135deg,#f97316,#e11d48)", ["#f97316", "#e11d48"]],
  ["Ocean", "linear-gradient(135deg,#06b6d4,#3b82f6)", ["#06b6d4", "#3b82f6"]], ["Mint", "linear-gradient(135deg,#34d399,#0ea5e9)", ["#34d399", "#0ea5e9"]],
  ["Slate", "linear-gradient(135deg,#334155,#0f172a)", ["#334155", "#0f172a"]], ["None", "transparent", null],
] as const;
const SAMPLE_CODE = `async function getUser(id) {\n  // Fetch a user and cache the result\n  const res = await fetch(\`/api/users/\${id}\`);\n  if (!res.ok) throw new Error("Not found");\n  return res.json();\n}`;

export function CodeToImage() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [lang, setLang] = useState("javascript");
  const [theme, setTheme] = useState<keyof typeof THEMES>("midnight");
  const [bd, setBd] = useState(0);
  const [pad, setPad] = useState(48);
  const [fontSize, setFontSize] = useState(15);
  const [lines, setLines] = useState(true);
  const [chrome, setChrome] = useState(true);
  const [title, setTitle] = useState("app.js");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const T = THEMES[theme], scale = 2, font = `${fontSize}px "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace`;
    const ctx = c.getContext("2d")!;
    ctx.font = font;
    const cw = ctx.measureText("M").width, lh = Math.round(fontSize * 1.6);
    const toks = tokenize(code.replace(/\t/g, "  ").replace(/\s+$/, ""), lang);
    // Split tokens into lines.
    const rows: Tok[][] = [[]];
    for (const tk of toks) tk.t.split("\n").forEach((part, i) => { if (i) rows.push([]); if (part) rows[rows.length - 1].push({ t: part, k: tk.k }); });
    const gutter = lines ? (String(rows.length).length + 2) * cw : 0;
    const longest = Math.max(20, ...rows.map((r) => r.reduce((n, t) => n + t.t.length, 0)));
    const inner = 20, bar = chrome ? 40 : 8;
    const winW = Math.max(360, gutter + longest * cw + inner * 2), winH = bar + rows.length * lh + inner * 1.3;
    const W = winW + pad * 2, H = winH + pad * 2;
    c.width = W * scale; c.height = H * scale;
    c.style.aspectRatio = `${W} / ${H}`;
    ctx.scale(scale, scale);
    const B = BACKDROPS[bd][2];
    if (B) { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, B[0]); g.addColorStop(1, B[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = pad ? 40 : 0; ctx.shadowOffsetY = pad ? 16 : 0;
    ctx.fillStyle = T.bg; ctx.beginPath(); ctx.roundRect(pad, pad, winW, winH, 12); ctx.fill();
    ctx.restore();
    if (chrome) {
      ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + 20 + i * 18, pad + 20, 6, 0, Math.PI * 2); ctx.fill(); });
      if (title) { ctx.font = `13px system-ui, -apple-system, sans-serif`; ctx.fillStyle = T.com; ctx.textAlign = "center"; ctx.fillText(title, pad + winW / 2, pad + 24); ctx.textAlign = "left"; }
    }
    ctx.font = font; ctx.textBaseline = "alphabetic";
    rows.forEach((r, i) => {
      const y = pad + bar + inner * 0.4 + (i + 1) * lh - lh * 0.3;
      if (lines) { ctx.fillStyle = T.ln; ctx.textAlign = "right"; ctx.fillText(String(i + 1), pad + inner + gutter - cw * 1.5, y); ctx.textAlign = "left"; }
      let x = pad + inner + gutter;
      for (const tk of r) {
        ctx.fillStyle = tk.k === "txt" ? T.fg : T[tk.k];
        ctx.font = tk.k === "com" ? `italic ${font}` : font;
        ctx.fillText(tk.t, x, y);
        x += tk.t.length * cw;
      }
    });
  }, [code, lang, theme, bd, pad, fontSize, lines, chrome, title]);

  const save = async () => downloadBlob(await canvasToBlob(canvas.current!, "image/png"), `${(title || "code").replace(/[^\w.-]+/g, "-")}.png`);
  const copy = async () => { try { const blob = await canvasToBlob(canvas.current!, "image/png"); await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); } catch { /* clipboard images unsupported */ } };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <section className="card overflow-auto p-4"><canvas ref={canvas} className="checker mx-auto block w-full max-w-3xl rounded-lg" /></section>
        <Panel title="Code" actions={<><button className="btn-ghost h-8 text-xs" onClick={copy}>Copy image</button><button className="btn-primary h-8 text-xs" onClick={save}><Download className="size-3.5" /> PNG</button></>}>
          <textarea className="textarea h-56 font-mono text-[13px]" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} />
        </Panel>
      </div>
      <Panel title="Style">
        <div className="space-y-3">
          <label className="block"><span className="label">Language</span><select className="input mt-1" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <div><span className="label">Theme</span><div className="mt-1"><Segmented value={theme} onChange={setTheme} options={Object.entries(THEMES).map(([v, t]) => ({ value: v as keyof typeof THEMES, label: t.name }))} /></div></div>
          <div><span className="label">Background</span>
            <div className="mt-1 grid grid-cols-6 gap-1.5">{BACKDROPS.map(([n, css], i) => <button key={n} title={n} aria-label={n} onClick={() => setBd(i)} className={cn("checker h-8 rounded-md border-2", bd === i ? "border-accent" : "border-transparent")} style={{ background: css }} />)}</div>
          </div>
          <div><div className="flex justify-between"><span className="label">Padding</span><span className="font-mono text-xs">{pad}px</span></div><input type="range" min={0} max={128} step={8} value={pad} onChange={(e) => setPad(+e.target.value)} className="w-full" /></div>
          <div><div className="flex justify-between"><span className="label">Font size</span><span className="font-mono text-xs">{fontSize}px</span></div><input type="range" min={11} max={24} value={fontSize} onChange={(e) => setFontSize(+e.target.value)} className="w-full" /></div>
          <Toggle checked={chrome} onChange={setChrome} label="Window controls" />
          {chrome && <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="File name (optional)" />}
          <Toggle checked={lines} onChange={setLines} label="Line numbers" />
        </div>
      </Panel>
    </div>
  );
}

// ================= JWT generator =================
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlText = (s: string) => b64url(new TextEncoder().encode(s));
const ALGS = { HS256: "SHA-256", HS384: "SHA-384", HS512: "SHA-512" } as const;

export function JwtGenerator() {
  const [alg, setAlg] = useState<keyof typeof ALGS>("HS256");
  const [payload, setPayload] = useState(() => { const now = Math.floor(Date.now() / 1000); return JSON.stringify({ sub: "1234567890", name: "Jane Doe", role: "admin", iat: now, exp: now + 3600 }, null, 2); });
  const [secret, setSecret] = useState("change-me-to-a-long-random-secret");
  const [b64Secret, setB64Secret] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      setError("");
      let body: unknown;
      try { body = JSON.parse(payload); } catch (e) { setToken(""); setError(`Payload isn’t valid JSON: ${(e as Error).message}`); return; }
      if (!secret) { setToken(""); setError("Enter a secret to sign the token."); return; }
      let key: Uint8Array;
      try { key = b64Secret ? Uint8Array.from(atob(secret.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) : new TextEncoder().encode(secret); } catch { setToken(""); setError("The secret isn’t valid base64."); return; }
      const head = b64urlText(JSON.stringify({ alg, typ: "JWT" })), pay = b64urlText(JSON.stringify(body));
      const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: ALGS[alg] }, false, ["sign"]);
      const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${head}.${pay}`)));
      if (live) setToken(`${head}.${pay}.${b64url(sig)}`);
    })();
    return () => { live = false; };
  }, [alg, payload, secret, b64Secret]);

  const setClaim = (k: string, v: unknown) => { try { const o = JSON.parse(payload); o[k] = v; setPayload(JSON.stringify(o, null, 2)); } catch { /* fix JSON first */ } };
  const parts = token.split(".");
  const weak = secret.length > 0 && !b64Secret && new TextEncoder().encode(secret).length < { HS256: 32, HS384: 48, HS512: 64 }[alg];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Panel title="Payload" actions={<Segmented value={alg} onChange={setAlg} options={Object.keys(ALGS).map((a) => ({ value: a as keyof typeof ALGS, label: a }))} />}>
          <textarea className="textarea h-56 font-mono text-[13px]" spellCheck={false} value={payload} onChange={(e) => setPayload(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button className="chip" onClick={() => setClaim("iat", Math.floor(Date.now() / 1000))}>iat = now</button>
            {[["exp +1 h", 3600], ["exp +1 day", 86400], ["exp +30 days", 2592000]].map(([l, s]) => <button key={l} className="chip" onClick={() => setClaim("exp", Math.floor(Date.now() / 1000) + (s as number))}>{l}</button>)}
            <button className="chip" onClick={() => setClaim("jti", crypto.randomUUID())}>jti = random</button>
          </div>
        </Panel>
        <Panel title="Secret" actions={<button className="btn-ghost h-8 text-xs" onClick={() => { const b = crypto.getRandomValues(new Uint8Array(48)); setSecret(b64url(b)); setB64Secret(true); }}><RefreshCw className="size-3.5" /> Random</button>}>
          <input className="input font-mono" value={secret} onChange={(e) => setSecret(e.target.value)} spellCheck={false} />
          <Toggle checked={b64Secret} onChange={setB64Secret} label="Secret is base64 encoded" />
          {weak && <p className="text-xs text-amber-600 dark:text-amber-400">This secret is shorter than the {alg} key size. Use a long random secret for real tokens.</p>}
        </Panel>
      </div>
      <Panel title="Token" actions={<CopyButton value={token} />}>
        <ErrorNote>{error}</ErrorNote>
        {token && (
          <>
            <p className="break-all font-mono text-[13px] leading-relaxed">
              <span className="text-rose-500">{parts[0]}</span>.<span className="text-violet-500">{parts[1]}</span>.<span className="text-sky-500">{parts[2]}</span>
            </p>
            <p className="mt-4 text-xs text-muted">Signed in your browser with Web Crypto. The secret never leaves this page. Red is the header, purple the payload, blue the signature.</p>
          </>
        )}
      </Panel>
    </div>
  );
}
