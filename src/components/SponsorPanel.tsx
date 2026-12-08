/* eslint-disable @next/next/no-img-element -- small static sponsor logos */
import { ArrowUpRight, Megaphone, Plus } from "lucide-react";
import { FEATURED_SPONSOR, SPONSORS, SPONSOR_CONTACT, SPONSOR_SLOTS, SPONSOR_SLOTS_REMAINING, type Sponsor } from "@/lib/sponsors";
import { LogoMark } from "./Logo";
import { cn } from "@/lib/utils";

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function SponsorLogo({ s, size = "size-10" }: { s: Sponsor; size?: string }) {
  if (s.logo) return <img src={s.logo} alt="" className={`${size} shrink-0 rounded-xl border border-border bg-white object-contain p-1`} />;
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-xl text-sm font-semibold text-white`} style={{ background: s.color ?? "var(--accent)" }}>
      {initials(s.name)}
    </span>
  );
}

function SponsorRow({ s }: { s: Sponsor }) {
  return (
    <a
      href={s.href}
      target="_blank"
      rel="sponsored noopener"
      className="group flex items-center gap-3 p-3.5 transition-colors hover:bg-surface-2"
    >
      <SponsorLogo s={s} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium">{s.name}</span>
          {s.badge && <span className="shrink-0 rounded-md bg-accent-soft px-1.5 py-px text-[10px] font-semibold text-accent">{s.badge}</span>}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted">{s.tagline}</span>
      </span>
      <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
    </a>
  );
}

function OpenSlot() {
  return (
    <a href={SPONSOR_CONTACT.href} target="_blank" rel="noopener" className="group flex items-center gap-3 p-3.5 transition-colors hover:bg-surface-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-dashed border-border-strong text-muted transition group-hover:border-accent group-hover:text-accent">
        <Plus className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-muted group-hover:text-fg">Your brand here</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted">Reach developers right where they work.</span>
      </span>
    </a>
  );
}

export function SponsorPanel() {
  const filled = SPONSORS.slice(0, SPONSOR_SLOTS);
  const open = Math.max(0, SPONSOR_SLOTS - filled.length);
  const cells = [...filled.map((s) => <SponsorRow key={s.name} s={s} />), ...Array.from({ length: open }, (_, i) => <OpenSlot key={`open-${i}`} />)];

  return (
    <aside className="card flex flex-col overflow-hidden" aria-label="Sponsors">
      {/* Headline sponsor */}
      {FEATURED_SPONSOR ? (
        <a href={FEATURED_SPONSOR.href} target="_blank" rel="sponsored noopener" className="group flex items-center gap-3 border-b border-border bg-surface-2/60 px-4 py-3 hover:bg-surface-2">
          <SponsorLogo s={FEATURED_SPONSOR} size="size-8" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-medium">Powered by {FEATURED_SPONSOR.name}</span>
            <span className="text-muted"> · {FEATURED_SPONSOR.tagline}</span>
          </span>
          <ArrowUpRight className="size-4 text-muted group-hover:text-fg" />
        </a>
      ) : (
        <div className="flex items-center gap-3 border-b border-border bg-surface-2/60 px-4 py-3">
          <LogoMark className="size-8" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-medium">DevyKit</span>
            <span className="text-muted"> · free, private, in-browser tools</span>
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Sponsored by</p>
        {SPONSOR_SLOTS_REMAINING > 0 && (
          <a href={SPONSOR_CONTACT.href} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent hover:border-accent">
            <span className="size-1.5 animate-pulse rounded-full bg-accent" />
            {SPONSOR_SLOTS_REMAINING} slots remaining
          </a>
        )}
      </div>
      <div className={cn("grid grid-cols-1 [&>*]:border-b [&>*]:border-border", SPONSOR_SLOTS > 2 && "sm:grid-cols-2 sm:[&>*:nth-child(odd)]:border-r")}>
        {cells}
      </div>

      {/* Call to action */}
      <a href={SPONSOR_CONTACT.href} target="_blank" rel="noopener" className="group flex items-center gap-3 bg-accent-soft px-4 py-3 transition hover:brightness-95 dark:hover:brightness-125">
        <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-fg">
          <Megaphone className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-medium">{SPONSOR_CONTACT.title}</span>
          <span className="block text-xs text-accent">{SPONSOR_CONTACT.label} →</span>
        </span>
      </a>
    </aside>
  );
}
