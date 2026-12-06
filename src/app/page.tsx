import Link from "next/link";
import { ArrowRight, BookOpen, CloudOff, Code2, Coffee, Download, Eraser, Highlighter, Lock, NotebookPen, Paintbrush, PenLine, Sparkles, StickyNote, Timer, Type, UserX, Zap } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { CATEGORIES, SITE, TOOLS, toolsIn } from "@/lib/tools";
import { ToolGrid } from "@/components/ToolCard";
import { UniversalDrop } from "@/components/UniversalDrop";
import { RecentAndFavorites } from "@/components/PersonalSections";
import { SponsorPanel } from "@/components/SponsorPanel";
import { cn } from "@/lib/utils";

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
      {/* Hero */}
      <section className="grid items-stretch gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-8">
          <div>
            <Link
              href="/study"
              className="group mb-4 flex w-fit max-w-full items-center gap-2 rounded-full border border-accent/30 bg-accent-soft py-1 pl-1 pr-3 text-xs text-accent transition hover:border-accent/60"
            >
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 font-semibold text-accent-fg"><Sparkles className="size-3" /> New</span>
              <span className="truncate"><span className="font-semibold">Get more with DevyKit Study</span><span className="hidden sm:inline">, one of the best free tools for studying</span></span>
              <ArrowRight className="size-3.5 shrink-0 transition group-hover:translate-x-0.5" />
            </Link>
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
              <a href={SITE.coffee} target="_blank" rel="noopener" className="btn-secondary h-10 px-4">
                <Coffee className="size-4 text-amber-500" /> Buy me a coffee
              </a>
            </div>
          </div>
          <UniversalDrop />
        </div>
        <SponsorPanel />
      </section>

      {/* DevyKit Study */}
      <section className="study-banner relative overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-accent-soft via-surface to-surface p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <span className="relative grid size-16 shrink-0 -rotate-3 place-items-center rounded-2xl bg-gradient-to-br from-accent to-fuchsia-500 text-white shadow-lg shadow-accent/30 sm:size-[72px]">
                <NotebookPen className="size-8 sm:size-9" strokeWidth={1.75} />
                <span className="absolute -bottom-1.5 -right-1.5 grid size-6 rotate-3 place-items-center rounded-lg bg-amber-300 text-black/70 shadow-md ring-2 ring-surface"><PenLine className="size-3.5" /></span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-fg"><Sparkles className="size-3.5" /> New · Study mode</span>
            </div>
            <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
              Get more with <span className="bg-gradient-to-r from-accent to-fuchsia-500 bg-clip-text text-transparent">DevyKit Study</span>
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              One of the best free tools for studying. Open your lecture notes, textbooks or handwritten scans and make them yours, without uploading a thing.
            </p>
            <ul className="mt-6 grid max-w-xl gap-2.5 sm:grid-cols-2">
              {[
                { icon: Highlighter, text: "Highlight in 5 colours, any opacity" },
                { icon: Paintbrush, text: "Marker for handwritten notes" },
                { icon: Type, text: "Type text and sticky notes anywhere" },
                { icon: PenLine, text: "Pen, plus an eraser that wipes highlights" },
                { icon: Timer, text: "Focus timer, bookmarks and search" },
                { icon: Download, text: "Export an annotated PDF or notes" },
              ].map((f) => (
                <li key={f.text} className="flex items-center gap-2.5 text-sm">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface text-accent shadow-sm ring-1 ring-border"><f.icon className="size-3.5" /></span>
                  {f.text}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/study" className="btn-primary h-11 px-5 text-[15px]">Start studying free <ArrowRight className="size-4" /></Link>
              <span className="flex items-center gap-1.5 text-xs text-muted"><Lock className="size-3.5" /> No sign-up · saved privately in your browser</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="relative rotate-1 rounded-2xl border border-border bg-white p-5 text-[12px] leading-relaxed text-zinc-600 shadow-2xl">
              <div className="mb-3 flex items-center gap-1 rounded-lg bg-zinc-100 p-1 text-zinc-500">
                {[Highlighter, Paintbrush, Type, StickyNote, PenLine, Eraser].map((I, i) => <span key={i} className={`grid size-6 place-items-center rounded-md ${i === 1 ? "bg-white text-violet-600 shadow-sm" : ""}`}><I className="size-3.5" /></span>)}
              </div>
              <p className="mb-2 text-sm font-semibold text-zinc-900">Lecture 4 · Photosynthesis</p>
              <p>Light reactions take place in the <span className="rounded-sm bg-yellow-300/70 px-0.5 text-zinc-900">thylakoid membranes</span>, producing ATP and NADPH.</p>
              <p className="mt-1.5">The Calvin cycle uses these to <span className="underline decoration-blue-500 decoration-2 underline-offset-2">fix carbon dioxide</span> into sugars.</p>
              <p className="relative mt-3 font-[cursive] text-[13px] text-zinc-800">
                <span className="absolute -inset-x-1 inset-y-0.5 -rotate-1 rounded-full bg-pink-300/55" />
                <span className="relative">rate ∝ light × CO₂ × temp</span>
              </p>
              <p className="mt-3 inline-block rounded border border-dashed border-violet-400 px-1.5 text-[11px] font-medium text-violet-600">Exam: learn this!</p>
              <svg className="pointer-events-none absolute bottom-4 right-6 h-10 w-24" viewBox="0 0 96 40" fill="none"><path d="M6 30 C 20 6, 50 38, 90 8" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" /></svg>
            </div>
            <span className="absolute -right-2 top-16 grid size-9 rotate-6 place-items-center rounded-lg bg-amber-300 shadow-lg"><StickyNote className="size-4 text-black/70" /></span>
          </div>
        </div>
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
