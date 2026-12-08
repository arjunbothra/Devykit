import Link from "next/link";
import { ArrowRight, BookOpen, Check, Download, FileText, FileUser, ShieldCheck, Sparkles, X } from "lucide-react";

export const RESUME_HREF = "/latex?template=resume";
import { cn } from "@/lib/utils";

/** A tiny drawn resume: lines of "text", with an optional messy two-column layout. */
function MiniResume({ messy, className }: { messy?: boolean; className?: string }) {
  const line = (w: string, dark?: boolean) => <span className={cn("block h-[3px] rounded-full", dark ? "bg-zinc-700" : "bg-zinc-300")} style={{ width: w }} />;
  if (messy) {
    return (
      <div className={cn("flex gap-1.5 rounded-md bg-white p-2", className)}>
        <div className="flex w-[38%] flex-col gap-1 rounded-sm bg-sky-100 p-1">
          <span className="mx-auto mb-0.5 block size-4 rounded-full bg-sky-300" />
          {line("90%", true)}{line("70%")}{line("80%")}
          <span className="mt-1 grid grid-cols-3 gap-0.5">{[...Array(6)].map((_, i) => <span key={i} className="h-1.5 rounded-[1px] bg-sky-300" />)}</span>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          {line("70%", true)}{line("95%")}{line("85%")}
          <span className="my-0.5 grid grid-cols-2 gap-0.5">{[...Array(4)].map((_, i) => <span key={i} className="h-2 rounded-[1px] border border-zinc-300" />)}</span>
          {line("90%")}{line("60%")}
        </div>
      </div>
    );
  }
  return (
    <div className={cn("flex flex-col gap-1 rounded-md bg-white p-2", className)}>
      <span className="mx-auto block h-[5px] w-1/2 rounded-full bg-zinc-800" />
      <span className="mx-auto mb-1 block h-[2px] w-3/4 rounded-full bg-zinc-300" />
      {line("35%", true)}<span className="block h-px bg-zinc-400" />{line("92%")}{line("85%")}
      {line("35%", true)}<span className="block h-px bg-zinc-400" />{line("95%")}{line("88%")}{line("70%")}
    </div>
  );
}

/** Hero spotlight: the first thing on the page. */
export function ResumeSpotlight() {
  return (
    <Link
      href={RESUME_HREF}
      className="card group mb-5 flex max-w-xl items-center gap-4 border-emerald-400/30 p-3 pr-4 transition hover:border-emerald-400/60"
    >
      <div className="relative w-16 shrink-0 -rotate-3 transition group-hover:rotate-0">
        <MiniResume className="h-[76px] shadow-lg" />
        <span className="absolute -bottom-2 -right-3 flex items-center gap-0.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-md ring-2 ring-[#101014]">
          <Check className="size-3" /> ATS
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-1.5 py-px text-accent-fg"><Sparkles className="size-3" /> New</span>
          <span className="text-emerald-300">ATS resume template</span>
        </p>
        <p className="mt-1 font-semibold leading-snug">Make an ATS-friendly resume in LaTeX</p>
        <p className="mt-0.5 text-xs text-muted">Free · full one-page template · step-by-step instructions · PDF</p>
      </div>
      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition group-hover:bg-emerald-400 sm:inline-flex">
        Start now <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

/** Full-width banner that shows *why* ATS formatting matters. */
export function ResumeBanner() {
  return (
    <section className="study-banner relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-surface p-6 sm:p-10">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-11 place-items-center rounded-2xl bg-emerald-500 text-white shadow-lg"><FileUser className="size-5" /></span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30"><ShieldCheck className="size-3.5" /> ATS-optimized</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-fg"><Sparkles className="size-3" /> New</span>
          </div>
          <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
            Get your resume past the <span className="text-emerald-300">ATS robots.</span>
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
            Most companies screen resumes with an applicant tracking system before a person reads them. Fancy columns, tables and graphics get scrambled. DevyKit&apos;s <span className="font-medium text-fg">LaTeX resume template</span> is built to be read: one column, standard headings and real text, with instructions inside so you can fill it in fast.
          </p>
          <ul className="mt-6 grid max-w-xl gap-2.5 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, text: "ATS-friendly one-column layout" },
              { icon: FileText, text: "A full page ready to fill in" },
              { icon: BookOpen, text: "Editing instructions built in" },
              { icon: Download, text: "Compile to PDF, free, no sign-up" },
            ].map((f) => (
              <li key={f.text} className="flex items-center gap-2.5 text-sm">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-emerald-400 ring-1 ring-border"><f.icon className="size-3.5" /></span>
                {f.text}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={RESUME_HREF} className="btn h-11 bg-emerald-500 px-5 text-[15px] text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-400">
              Open the resume template <ArrowRight className="size-4" />
            </Link>
            <span className="text-xs text-muted">Opens in the LaTeX editor · saved in your browser</span>
          </div>
        </div>

        {/* Before / after */}
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <figure className="space-y-3">
            <div className="relative rotate-[-2deg] opacity-80">
              <MiniResume messy className="aspect-[3/4] shadow-xl" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-10 place-items-center rounded-full bg-red-500 text-white shadow-lg ring-4 ring-red-500/25"><X className="size-5" /></span>
              </span>
            </div>
            <figcaption className="text-center">
              <span className="block text-sm font-medium">Typical template</span>
              <span className="mt-1 inline-block rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-300">Columns get scrambled</span>
            </figcaption>
          </figure>
          <figure className="space-y-3">
            <div className="relative rotate-[2deg]">
              <MiniResume className="aspect-[3/4] shadow-xl ring-2 ring-emerald-400/60" />
              <span className="absolute -right-2 -top-2 flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-1 text-xs font-bold text-white shadow-lg"><ShieldCheck className="size-3.5" /> ATS</span>
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-10 place-items-center rounded-full bg-emerald-500 text-white shadow-lg ring-4 ring-emerald-500/25"><Check className="size-5" /></span>
              </span>
            </div>
            <figcaption className="text-center">
              <span className="block text-sm font-medium">DevyKit template</span>
              <span className="mt-1 inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">Clean, parseable text</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
