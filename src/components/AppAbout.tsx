import { Check } from "lucide-react";
import { JsonLd } from "./JsonLd";
import { FaqList } from "./Faq";
import { appJsonLd, breadcrumbJsonLd, faqJsonLd, type Faq } from "@/lib/seo";

type Props = { name: string; heading: string; intro: string; path: string; category: string; features: string[]; steps: string[]; faqs: Faq[] };

/** Server-rendered explainer under a browser-only app, so search engines and AI assistants can read what it does. */
export function AppAbout({ name, heading, intro, path, category, features, steps, faqs }: Props) {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-14 sm:px-6">
      <JsonLd data={[appJsonLd({ name, description: intro, path, category, features }), breadcrumbJsonLd([{ name: "Home", path: "/" }, { name, path }]), faqJsonLd(faqs)]} />
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">{heading}</h2>
        <p className="mt-3 leading-relaxed text-muted">{intro}</p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">How it works</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted marker:text-fg">
          {steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>
      <FaqList faqs={faqs} />
    </div>
  );
}
