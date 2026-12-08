import { CATEGORIES, SITE, TOOLS, toolHref, type Tool } from "./tools";

export const SITE_URL = "https://devykit.site";
export const abs = (path: string) => new URL(path, SITE_URL).toString();

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** The site itself and who runs it: the main signal Google uses for the site name and logo. */
export function siteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE.name,
      alternateName: ["DevyKit Tools", "devykit.site"],
      url: SITE_URL,
      description: `${TOOLS.length} free online tools for images, PDFs, data, text and more that run entirely in your browser. Files are never uploaded.`,
      inLanguage: "en",
      publisher: { "@id": ORG_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE.name,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: abs("/icon-512.png"), width: 512, height: 512 },
      sameAs: [SITE.x.href, SITE.coffee],
    },
  ];
}

const priceFree = { "@type": "Offer", price: "0", priceCurrency: "USD" };

export function appJsonLd(opts: { name: string; description: string; path: string; category?: string; features?: string[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    applicationCategory: opts.category ?? "UtilitiesApplication",
    operatingSystem: "Any (runs in a web browser)",
    browserRequirements: "Requires JavaScript and a modern browser",
    isAccessibleForFree: true,
    offers: priceFree,
    featureList: opts.features,
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export type Faq = { q: string; a: string };
export function faqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function itemListJsonLd(name: string, tools: Tool[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: tools.length,
    itemListElement: tools.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: abs(toolHref(t)) })),
  };
}

const APP_CATEGORY: Record<string, string> = {
  images: "MultimediaApplication", media: "MultimediaApplication", design: "DesignApplication",
  developer: "DeveloperApplication", data: "DeveloperApplication", security: "SecurityApplication",
  business: "BusinessApplication", pdf: "BusinessApplication", text: "UtilitiesApplication",
  utilities: "UtilitiesApplication", social: "SocialNetworkingApplication", files: "UtilitiesApplication",
};

/** Per-tool FAQs: specific enough to answer real questions, honest about how it works. */
export function toolFaqs(t: Tool): Faq[] {
  const cat = CATEGORIES.find((c) => c.id === t.category)?.name.toLowerCase() ?? "online";
  const handlesFiles = !!t.accepts || ["images", "pdf", "media", "files"].includes(t.category);
  return [
    { q: `Is ${t.name} free?`, a: `Yes. ${t.name} on ${SITE.name} is completely free, with no sign-up, no watermark and no usage limits.` },
    handlesFiles
      ? { q: `Are my files uploaded to a server?`, a: `No. ${t.name} processes your files inside your browser on your own device. They are never uploaded, so it is safe for private or confidential documents.` }
      : { q: `Is my data sent anywhere?`, a: `No. Everything you type into ${t.name} is processed locally in your browser and is never sent to a server.` },
    { q: `What does ${t.name} do?`, a: `${t.description} It is one of ${TOOLS.length} free ${SITE.name} tools, in the ${cat} category.` },
    { q: `Does ${t.name} work offline or on mobile?`, a: `It runs in any modern browser on desktop or mobile. Once the page has loaded it keeps working even if your connection drops.` },
  ];
}

export function toolAppCategory(t: Tool) {
  return APP_CATEGORY[t.category] ?? "UtilitiesApplication";
}

/** Render JSON-LD. Escapes "<" so tool text can never break out of the script tag. */
export function jsonLdHtml(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
