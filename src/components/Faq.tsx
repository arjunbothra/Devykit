import { ChevronDown } from "lucide-react";
import type { Faq } from "@/lib/seo";

/** Visible FAQ (answers stay in the HTML even when collapsed, so crawlers can read them). */
export function FaqList({ faqs, title = "Frequently asked questions", className }: { faqs: Faq[]; title?: string; className?: string }) {
  return (
    <section className={className}>
      <h2 className="mb-4 text-lg font-semibold tracking-tight">{title}</h2>
      <div className="card divide-y divide-border">
        {faqs.map((f) => (
          <details key={f.q} className="group px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
              <h3>{f.q}</h3>
              <ChevronDown className="size-4 shrink-0 text-muted transition group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
