"use client";

import dynamic from "next/dynamic";

// Study relies on IndexedDB, canvas and pdf.js, so it only runs in the browser.
export const StudyLoader = dynamic(() => import("./StudyApp"), {
  ssr: false,
  loading: () => <div className="grid h-[60vh] place-items-center text-sm text-muted">Loading DevyKit Study…</div>,
});
