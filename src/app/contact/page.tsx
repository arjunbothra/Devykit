import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, AtSign, Bug, Hand, Lightbulb, Mail } from "lucide-react";
import { SITE, mailto } from "@/lib/tools";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch about ${SITE.name}: report a bug, request a tool or just say hi.`,
};

const REASONS = [
  {
    icon: Bug,
    title: "Report a bug",
    subject: `${SITE.name} bug report`,
    body: "Tell me which tool, what you did and what happened. Please don’t send private files. Describe them, or share a harmless sample instead.",
    tint: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    icon: Lightbulb,
    title: "Request a tool",
    subject: `${SITE.name} tool request`,
    body: "Missing something you need? Describe the task and I’ll see whether it can run entirely in the browser.",
    tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    icon: Hand,
    title: "Say hi",
    subject: `Hi from a ${SITE.name} user`,
    body: `Feedback, ideas, or just letting me know ${SITE.name} saved you some time. All welcome.`,
    tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-16">
      <p className="chip w-fit">Contact</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Let’s talk.</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        {SITE.name} is built and maintained by one person. The fastest way to reach me is on X or by email. I read everything.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href={SITE.x.href} target="_blank" rel="noopener" className="btn-primary h-11 px-5 text-[15px]">
          <AtSign className="size-4" /> {SITE.x.handle} on X
        </a>
        <a href={mailto()} className="btn-secondary h-11 px-5 text-[15px]">
          <Mail className="size-4" /> {SITE.email.display}
        </a>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {REASONS.map((r) => (
          <a
            key={r.title}
            href={mailto(r.subject)}
            className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg hover:shadow-black/[0.03]"
          >
            <span className={`grid size-10 place-items-center rounded-xl ${r.tint}`}>
              <r.icon className="size-5" />
            </span>
            <h2 className="mt-4 font-semibold">{r.title}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{r.body}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent">
              Email me <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </a>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-border bg-surface-2/60 p-5 text-sm leading-relaxed text-muted">
        {SITE.name} is free. If it helps you,{" "}
        <a href={SITE.coffee} target="_blank" rel="noopener" className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-accent">
          you can buy me a coffee
        </a>
        . Curious how your files are handled? Read the{" "}
        <Link href="/privacy" className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-accent">
          Privacy Center
        </Link>
        .
      </div>
    </div>
  );
}
