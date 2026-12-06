// Copies pdf.js runtime assets (worker, standard fonts, image-decoder wasm) into
// /public/pdfjs so they're served from this site, never a CDN, and always match
// the installed pdfjs-dist version. They're only downloaded when a PDF is previewed.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const root = dirname(require.resolve("pdfjs-dist/package.json"));
const out = join("public", "pdfjs");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, "build", "pdf.worker.min.mjs"), join(out, "pdf.worker.min.mjs"));
cpSync(join(root, "standard_fonts"), join(out, "standard_fonts"), { recursive: true });
cpSync(join(root, "wasm"), join(out, "wasm"), { recursive: true });
console.log("Copied pdf.js assets to public/pdfjs/");
