import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Eye, FileCode2, FileDown, MousePointerClick, PencilLine, ShieldCheck, Sparkles } from "lucide-react";
import { AppAbout } from "@/components/AppAbout";
import { RESUME_TEMPLATES, type ResumeTemplate } from "@/lib/resumeTemplates";
import { cn } from "@/lib/utils";

const description = "Free ATS-friendly resume templates in LaTeX. Pick a template, fill it in with the built-in instructions in DevyKit's online LaTeX editor, and download a PDF. No sign-up.";

export const metadata: Metadata = {
  title: "Free ATS resume templates (LaTeX), no sign-up",
  description,
  keywords: ["ats resume template", "ats friendly resume", "latex resume template", "free resume template", "resume builder", "resume latex", "one page resume", "fresher resume", "internship resume", "overleaf resume"],
  alternates: { canonical: "/resume" },
  openGraph: { url: "/resume", title: "DevyKit Resume: free ATS resume templates", description },
  twitter: { card: "summary_large_image", title: "DevyKit Resume: free ATS resume templates", description },
};

const STEPS = [
  { icon: MousePointerClick, title: "Pick a template", body: "Choose a layout below. It opens in the LaTeX editor." },
  { icon: PencilLine, title: "Fill in the placeholders", body: "Instructions at the top of the file show what to change." },
  { icon: FileDown, title: "Compile and download", body: "Press Compile and save your resume as a PDF." },
];

export default function ResumeTemplatesPage() {
  return (
    <>
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:py-12">
        {/* Header */}
        <header className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30"><ShieldCheck className="size-3.5" /> ATS-optimized</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-fg"><Sparkles className="size-3" /> New</span>
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">DevyKit Resume templates</h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Pick a template, edit it in the LaTeX editor and download a clean PDF that applicant tracking systems can read. Free, with no sign-up, and your projects stay in your browser.
          </p>
        </header>

        {/* Steps */}
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card flex items-start gap-3 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/25"><s.icon className="size-4" /></span>
              <span>
                <span className="block text-sm font-medium"><span className="text-muted">{i + 1}.</span> {s.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>

        {/* Available */}
        <section>
          <SectionHead title="Templates" subtitle="Pick one to open it in the editor." />
          <div className="grid gap-5 xl:grid-cols-2">
            {RESUME_TEMPLATES.map((t) => <ReadyCard key={t.id} t={t} />)}
            <div className="grid min-h-40 place-items-center rounded-3xl border border-dashed border-border-strong p-8 text-center">
              <div>
                <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-surface-2 text-muted ring-1 ring-border"><Clock className="size-5" /></span>
                <p className="mt-4 font-semibold">More templates coming soon</p>
                <p className="mt-1 text-sm text-muted">We&apos;re writing new resume layouts. Check back soon.</p>
              </div>
            </div>
          </div>
        </section>

        <p className="card flex flex-wrap items-center gap-3 p-4 text-sm text-muted">
          <FileCode2 className="size-4 shrink-0 text-accent" />
          <span className="flex-1">Prefer to start from scratch? The LaTeX editor opens with a blank document.</span>
          <Link href="/latex" className="btn-secondary h-9 px-3">Open the LaTeX editor <ArrowRight className="size-4" /></Link>
        </p>
      </div>

      <AppAbout
        name="DevyKit Resume"
        heading="Free ATS-friendly resume templates"
        intro="DevyKit Resume is a set of free resume templates written in LaTeX. Each one opens in DevyKit's online LaTeX editor with instructions at the top of the file, so you can replace the placeholders with your own details, compile and download a PDF. The layouts use one column, standard section headings and real text so applicant tracking systems can read them. Projects are saved in your browser with no account."
        path="/resume"
        category="BusinessApplication"
        features={[
          "ATS-friendly one-column layouts",
          "Editing instructions inside every template",
          "Full one-page resume ready to fill in",
          "Compile to PDF in the browser",
          "No sign-up, no watermark",
          "Projects saved on your device",
        ]}
        steps={[
          "Choose a resume template on this page.",
          "It opens in the LaTeX editor. Read the instructions at the top of the file.",
          "Replace the placeholders (Your Name, Job Title 1, Project 1 and so on) with your details.",
          "Press Compile, check the preview and download the PDF.",
        ]}
        faqs={[
          { q: "How do I make an ATS-friendly resume for free?", a: "Pick the ATS Classic template. It opens in DevyKit's free LaTeX editor as a full one-page, one-column resume. Replace the placeholders with your own details, press Compile and download the PDF." },
          { q: "Why is the template ATS-friendly?", a: "Applicant tracking systems read resumes top to bottom as text. The template uses a single column, standard headings like Education, Skills and Experience, and real selectable text, with no text boxes or images that parsers can scramble." },
          { q: "Do I need to know LaTeX?", a: "No. The instructions at the top of the file explain what to change, and every placeholder describes what to write there. You only edit the text between the braces." },
          { q: "Is my resume uploaded anywhere?", a: "Your project is saved in your browser. When you press Compile, the LaTeX source is sent to the free TeXLive.net service to build the PDF and is not stored." },
          { q: "Will there be more templates?", a: "Yes. More resume templates are coming soon." },
        ]}
      />
    </>
  );
}

function ReadyCard({ t }: { t: ResumeTemplate }) {
  const href = `/resume/${t.id}`;
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:border-emerald-400/50 sm:flex-row">
      <Link href={href} className="relative block shrink-0 bg-surface-2/60 p-4 pb-0 sm:w-[46%] sm:pb-4" aria-label={`Use the ${t.name} template`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.preview} alt={`${t.name} resume template preview`} width={720} height={1019} className="mx-auto w-full rounded-t-md shadow-xl ring-1 ring-black/10 transition group-hover:-translate-y-1 sm:rounded-md" />
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white shadow-lg"><ShieldCheck className="size-3.5" /> ATS</span>
      </Link>
      <div className="flex flex-1 flex-col border-t border-border p-4 sm:border-l sm:border-t-0 sm:p-6">
        <span className="mb-2 w-fit rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">Ready to use</span>
        <h3 className="text-lg font-semibold">{t.name}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t.description}</p>
        <p className="mt-2 text-xs text-muted"><span className="font-medium text-fg">Best for:</span> {t.bestFor}</p>
        <Tags tags={t.tags} />
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={href} className="btn h-10 flex-1 whitespace-nowrap bg-emerald-500 px-4 text-white shadow-md hover:bg-emerald-400">
            Use template <ArrowRight className="size-4" />
          </Link>
          <a href={t.pdf} target="_blank" rel="noopener" className="btn-secondary h-10 px-3" title="Preview the PDF">
              <Eye className="size-4" /> Preview
          </a>
        </div>
      </div>
    </article>
  );
}

function Tags({ tags, small }: { tags: string[]; small?: boolean }) {
  return (
    <div className={cn("mt-auto flex flex-wrap gap-1.5", small ? "pt-2" : "pt-3")}>
      {tags.map((g) => (
        <span key={g} className={cn("rounded-full bg-surface-2 text-muted ring-1 ring-border", small ? "px-1.5 py-px text-[10px]" : "px-2 py-0.5 text-[11px]")}>{g}</span>
      ))}
    </div>
  );
}

function SectionHead({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </div>
  );
}
