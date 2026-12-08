import Link from "next/link";
import { ArrowRight, Check, FileUser, Zap } from "lucide-react";
import { RESUME_HREF } from "./ResumePromo";
import { CATEGORIES, TOOLS, toolHref } from "@/lib/tools";

/** One-click shortcuts to the everyday tools, shown beside the hero. */
// The ATS resume tile takes the first two cells; these fill the other seven.
const SLUGS = [
  "image-compressor",
  "merge-pdf", "json-formatter", "compress-pdf",
  "image-resizer", "qr-code-generator", "password-generator",
];

export function QuickLaunch() {
  const tools = SLUGS.map((s) => TOOLS.find((t) => t.slug === s)).filter((t) => !!t);
  return (
    <section className="card flex flex-1 flex-col p-4" aria-label="Quick launch">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted"><Zap className="size-3.5 text-accent" /> Quick launch</p>
        <Link href="#all-tools" className="group inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
          All tools <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="grid flex-1 auto-rows-fr grid-cols-3 gap-2">
        <Link href={RESUME_HREF} className="group col-span-2 flex items-center gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-3 transition hover:border-emerald-400/70 hover:bg-emerald-500/15">
          <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white shadow-md transition group-hover:scale-105">
            <FileUser className="size-5" />
            <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-white text-emerald-600 shadow"><Check className="size-2.5" /></span>
          </span>
          <span className="min-w-0 text-left">
            <span className="block text-sm font-semibold leading-tight">ATS Resume Template</span>
            <span className="mt-0.5 block text-[11px] leading-tight text-emerald-300">New · LaTeX, one page</span>
          </span>
        </Link>
        {tools.map((t) => {
          const tint = CATEGORIES.find((c) => c.id === t.category)?.tint;
          return (
            <Link key={t.slug} href={toolHref(t)} className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface-2/40 px-2 py-3 text-center transition hover:border-accent/50 hover:bg-surface-2">
              <span className={`grid size-9 place-items-center rounded-xl ${tint} transition group-hover:scale-105`}><t.icon className="size-4" /></span>
              <span className="line-clamp-2 text-xs font-medium leading-tight">{t.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
