"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import {
  Bold, ChevronDown, Download, FileCode2, FilePlus2, FileText, FolderOpen, Image as ImageIcon, Italic, Link2, List, ListOrdered,
  Loader2, Maximize2, Play, Plus, Sigma, Star, Table, Trash2, TriangleAlert, Upload, X, ZoomIn, ZoomOut, Heading, CircleCheck, Info, Pencil,
} from "lucide-react";
import { cn, downloadBlob } from "@/lib/utils";
import { CodeEditor, type EditorHandle } from "./CodeEditor";
import { PdfView } from "./PdfView";
import { FullscreenViewer } from "@/components/FullscreenViewer";
import {
  IMPORT_KEY, TEMPLATES, deleteProject, refreshFromTemplate, imageToEps, listProjects, parseLog, projectFrom, rewriteImageRefs, saveProject, texWords,
  type Engine, type LogIssue, type Project, type Template,
} from "./project";

const TEXT_EXT = /\.(tex|bib|bst|cls|sty|txt|csv|dat|tikz|def|cfg|clo|ltx|eps)$/i;
const IMG_EXT = /\.(png|jpe?g|webp|gif|bmp)$/i;


type Status = { kind: "idle" } | { kind: "compiling" } | { kind: "ok"; ms: number } | { kind: "error"; message: string };

/** `template` opens (or reopens) a project made from that template; without it, a blank document. */
export default function LatexApp({ template }: { template?: string } = {}) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [p, setP] = useState<Project | null>(null);
  const [active, setActive] = useState("main.tex");
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [log, setLog] = useState("");
  const [issues, setIssues] = useState<LogIssue[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [showLog, setShowLog] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewer, setViewer] = useState(false);
  const [mobileView, setMobileView] = useState<"code" | "pdf">("code");
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState<null | "projects" | "download">(null);
  const [auto, setAuto] = useState(false);
  const [saved, setSaved] = useState(true);
  const editor = useRef<EditorHandle>(null);
  const upload = useRef<HTMLInputElement>(null);
  const pRef = useRef(p);
  useEffect(() => { pRef.current = p; });

  // ---------- load ----------
  const open = useCallback((proj: Project) => {
    setP(proj);
    setActive(proj.main);
    setPdf(null); setLog(""); setIssues([]); setStatus({ kind: "idle" }); setShowLog(false); setViewer(false);
  }, []);

  const booted = useRef(false);
  useEffect(() => {
    // Run once: a second pass (React dev mode) would create a duplicate project.
    if (booted.current) return;
    booted.current = true;
    (async () => {
      let list = await listProjects().catch(() => [] as Project[]);
      // Hand-off from the resume builder (or anywhere else).
      const raw = sessionStorage.getItem(IMPORT_KEY);
      if (raw) {
        sessionStorage.removeItem(IMPORT_KEY);
        try {
          const imp = JSON.parse(raw) as { name: string; main: string; files: { name: string; content: string }[]; engine?: Engine };
          const proj = projectFrom({ id: "import", name: imp.name, description: "", engine: imp.engine, files: imp.files }, imp.name);
          proj.main = imp.main;
          await saveProject(proj);
          list = [proj, ...list];
          setProjects(list);
          open(proj);
          return;
        } catch { /* ignore a bad hand-off */ }
      }
      // A template from the resume gallery (/resume/<id> passes `template`), or an old /latex?template= link.
      // Reuse a project already made from it, so revisiting doesn't pile up copies.
      // With no template, open a blank document, like Overleaf's "Blank project".
      // An untouched blank is reused; earlier projects stay in the Projects menu.
      const query = template ? null : new URLSearchParams(window.location.search).get("template");
      if (query) window.history.replaceState(null, "", "/latex");
      const wanted = template ?? query;
      const tpl = TEMPLATES.find((t) => t.id === wanted) ?? TEMPLATES.find((t) => t.id === "blank")!;
      const pristine = (x: Project) => x.files.length === 1 && x.files[0].content === tpl.files[0].content;
      let proj = list.find((x) => x.template === tpl.id && (tpl.id !== "blank" || pristine(x)));
      if (!proj) {
        proj = projectFrom(tpl, tpl.id === "blank" ? "Untitled" : tpl.id === "resume" ? "My Resume" : tpl.name);
        await saveProject(proj);
        list = [proj, ...list];
      } else {
        // An unedited copy of an older template version picks up the latest one.
        const fresh = refreshFromTemplate(proj, tpl);
        if (fresh !== proj) {
          await saveProject(fresh);
          list = list.map((x) => (x.id === fresh.id ? fresh : x));
          proj = fresh;
        }
      }
      setProjects(list);
      open(proj);
    })();
  }, [open, template]);

  // ---------- autosave ----------
  useEffect(() => {
    if (!p) return;
    const t = setTimeout(() => {
      saveProject(p).then(() => {
        setSaved(true);
        setProjects((list) => (list ? [p, ...list.filter((x) => x.id !== p.id)] : list));
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [p]);

  const update = useCallback((fn: (x: Project) => Project) => {
    setSaved(false);
    setP((x) => (x ? { ...fn(x), updated: Date.now() } : x));
  }, []);

  const file = p?.files.find((f) => f.name === active) ?? p?.files[0];
  const isImage = !!file?.origin;

  // ---------- compile ----------
  const compile = useCallback(async () => {
    const proj = pRef.current;
    if (!proj) return;
    setStatus({ kind: "compiling" });
    const started = performance.now();
    try {
      const files = proj.files.map((f) => ({ name: f.name, content: /\.tex$/i.test(f.name) ? rewriteImageRefs(f.content, proj.files) : f.content }));
      const res = await fetch("/api/latex", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ engine: proj.engine, main: proj.main, files }) });
      if (res.ok) {
        setPdf(await res.blob());
        setLog(""); setIssues([]);
        setStatus({ kind: "ok", ms: Math.round(performance.now() - started) });
        setMobileView("pdf");
      } else if (res.status === 422) {
        const text = await res.text();
        const found = parseLog(text);
        setLog(text); setIssues(found); setShowLog(true);
        setStatus({ kind: "error", message: found.find((i) => i.level === "error")?.message ?? "LaTeX couldn’t build the PDF. See the log." });
      } else {
        setStatus({ kind: "error", message: (await res.text()) || `Compile failed (${res.status}).` });
      }
    } catch {
      setStatus({ kind: "error", message: "Couldn’t reach the compile server. Check your connection." });
    }
  }, []);

  // Optional auto-compile, 2.5 s after typing stops.
  const content = p?.files.map((f) => f.content).join("\u0000");
  useEffect(() => {
    if (!auto || !content) return;
    const t = setTimeout(compile, 2500);
    return () => clearTimeout(t);
  }, [auto, content, compile]);

  // ---------- files ----------
  const addFile = () => {
    if (!p) return;
    const name = prompt("New file name (e.g. chapter1.tex, refs.bib):", "chapter.tex")?.trim();
    if (!name) return;
    if (!TEXT_EXT.test(name) || !/^[\w.-]+(\/[\w.-]+)*$/.test(name)) return alert("Use letters, numbers, dashes and dots, ending in .tex, .bib, .sty, .cls or .txt.");
    if (p.files.some((f) => f.name === name)) return alert("A file with that name already exists.");
    update((x) => ({ ...x, files: [...x.files, { name, content: name.endsWith(".bib") ? "@article{key,\n  author = {Last, First},\n  title = {Title},\n  journal = {Journal},\n  year = {2026}\n}\n" : "" }] }));
    setActive(name);
  };

  const renameFile = (old: string) => {
    if (!p) return;
    const f = p.files.find((x) => x.name === old)!;
    const name = prompt("Rename to:", f.origin ?? old)?.trim();
    if (!name || name === (f.origin ?? old)) return;
    if (f.origin) {
      // Images: the user names the original; the stored file stays .eps.
      const eps = name.replace(/\.[^.]+$/, "") + ".eps";
      update((x) => ({ ...x, files: x.files.map((y) => (y.name === old ? { ...y, name: eps, origin: name } : y)) }));
      setActive(eps);
      return;
    }
    if (!TEXT_EXT.test(name) || !/^[\w.-]+(\/[\w.-]+)*$/.test(name)) return alert("That isn’t a valid file name.");
    if (p.files.some((y) => y.name === name)) return alert("A file with that name already exists.");
    update((x) => ({ ...x, main: x.main === old ? name : x.main, files: x.files.map((y) => (y.name === old ? { ...y, name } : y)) }));
    setActive(name);
  };

  const removeFile = (name: string) => {
    if (!p || p.files.length === 1) return;
    if (!confirm(`Delete ${name}?`)) return;
    update((x) => {
      const files = x.files.filter((f) => f.name !== name);
      return { ...x, files, main: x.main === name ? (files.find((f) => f.name.endsWith(".tex")) ?? files[0]).name : x.main };
    });
    if (active === name) setActive(p.main === name ? p.files.find((f) => f.name !== name)!.name : p.main);
  };

  const [uploadErr, setUploadErr] = useState("");
  const onUpload = async (list: FileList | null) => {
    if (!list || !p) return;
    setUploadErr("");
    const added: { name: string; content: string; origin?: string }[] = [];
    const safe = (n: string) => n.replace(/[^\w.-]+/g, "-");
    for (const f of Array.from(list)) {
      try {
        if (/\.zip$/i.test(f.name)) {
          const entries = unzipSync(new Uint8Array(await f.arrayBuffer()));
          for (const [path, bytes] of Object.entries(entries)) {
            if (path.endsWith("/") || path.startsWith("__MACOSX")) continue;
            const clean = path.split("/").map(safe).join("/");
            if (TEXT_EXT.test(clean)) added.push({ name: clean, content: strFromU8(bytes) });
            else if (IMG_EXT.test(clean)) added.push({ name: clean.replace(/\.[^.]+$/, ".eps"), origin: clean, content: await imageToEps(new File([bytes as BlobPart], clean)) });
          }
        } else if (IMG_EXT.test(f.name)) {
          const n = safe(f.name);
          added.push({ name: n.replace(/\.[^.]+$/, ".eps"), origin: n, content: await imageToEps(f) });
        } else if (TEXT_EXT.test(f.name)) {
          added.push({ name: safe(f.name), content: await f.text() });
        } else {
          setUploadErr(`${f.name}: only .tex, .bib, .sty, .cls, images and .zip files can be added.`);
        }
      } catch (e) {
        setUploadErr(`${f.name}: ${(e as Error).message}`);
      }
    }
    if (!added.length) return;
    update((x) => {
      const names = new Set(added.map((a) => a.name));
      const files = [...x.files.filter((f) => !names.has(f.name)), ...added];
      // A zip usually brings its own main file.
      const main = files.some((f) => f.name === x.main) ? x.main : (files.find((f) => /\\documentclass/.test(f.content)) ?? files[0]).name;
      return { ...x, files, main };
    });
    setActive(added.find((a) => a.name.endsWith(".tex"))?.name ?? added[0].name);
  };

  // ---------- projects ----------
  const createFrom = async (t: Template) => {
    const proj = projectFrom(t, t.id === "blank" ? "Untitled" : t.id === "resume" ? "My Resume" : t.name);
    await saveProject(proj);
    setProjects((l) => [proj, ...(l ?? [])]);
    open(proj);
    setPicker(false);
  };

  const removeProject = async (id: string) => {
    const target = projects?.find((x) => x.id === id);
    if (!target || !confirm(`Delete “${target.name}” from this device? This can’t be undone.`)) return;
    await deleteProject(id);
    const rest = (projects ?? []).filter((x) => x.id !== id);
    setProjects(rest);
    if (p?.id === id) {
      if (rest[0]) open(rest[0]);
      else { setP(null); setPicker(true); }
    }
  };

  // ---------- downloads ----------
  const slug = (p?.name || "document").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "document";
  const dlZip = () => {
    if (!p) return;
    const out: Record<string, Uint8Array> = {};
    for (const f of p.files) out[f.name] = strToU8(/\.tex$/i.test(f.name) ? rewriteImageRefs(f.content, p.files) : f.content);
    downloadBlob(new Blob([zipSync(out) as BlobPart], { type: "application/zip" }), `${slug}.zip`);
    setMenu(null);
  };

  const words = useMemo(() => (file && /\.tex$/i.test(file.name) ? texWords(file.content) : 0), [file]);
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;

  const jump = (i: LogIssue) => {
    if (!i.line || !p) return;
    setActive(p.main);
    setMobileView("code");
    requestAnimationFrame(() => editor.current?.goto(i.line!));
  };

  if (!projects) return <div className="grid h-[60vh] place-items-center text-sm text-muted">Loading your projects…</div>;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col gap-2 p-2 sm:p-3">
      {/* ---------- top bar ---------- */}
      <div className="card flex flex-wrap items-center gap-2 px-2 py-1.5">
        <div className="relative">
          <button className="btn-ghost h-8 px-2" onClick={() => setMenu(menu === "projects" ? null : "projects")} aria-haspopup="menu">
            <FolderOpen className="size-4" /> <span className="hidden sm:inline">Projects</span> <ChevronDown className="size-3.5" />
          </button>
          {menu === "projects" && (
            <Menu onClose={() => setMenu(null)}>
              <button className="menu-item font-medium text-fg" onClick={() => { setMenu(null); setPicker(true); }}><Plus className="size-4" /> New project</button>
              <div className="my-1 border-t border-border" />
              <div className="max-h-72 overflow-auto">
                {projects.map((x) => (
                  <div key={x.id} className={cn("group flex items-center rounded-lg", x.id === p?.id && "bg-surface-2")}>
                    <button className="menu-item min-w-0 flex-1" onClick={() => { open(x); setMenu(null); }}>
                      <FileText className="size-4 shrink-0" /> <span className="truncate">{x.name}</span>
                    </button>
                    <button className="mr-1 grid size-7 place-items-center rounded-md text-muted opacity-0 hover:bg-danger/15 hover:text-danger group-hover:opacity-100 focus:opacity-100" onClick={() => removeProject(x.id)} aria-label={`Delete ${x.name}`}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Menu>
          )}
        </div>
        {p && (
          <input
            className="h-8 w-36 min-w-0 rounded-md bg-transparent px-2 text-sm font-medium outline-none hover:bg-surface-2 focus:bg-surface-2 sm:w-56"
            value={p.name}
            onChange={(e) => update((x) => ({ ...x, name: e.target.value }))}
            aria-label="Project name"
          />
        )}
        <span className="hidden text-xs text-muted md:inline">{saved ? "Saved on this device" : "Saving…"}</span>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {p && (
            <select className="input h-8 w-auto py-0 pr-7 text-xs" value={p.engine} onChange={(e) => update((x) => ({ ...x, engine: e.target.value as Engine }))} aria-label="Engine">
              <option value="pdflatex">pdfLaTeX</option>
              <option value="xelatex">XeLaTeX</option>
              <option value="lualatex">LuaLaTeX</option>
            </select>
          )}
          <label className="hidden cursor-pointer items-center gap-1.5 px-1 text-xs text-muted sm:flex" title="Recompile 2.5 s after you stop typing">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Auto
          </label>
          <div className="relative">
            <button className="btn-secondary h-8 px-2.5" disabled={!p} onClick={() => setMenu(menu === "download" ? null : "download")}>
              <Download className="size-4" /> <span className="hidden sm:inline">Download</span>
            </button>
            {menu === "download" && p && (
              <Menu onClose={() => setMenu(null)} right>
                <button className="menu-item" disabled={!pdf} onClick={() => { downloadBlob(pdf!, `${slug}.pdf`); setMenu(null); }}><FileText className="size-4" /> PDF{!pdf && " (compile first)"}</button>
                <button className="menu-item" onClick={() => { const m = p.files.find((f) => f.name === p.main)!; downloadBlob(new Blob([rewriteImageRefs(m.content, p.files)], { type: "text/x-tex" }), m.name.split("/").pop()!); setMenu(null); }}><FileCode2 className="size-4" /> Main .tex file</button>
                <button className="menu-item" onClick={dlZip}><FolderOpen className="size-4" /> All files (.zip)</button>
              </Menu>
            )}
          </div>
          <button className="btn-primary h-8 px-3" onClick={compile} disabled={!p || status.kind === "compiling"} title="Compile (Ctrl/⌘ + S)">
            {status.kind === "compiling" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Compile
          </button>
        </div>
      </div>

      {/* ---------- mobile switch ---------- */}
      <div className="seg flex rounded-lg border border-border bg-surface-2 p-0.5 lg:hidden">
        {(["code", "pdf"] as const).map((v) => (
          <button key={v} className={cn("h-8 flex-1 rounded-md text-sm", mobileView === v ? "seg-on bg-surface font-medium" : "text-muted")} onClick={() => setMobileView(v)}>
            {v === "code" ? "Editor" : "PDF"}
          </button>
        ))}
      </div>

      {p && (
        <div className="flex min-h-0 flex-1 gap-2">
          {/* ---------- files ---------- */}
          <aside className={cn("card hidden w-52 shrink-0 flex-col overflow-hidden md:flex", mobileView === "pdf" && "max-lg:hidden")}>
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted">Files</span>
              <div className="flex">
                <button className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg" onClick={addFile} title="New file" aria-label="New file"><FilePlus2 className="size-4" /></button>
                <button className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg" onClick={() => upload.current?.click()} title="Upload files, images or a .zip" aria-label="Upload"><Upload className="size-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-1.5">
              {p.files.map((f) => (
                <div key={f.name} className={cn("group flex items-center rounded-lg text-sm", f.name === active ? "bg-accent-soft text-fg" : "text-muted hover:bg-surface-2 hover:text-fg")}>
                  <button className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left" onClick={() => setActive(f.name)} onDoubleClick={() => renameFile(f.name)}>
                    {f.origin ? <ImageIcon className="size-4 shrink-0" /> : <FileCode2 className="size-4 shrink-0" />}
                    <span className="truncate">{f.origin ?? f.name}</span>
                    {f.name === p.main && <Star className="size-3 shrink-0 fill-current text-amber-300" aria-label="Main file" />}
                  </button>
                  <div className="mr-1 hidden shrink-0 group-hover:flex">
                    {!f.origin && /\.tex$/.test(f.name) && f.name !== p.main && (
                      <button className="grid size-6 place-items-center rounded hover:text-amber-300" onClick={() => update((x) => ({ ...x, main: f.name }))} title="Make this the main file" aria-label="Make main"><Star className="size-3.5" /></button>
                    )}
                    <button className="grid size-6 place-items-center rounded hover:text-fg" onClick={() => renameFile(f.name)} title="Rename" aria-label="Rename"><Pencil className="size-3.5" /></button>
                    {p.files.length > 1 && <button className="grid size-6 place-items-center rounded hover:text-danger" onClick={() => removeFile(f.name)} title="Delete" aria-label="Delete"><Trash2 className="size-3.5" /></button>}
                  </div>
                </div>
              ))}
            </div>
            {uploadErr && <p className="border-t border-border px-3 py-2 text-xs text-danger">{uploadErr}</p>}
            <p className="border-t border-border px-3 py-2 text-[11px] leading-snug text-muted">
              Projects are saved in this browser, nothing is kept.
            </p>
          </aside>
          <input ref={upload} type="file" multiple hidden accept=".tex,.bib,.bst,.cls,.sty,.txt,.csv,.zip,image/*" onChange={(e) => { onUpload(e.target.files); e.target.value = ""; }} />

          {/* ---------- editor ---------- */}
          <section className={cn("card flex min-w-0 flex-1 flex-col overflow-hidden", mobileView === "pdf" && "max-lg:hidden")}>
            <div className="flex items-center gap-0.5 overflow-x-auto border-b border-border px-1.5 py-1">
              <select className="mr-1 h-7 max-w-36 rounded-md border border-border bg-surface px-1.5 text-xs md:hidden" value={active} onChange={(e) => setActive(e.target.value)} aria-label="File">
                {p.files.map((f) => <option key={f.name} value={f.name}>{f.origin ?? f.name}</option>)}
              </select>
              <Snip icon={Bold} label="Bold (Ctrl/⌘ B)" on={() => editor.current?.wrap("\\textbf{", "}", "bold")} />
              <Snip icon={Italic} label="Italic (Ctrl/⌘ I)" on={() => editor.current?.wrap("\\textit{", "}", "italic")} />
              <Snip icon={Heading} label="Section" on={() => editor.current?.wrap("\\section{", "}\n", "Title")} />
              <Snip icon={List} label="Bulleted list" on={() => editor.current?.wrap("\\begin{itemize}\n  \\item ", "\n\\end{itemize}\n", "Item")} />
              <Snip icon={ListOrdered} label="Numbered list" on={() => editor.current?.wrap("\\begin{enumerate}\n  \\item ", "\n\\end{enumerate}\n", "Item")} />
              <Snip icon={Sigma} label="Equation" on={() => editor.current?.wrap("\\begin{equation}\n  ", "\n\\end{equation}\n", "a^2 + b^2 = c^2")} />
              <Snip icon={Table} label="Table" on={() => editor.current?.wrap("\\begin{table}[h]\n  \\centering\n  \\begin{tabular}{|l|l|}\n    \\hline\n    ", " & B \\\\\n    \\hline\n    C & D \\\\\n    \\hline\n  \\end{tabular}\n  \\caption{Caption}\n\\end{table}\n", "A")} />
              <Snip icon={ImageIcon} label="Figure (needs \usepackage{graphicx})" on={() => editor.current?.wrap("\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.7\\linewidth]{", "}\n  \\caption{Caption}\n\\end{figure}\n", p.files.find((f) => f.origin)?.origin ?? "image.png")} />
              <Snip icon={Link2} label="Link (needs \usepackage{hyperref})" on={() => editor.current?.wrap("\\href{https://example.com}{", "}", "link text")} />
              <span className="ml-auto shrink-0 px-2 text-xs tabular-nums text-muted">{words ? `${words.toLocaleString()} words` : ""}</span>
            </div>
            <div className="min-h-0 flex-1">
              {file && !isImage && (
                <CodeEditor
                  ref={editor}
                  docKey={`${p.id}/${file.name}`}
                  value={file.content}
                  onChange={(v) => update((x) => ({ ...x, files: x.files.map((f) => (f.name === file.name ? { ...f, content: v } : f)) }))}
                  onSave={compile}
                />
              )}
              {file && isImage && (
                <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
                  <div className="max-w-sm space-y-2">
                    <ImageIcon className="mx-auto size-8" />
                    <p className="font-medium text-fg">{file.origin}</p>
                    <p>Use it with <code className="rounded bg-surface-2 px-1 py-0.5 text-xs">{`\\includegraphics{${file.origin}}`}</code> and <code className="rounded bg-surface-2 px-1 py-0.5 text-xs">\usepackage{"{graphicx}"}</code>.</p>
                    <p className="text-xs">It’s stored as a compressed EPS so it can be compiled online with pdfLaTeX.</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ---------- preview ---------- */}
          <section className={cn("card flex min-w-0 flex-1 flex-col overflow-hidden", mobileView === "code" && "max-lg:hidden")}>
            <div className="flex items-center gap-1 border-b border-border px-2 py-1">
              <StatusLine status={status} />
              <div className="ml-auto flex items-center">
                {issues.length > 0 && (
                  <button className={cn("chip mr-1", errors && "border-danger/40 text-danger")} onClick={() => setShowLog((v) => !v)}>
                    {errors ? `${errors} error${errors > 1 ? "s" : ""}` : `${warnings} warning${warnings > 1 ? "s" : ""}`}
                  </button>
                )}
                {log && !issues.length && <button className="chip mr-1" onClick={() => setShowLog((v) => !v)}>Log</button>}
                <button className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40" disabled={!pdf || zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label="Zoom out"><ZoomOut className="size-4" /></button>
                <button className="w-11 text-xs tabular-nums text-muted hover:text-fg" onClick={() => setZoom(1)} title="Fit width">{Math.round(zoom * 100)}%</button>
                <button className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40" disabled={!pdf || zoom >= 3} onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label="Zoom in"><ZoomIn className="size-4" /></button>
                <button className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40" disabled={!pdf} onClick={() => setViewer(true)} title="Open the PDF full screen"><Maximize2 className="size-3.5" /> Full screen</button>
              </div>
            </div>
            <div className="relative min-h-0 flex-1 bg-black/20">
              {pdf ? (
                <>
                  <PdfView blob={pdf} zoom={zoom} />
                  {viewer && (
                    <FullscreenViewer title={`${p?.name ?? "Document"}.pdf`} onClose={() => setViewer(false)} onDownload={() => downloadBlob(pdf, `${slug}.pdf`)}>
                      {(z) => <PdfView blob={pdf} zoom={z} fit="page" />}
                    </FullscreenViewer>
                  )}
                </>
              ) : (
                <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
                  <div className="max-w-xs space-y-3">
                    <FileText className="mx-auto size-8" />
                    <p>Press <span className="font-medium text-fg">Compile</span> or <kbd className="rounded border border-border bg-surface-2 px-1.5 text-xs">⌘/Ctrl S</kbd> to build the PDF.</p>
                    <p className="text-xs">Projects are saved in this browser, nothing is kept.</p>
                  </div>
                </div>
              )}
              {status.kind === "compiling" && pdf && <div className="pointer-events-none absolute inset-0 bg-black/10" />}
              {showLog && (log || issues.length > 0) && (
                <div className="absolute inset-x-0 bottom-0 flex max-h-[60%] flex-col border-t border-border bg-[#16161c]/95 backdrop-blur">
                  <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
                    <span className="text-xs font-medium">Problems</span>
                    <button className="grid size-6 place-items-center rounded text-muted hover:text-fg" onClick={() => setShowLog(false)} aria-label="Close log"><X className="size-4" /></button>
                  </div>
                  <div className="overflow-auto p-2 text-xs">
                    {issues.map((i, k) => (
                      <button key={k} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-surface-2 disabled:cursor-default" disabled={!i.line} onClick={() => jump(i)}>
                        {i.level === "error" ? <TriangleAlert className="mt-px size-3.5 shrink-0 text-danger" /> : <Info className="mt-px size-3.5 shrink-0 text-amber-300" />}
                        <span className="min-w-0">
                          <span className="text-fg">{i.message}</span>
                          {i.line && <span className="ml-1.5 text-muted">line {i.line}</span>}
                          {i.detail && <code className="mt-0.5 block truncate text-muted">{i.detail}</code>}
                        </span>
                      </button>
                    ))}
                    <details className="mt-2 px-2">
                      <summary className="cursor-pointer text-muted">Full log</summary>
                      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-muted">{log}</pre>
                    </details>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {picker && <TemplatePicker onPick={createFrom} onClose={p ? () => setPicker(false) : undefined} />}
    </div>
  );
}

function StatusLine({ status }: { status: Status }) {
  if (status.kind === "compiling") return <span className="flex items-center gap-1.5 px-1 text-xs text-muted"><Loader2 className="size-3.5 animate-spin" /> Compiling…</span>;
  if (status.kind === "ok") return <span className="flex items-center gap-1.5 px-1 text-xs text-success"><CircleCheck className="size-3.5" /> Compiled in {(status.ms / 1000).toFixed(1)} s</span>;
  if (status.kind === "error") return <span className="flex min-w-0 items-center gap-1.5 px-1 text-xs text-danger"><TriangleAlert className="size-3.5 shrink-0" /> <span className="truncate">{status.message}</span></span>;
  return <span className="px-1 text-xs text-muted">PDF preview</span>;
}

function Snip({ icon: Icon, label, on }: { icon: React.ComponentType<{ className?: string }>; label: string; on: () => void }) {
  return (
    <button className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg" onClick={on} title={label} aria-label={label}>
      <Icon className="size-4" />
    </button>
  );
}

function Menu({ children, onClose, right }: { children: React.ReactNode; onClose: () => void; right?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div role="menu" className={cn("absolute top-full z-50 mt-1 w-64 rounded-xl border border-border bg-surface p-1 shadow-xl", right ? "right-0" : "left-0")}>{children}</div>
    </>
  );
}

function TemplatePicker({ onPick, onClose }: { onPick: (t: Template) => void; onClose?: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div>
            <h2 className="font-semibold">New LaTeX project</h2>
            <p className="text-xs text-muted">Pick a starting point. You can add files and images after.</p>
          </div>
          {onClose && <button className="btn-ghost size-8 p-0" onClick={onClose} aria-label="Close"><X className="size-4" /></button>}
        </div>
        <div className="grid gap-2 p-4 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="rounded-xl border border-border bg-surface-2/50 p-3 text-left transition hover:border-accent hover:bg-surface-2" onClick={() => onPick(t)}>
              <p className="text-sm font-medium">{t.name}</p>
              <p className="mt-0.5 text-xs text-muted">{t.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
