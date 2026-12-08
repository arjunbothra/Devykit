import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { SITE, THEME_CLASSES, TOOLS } from "@/lib/tools";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION = `${TOOLS.length} free online tools that run entirely in your browser: compress images, merge PDFs, format JSON, build an ATS-friendly resume, write LaTeX and more. No uploads, no sign-up.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE.name}: ${TOOLS.length} free private online tools`, template: `%s | ${SITE.name}` },
  description: DESCRIPTION,
  applicationName: SITE.name,
  keywords: ["free online tools", "browser tools", "no upload", "private", "image compressor", "merge pdf", "json formatter", "resume builder", "ats resume", "latex editor", "pdf tools", "developer tools"],
  authors: [{ name: SITE.name, url: SITE_URL }],
  creator: SITE.name,
  publisher: SITE.name,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: "/", title: `${SITE.name}: free private online tools`, description: DESCRIPTION },
  twitter: { card: "summary_large_image", creator: SITE.x.handle, site: SITE.x.handle, title: `${SITE.name}: free private online tools`, description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { title: SITE.name, capable: true, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#101014", colorScheme: "dark" };

// When a theme is forced it's written straight into the HTML (no script, no flash).
// Otherwise this runs before paint to apply the visitor's saved choice; Glass is the default.
const themeScript = `(function(){try{var t=localStorage.getItem('dk:theme')||'glass';var c=document.documentElement.classList;if(t==='glass'){c.add('dark','glass')}else if(t==='dark'){c.add('dark')}}catch(e){document.documentElement.classList.add('dark','glass')}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} antialiased ${SITE.forcedTheme ? THEME_CLASSES[SITE.forcedTheme] : ""}`}>
      <head>
        {!SITE.forcedTheme && <script dangerouslySetInnerHTML={{ __html: themeScript }} />}
      </head>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body>; don't treat that as a mismatch. */}
      <body className="min-h-dvh" suppressHydrationWarning>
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
