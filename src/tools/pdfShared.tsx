"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { FileDrop } from "@/components/FileDrop";
import { baseName, downloadBlob } from "@/lib/utils";
import { ErrorNote, usePendingFile } from "./shared";

/** Load one PDF (from a drop or the home page hand-off) and keep it in state. */
export function usePdf() {
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PDFDocument | null>(null);
  const [error, setError] = useState("");

  const pick = async (f: File) => {
    setError("");
    try {
      setDoc(await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true, updateMetadata: false }));
      setFile(f);
    } catch {
      setError("That file couldn’t be read as a PDF.");
    }
  };
  usePendingFile(pick);

  const reset = () => { setFile(null); setDoc(null); };

  /** Reload from the original bytes so repeated saves never stack edits. */
  const fresh = async () => PDFDocument.load(await file!.arrayBuffer(), { ignoreEncryption: true, updateMetadata: false });

  const save = async (d: PDFDocument, suffix: string) => {
    const bytes = await d.save();
    downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(file!.name)}-${suffix}.pdf`);
  };

  const drop = (title: string) => (
    <div className="space-y-3">
      <FileDrop accept="application/pdf,.pdf" onFiles={(f) => pick(f[0])} title={title} />
      <ErrorNote>{error}</ErrorNote>
    </div>
  );

  return { file, doc, reset, fresh, save, drop };
}
