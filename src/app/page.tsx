import Link from "next/link";
import { ArrowRight, CloudOff, Coffee, Lock, UserX, Zap } from "lucide-react";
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
  const featured = TOOLS.filter((t) => t.featured).map((t) => t.slug);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:py-12">
      {/* Hero */}
      <section className="grid items-stretch gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-8">
          <div>
            <span className="chip w-fit">
              <span className="size-1.5 rounded-full bg-success" /> {TOOLS.length} tools · 100% in-browser
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Every everyday tool,{" "}
              <span className="bg-gradient-to-r from-accent to-fuchsia-500 bg-clip-text text-transparent">private by default.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Compress images, merge PDFs, format JSON, generate passwords and more. {SITE.name} runs entirely on your device — your files never leave it.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="#all-tools" className="btn-primary h-10 px-4">
                Browse tools <ArrowRight className="size-4" />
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
