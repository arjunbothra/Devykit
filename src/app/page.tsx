import Link from "next/link";
import { ArrowRight, BookOpen, CloudOff, Code2, Coffee, FileCode2, FileUser, Lock, NotebookPen, UserX, Zap } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { CATEGORIES, SITE, TOOLS, toolsIn } from "@/lib/tools";
import { ToolGrid } from "@/components/ToolCard";
import { UniversalDrop } from "@/components/UniversalDrop";
import { RecentAndFavorites } from "@/components/PersonalSections";
import { SponsorPanel } from "@/components/SponsorPanel";
import { QuickLaunch } from "@/components/QuickLaunch";
import { RESUME_HREF, ResumeBanner, ResumeSpotlight } from "@/components/ResumePromo";
import { cn } from "@/lib/utils";
import { JsonLd } from "@/components/JsonLd";
import { FaqList } from "@/components/Faq";
import { faqJsonLd, siteJsonLd, type Faq } from "@/lib/seo";

const HOME_FAQS: Faq[] = [
  { q: "What is DevyKit?", a: `DevyKit is a free collection of ${TOOLS.length} online tools for images, PDFs, data, text, design, security and more. Every tool runs inside your web browser, so your files are never uploaded to a server.` },
  { q: "Is DevyKit really free?", a: "Yes. Every tool is free to use with no account, no watermark and no usage limits." },
  { q: "Are my files uploaded anywhere?", a: "No. DevyKit processes images, PDFs and text locally on your device using your browser. The one exception is the LaTeX editor's Compile button, which sends your LaTeX source to the free TeXLive.net service to build the PDF; editing and saving stay on your device." },
  { q: "How do I make an ATS-friendly resume for free?", a: "Open the ATS resume template in DevyKit's free LaTeX editor. It is a full one-page, one-column resume with instructions at the top of the file. Replace the placeholders (Your Name, Job Title 1, Project 1 and so on), press Compile and download the PDF." },
  { q: "Can I merge or compress PDFs without uploading them?", a: "Yes. DevyKit's Merge PDF, Compress PDF, Split PDF and other PDF tools work entirely in your browser, which makes them safe for private documents." },
  { q: "Does DevyKit work on mobile and offline?", a: "DevyKit works in any modern browser on phones, tablets and computers. Once a tool has loaded it keeps working even if your internet connection drops." },
];

const PROMISES = [
  { icon: Lock, title: "No uploads", body: "Files are read and processed by this tab." },
  { icon: UserX, title: "No account", body: "Nothing to sign up for, nothing tracked." },
  { icon: CloudOff, title: "Works offline", body: "Once loaded, tools keep working." },
  { icon: Zap, title: "Instant", body: "No queues or servers — just your device." },
];

export default function Home() {
  const featured = TOOLS.filter((t) => t.featured).slice(0, 12).map((t) => t.slug);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:py-12">
      <JsonLd data={[...siteJsonLd(), faqJsonLd(HOME_FAQS)]} />
      {/* Hero */}
      <section className="grid items-stretch gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-8">
          <div>
            <ResumeSpotlight />
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-xs shadow-sm">
              <LogoMark className="size-5" />
              <span className="font-medium">Presenting {SITE.name}</span>
              <span className="h-3 w-px bg-border" />
              <span className="inline-flex items-center gap-1.5 text-muted">
                <span className="size-1.5 rounded-full bg-success" /> {TOOLS.length} tools · 100% in-browser
              </span>
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Every everyday tool,{" "}
              <span className="bg-gradient-to-r from-accent to-fuchsia-500 bg-clip-text text-transparent">private by default.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Compress images, merge PDFs, format JSON, generate passwords and more. {SITE.name} runs entirely on your device — your files never leave it.
            </p>
            <p className="mt-4 flex max-w-xl items-start gap-2.5 border-l-2 border-accent pl-3 text-sm leading-relaxed text-muted">
              <Code2 className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                <span className="font-medium text-fg">Made by a developer, for your ease.</span> I got tired of uploading private files to sketchy
                websites just to resize a photo or merge two PDFs, so I built the toolkit I wanted, and made it free.{" "}
                <a href={SITE.x.href} target="_blank" rel="noopener" className="whitespace-nowrap font-medium text-accent hover:underline">— {SITE.x.handle}</a>
              </span>
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="#all-tools" className="btn-primary h-10 px-4">
                Browse tools <ArrowRight className="size-4" />
              </Link>
              <Link href="/study" className="btn-secondary h-10 px-4">
                <BookOpen className="size-4 text-accent" /> Study mode
              </Link>
              <Link href={RESUME_HREF} className="btn-secondary h-10 px-4">
                <FileUser className="size-4 text-emerald-400" /> ATS resume
              </Link>
              <a href={SITE.coffee} target="_blank" rel="noopener" className="btn-secondary h-10 px-4">
                <Coffee className="size-4 text-amber-500" /> Buy me a coffee
              </a>
            </div>
          </div>
          <UniversalDrop />
        </div>
        <div className="flex flex-col gap-4">
          <SponsorPanel />
          <QuickLaunch />
        </div>
      </section>

      {/* DevyKit Resume: the headline feature */}
      <ResumeBanner />

      {/* Study + LaTeX, compact */}
      <section className="grid gap-3 md:grid-cols-2">
        {[
          { href: "/study", icon: NotebookPen, title: "DevyKit Study", body: "Highlight, draw and add notes on your PDFs. Saved privately in your browser.", cta: "Start studying" },
          { href: "/latex", icon: FileCode2, title: "LaTeX editor", body: "Write papers, homework or slides with templates and a live PDF preview.", cta: "Open the editor" },
        ].map((f) => (
          <Link key={f.href} href={f.href} className="card group flex items-center gap-4 p-4 transition hover:border-accent/50">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent"><f.icon className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2"><span className="font-semibold">{f.title}</span><span className="rounded-full bg-accent px-1.5 py-px text-[10px] font-semibold text-accent-fg">New</span></span>
              <span className="mt-0.5 block text-sm text-muted">{f.body}</span>
            </span>
            <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-accent sm:inline-flex">{f.cta} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
          </Link>
        ))}
      </section>

      {/* Promises */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {PROMISES.map((p) => (
          <div key={p.title} className="card p-4">
            <p.icon className="size-4 text-accent" />
            <p className="mt-3 text-sm font-medium">{p.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{p.body}</p>
          </div>
        ))}
      </section>

      <RecentAndFavorites />

      {/* Popular */}
      <section>
        <SectionHead title="Popular tools" subtitle="The ones people reach for every day." />
        <ToolGrid slugs={featured} />
      </section>

      {/* Categories */}
      <section>
        <SectionHead title="Browse by category" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/category/${c.id}`} className="card group flex items-center gap-3 p-4 transition hover:border-border-strong">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.tint)}>
                <c.icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{c.name}</span>
                <span className="block text-xs text-muted">{toolsIn(c.id).length} tools</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* All tools */}
      <section id="all-tools" className="scroll-mt-20 space-y-10">
        {CATEGORIES.map((c) => (
          <div key={c.id}>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className={cn("grid size-8 place-items-center rounded-lg", c.tint)}>
                  <c.icon className="size-4" />
                </span>
                <div>
                  <h2 className="font-semibold tracking-tight">{c.name}</h2>
                  <p className="text-sm text-muted">{c.description}</p>
                </div>
              </div>
              <Link href={`/category/${c.id}`} className="shrink-0 text-sm text-muted hover:text-fg">View all {toolsIn(c.id).length} →</Link>
            </div>
            <ToolGrid slugs={toolsIn(c.id).slice(0, 8).map((t) => t.slug)} />
          </div>
        ))}
      </section>

      <FaqList faqs={HOME_FAQS} className="mx-auto max-w-3xl" />

      <footer className="flex flex-col gap-2 border-t border-border pt-6 text-sm text-muted sm:flex-row sm:justify-between">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Nothing you open here leaves your device.</span>
          <Link href="/contact" className="hover:text-fg">Contact</Link>
          <Link href="/privacy" className="hover:text-fg">Privacy</Link>
          <a href={SITE.x.href} target="_blank" rel="noopener" className="hover:text-fg">X {SITE.x.handle}</a>
          <a href={SITE.coffee} target="_blank" rel="noopener" className="hover:text-fg">Buy me a coffee</a>
        </span>
      </footer>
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
