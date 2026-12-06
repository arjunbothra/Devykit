"use client";

import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { getCategory, getTool, toolHref } from "@/lib/tools";
import { useFavorites } from "@/lib/store";
import { cn } from "@/lib/utils";

export function FavoriteButton({ slug, className }: { slug: string; className?: string }) {
  const { isFavorite, toggle } = useFavorites();
  const on = isFavorite(slug);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      aria-label={on ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={on}
      className={cn("grid size-8 place-items-center rounded-lg transition hover:bg-surface-2", on ? "text-amber-500" : "text-muted", className)}
    >
      <Star className="size-4" fill={on ? "currentColor" : "none"} />
    </button>
  );
}

export function ToolCard({ slug }: { slug: string }) {
  const tool = getTool(slug);
  if (!tool) return null;
  const cat = getCategory(tool.category)!;
  return (
    <Link
      href={toolHref(tool)}
      className="group card relative flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg hover:shadow-black/[0.03]"
    >
      <div className="flex items-start justify-between">
        <span className={cn("grid size-10 place-items-center rounded-xl", cat.tint)}>
          <tool.icon className="size-5" />
        </span>
        <FavoriteButton slug={tool.slug} className="-mr-1.5 -mt-1.5 opacity-60 group-hover:opacity-100" />
      </div>
      <div>
        <h3 className="flex items-center gap-1 text-[15px] font-medium">
          {tool.name}
          <ArrowUpRight className="size-3.5 -translate-x-1 text-muted opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
        </h3>
        <p className="mt-1 text-sm leading-snug text-muted">{tool.description}</p>
      </div>
    </Link>
  );
}

/** Takes slugs (not Tool objects) so server components can render it. */
export function ToolGrid({ slugs }: { slugs: string[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {slugs.map((s) => (
        <ToolCard key={s} slug={s} />
      ))}
    </div>
  );
}
