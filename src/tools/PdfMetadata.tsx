"use client";

import { useState } from "react";
import { Download, Eraser } from "lucide-react";
import type { PDFDocument } from "pdf-lib";
import { usePdf } from "./pdfShared";
import { Panel } from "./shared";
import { PreviewThumb } from "@/components/preview/FilePreview";

type Meta = { title: string; author: string; subject: string; keywords: string; creator: string; producer: string };
const FIELDS: { key: keyof Meta; label: string }[] = [
  { key: "title", label: "Title" },
  { key: "author", label: "Author" },
  { key: "subject", label: "Subject" },
  { key: "keywords", label: "Keywords (comma separated)" },
  { key: "creator", label: "Creator (app that made it)" },
  { key: "producer", label: "Producer" },
];

const read = (d: PDFDocument): Meta => ({
  title: d.getTitle() ?? "",
  author: d.getAuthor() ?? "",
  subject: d.getSubject() ?? "",
  keywords: d.getKeywords() ?? "",
  creator: d.getCreator() ?? "",
  producer: d.getProducer() ?? "",
});

export default function PdfMetadata() {
  const pdf = usePdf();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loadedFor, setLoadedFor] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  if (!pdf.file || !pdf.doc) return pdf.drop("Drop a PDF to view or edit its properties");

  // Read metadata once per loaded file.
  if (loadedFor !== pdf.file) {
    setLoadedFor(pdf.file);
    setMeta(read(pdf.doc));
  }
  const m = meta ?? read(pdf.doc);
  const created = pdf.doc.getCreationDate(), modified = pdf.doc.getModificationDate();

  const save = async () => {
    setBusy(true);
    const d = await pdf.fresh();
    d.setTitle(m.title);
    d.setAuthor(m.author);
    d.setSubject(m.subject);
    d.setKeywords(m.keywords.split(",").map((k) => k.trim()).filter(Boolean));
    d.setCreator(m.creator);
    d.setProducer(m.producer);
    d.setModificationDate(new Date());
    await pdf.save(d, "edited");
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Panel title={<span className="truncate">{pdf.file.name}</span>} actions={<button className="btn-ghost h-8 text-xs" onClick={() => setMeta({ title: "", author: "", subject: "", keywords: "", creator: "", producer: "" })}><Eraser className="size-3.5" /> Clear all</button>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className={f.key === "keywords" || f.key === "title" ? "sm:col-span-2" : ""}>
              <span className="label">{f.label}</span>
              <input className="input" value={m[f.key]} onChange={(e) => setMeta({ ...m, [f.key]: e.target.value })} placeholder="—" />
            </label>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Document">
          <PreviewThumb file={pdf.file} className="mx-auto mb-4 block h-44 w-32" />
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Pages</dt><dd className="font-mono">{pdf.doc.getPageCount()}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-muted">Created</dt><dd className="text-right font-mono text-xs">{created?.toLocaleString() ?? "—"}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-muted">Modified</dt><dd className="text-right font-mono text-xs">{modified?.toLocaleString() ?? "—"}</dd></div>
          </dl>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={busy} onClick={save}><Download className="size-4" /> {busy ? "Saving…" : "Save PDF"}</button>
        <button className="btn-ghost w-full text-xs" onClick={pdf.reset}>Choose another PDF</button>
        <p className="text-xs text-muted">Tip: clear every field before sharing a PDF to remove names and app details.</p>
      </div>
    </div>
  );
}
