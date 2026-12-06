import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { SITE, THEME_CLASSES, TOOLS } from "@/lib/tools";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${SITE.name} · ${TOOLS.length} free browser tools`, template: `%s · ${SITE.name}` },
  description: `${SITE.tagline} Compress images, merge PDFs, format JSON and more. Your files never leave your device.`,
};

// When a theme is forced it's written straight into the HTML (no script, no flash).
// Otherwise this runs before paint to apply the visitor's saved choice; Glass is the default.
const themeScript = `(function(){try{var t=localStorage.getItem('dk:theme')||'glass';var c=document.documentElement.classList;if(t==='glass'){c.add('dark','glass')}else if(t==='dark'){c.add('dark')}}catch(e){document.documentElement.classList.add('dark','glass')}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} antialiased ${SITE.forcedTheme ? THEME_CLASSES[SITE.forcedTheme] : ""}`}>
      <head>
        {!SITE.forcedTheme && <script dangerouslySetInnerHTML={{ __html: themeScript }} />}
      </head>
      <body className="min-h-dvh">
        {/* Lens for Glass mode: gently bends what's behind glass panes (used via backdrop-filter). */}
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <filter id="lg-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="11" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="3" result="smooth" />
            <feDisplacementMap in="SourceGraphic" in2="smooth" scale="34" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <AppShell>{children}</AppShell>
        <Analytics />
      </body>
    </html>
  );
}
