"use client";

import dynamic from "next/dynamic";

// The editor uses IndexedDB, CodeMirror and pdf.js, so it only runs in the browser.
export const LatexLoader = dynamic(() => import("./LatexApp"), {
  ssr: false,
  loading: () => <div className="grid h-[60vh] place-items-center text-sm text-muted">Loading the LaTeX editor…</div>,
});
