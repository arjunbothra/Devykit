import { ImageResponse } from "next/og";
import { SITE, TOOLS } from "./tools";

// Inlined (not read from disk) so it also works if an image is rendered on a serverless function.
const LOGO = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">\n  <defs>\n    <linearGradient id="g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">\n      <stop stop-color="#7C6CFF"/>\n      <stop offset="1" stop-color="#C04DFF"/>\n    </linearGradient>\n  </defs>\n  <rect width="32" height="32" rx="9" fill="url(#g)"/>\n  <path d="M10 9.5h4.75a6.5 6.5 0 0 1 0 13H10z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>\n  <path d="M14.2 13.6l2.4 2.4-2.4 2.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>\n  <path d="M24.5 6.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="#fff"/>\n</svg>`).toString("base64")}`;

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared 1200×630 share card: solid dark backdrop, logo, title and a line of detail. */
export async function ogImage({ eyebrow, title: rawTitle, subtitle: raw }: { eyebrow?: string; title: string; subtitle: string }) {
  // The built-in font has no arrow glyphs (e.g. "CSV ⇄ JSON"); spell them out.
  const arrows = (t: string) => t.replace(/\s*[\u2190-\u21ff]\s*/g, " / ");
  const subtitle = arrows(raw);
  const title = arrows(rawTitle);
  const logo = LOGO;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#101014", color: "#fff", padding: "64px 72px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={72} height={72} alt="" />
          <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>{SITE.name}</span>
          <span style={{ marginLeft: "auto", fontSize: 24, color: "#a99bff", border: "2px solid rgba(169,155,255,0.4)", borderRadius: 999, padding: "8px 22px" }}>100% in your browser</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {eyebrow && <span style={{ fontSize: 28, color: "#a99bff", textTransform: "uppercase", letterSpacing: 3 }}>{eyebrow}</span>}
          <span style={{ fontSize: title.length > 28 ? 68 : 84, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{title}</span>
          <span style={{ fontSize: 32, color: "#b4b4c2", lineHeight: 1.35, maxWidth: 1000 }}>{subtitle}</span>
        </div>
        <div style={{ display: "flex", gap: 28, fontSize: 24, color: "#8a8a99" }}>
          <span>Free</span><span>·</span><span>No uploads</span><span>·</span><span>No sign-up</span><span>·</span><span>{TOOLS.length} tools</span><span style={{ marginLeft: "auto", color: "#d4d4dc" }}>devykit.site</span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
