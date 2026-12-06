"use client";
/* eslint-disable @next/next/no-img-element -- local blob preview */

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { FileDrop } from "@/components/FileDrop";
import { baseName, canvasToBlob, downloadBlob } from "@/lib/utils";
import { ErrorNote, Panel, Segmented, usePendingFile } from "./shared";

/** Remove scripts, event handlers and external references before rendering. */
function sanitize(svg: string) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.nodeName !== "svg") throw new Error("This doesn’t look like a valid SVG.");
  doc.querySelectorAll("script, foreignObject").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || (/href$/i.test(a.name) && /^\s*(javascript:|https?:)/i.test(a.value))) el.removeAttribute(a.name);
    });
  });
  return doc.documentElement as unknown as SVGSVGElement;
}

function intrinsicSize(svg: SVGSVGElement) {
  const w = parseFloat(svg.getAttribute("width") ?? ""), h = parseFloat(svg.getAttribute("height") ?? "");
  const vb = svg.getAttribute("viewBox")?.split(/[\s,]+/).map(Number);
  if (w && h) return { w, h };
  if (vb?.length === 4) return { w: vb[2], h: vb[3] };
  return { w: 300, h: 150 };
}

export default function SvgToPng() {
  const [name, setName] = useState("image");
  const [svgText, setSvgText] = useState("");
  const [scale, setScale] = useState("2");
  const [customW, setCustomW] = useState(1024);
  const [bg, setBg] = useState<"transparent" | "white" | "custom">("transparent");
  const [color, setColor] = useState("#000000");
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [size, setSize] = useState({ w: 0, h: 0 });

  const pick = async (f: File) => {
    setName(baseName(f.name));
    setSvgText(await f.text());
  };
  usePendingFile(pick);

  useEffect(() => {
    if (!svgText) return;
    let u = "";
    const id = requestAnimationFrame(() => {
      try {
        const el = sanitize(svgText);
        setSize(intrinsicSize(el));
        u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)], { type: "image/svg+xml" }));
        setUrl(u);
        setError("");
      } catch (e) {
        setError((e as Error).message);
      }
    });
    return () => { cancelAnimationFrame(id); if (u) URL.revokeObjectURL(u); };
  }, [svgText]);

  const outW = scale === "custom" ? customW : Math.round(size.w * +scale);
  const outH = size.w ? Math.round((outW * size.h) / size.w) : 0;

  const download = async () => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext("2d")!;
    if (bg !== "transparent") { ctx.fillStyle = bg === "white" ? "#ffffff" : color; ctx.fillRect(0, 0, outW, outH); }
    ctx.drawImage(img, 0, 0, outW, outH);
    downloadBlob(await canvasToBlob(c, "image/png"), `${name}-${outW}x${outH}.png`);
  };

  if (!svgText) {
    return (
      <div className="space-y-3">
        <FileDrop accept=".svg,image/svg+xml" onFiles={(f) => pick(f[0])} title="Drop an SVG file" />
        <Panel title="…or paste SVG code">
          <textarea className="textarea h-32" placeholder="<svg xmlns=…" onChange={(e) => e.target.value.includes("<svg") && setSvgText(e.target.value)} />
        </Panel>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Panel title={`${name}.svg · ${Math.round(size.w)} × ${Math.round(size.h)}`} actions={<button className="btn-ghost h-8 text-xs" onClick={() => { setSvgText(""); setUrl(""); }}>New SVG</button>}>
        <ErrorNote>{error}</ErrorNote>
        {url && !error && (
          <div className={`grid min-h-72 place-items-center rounded-xl border border-border p-6 ${bg === "transparent" ? "checker" : ""}`} style={{ background: bg === "white" ? "#fff" : bg === "custom" ? color : undefined }}>
            <img src={url} alt="" className="max-h-96 max-w-full" />
          </div>
        )}
      </Panel>
      <div className="space-y-4">
        <Panel title="Output">
          <div className="space-y-4">
            <Segmented value={scale} onChange={setScale} options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "4", label: "4×" }, { value: "custom", label: "Width" }]} />
            {scale === "custom" && <input type="number" className="input font-mono" value={customW} onChange={(e) => setCustomW(Math.max(1, Math.min(8000, +e.target.value || 1)))} />}
            <div>
              <span className="label">Background</span>
              <Segmented value={bg} onChange={setBg} options={[{ value: "transparent", label: "None" }, { value: "white", label: "White" }, { value: "custom", label: "Color" }]} />
              {bg === "custom" && <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="mt-2 size-9 rounded-lg border border-border" />}
            </div>
          </div>
        </Panel>
        <button className="btn-primary h-10 w-full" disabled={!url || !!error} onClick={download}><Download className="size-4" /> PNG {outW} × {outH}</button>
        <p className="text-xs text-muted">Scripts and external links inside the SVG are removed before it’s rendered.</p>
      </div>
    </div>
  );
}
