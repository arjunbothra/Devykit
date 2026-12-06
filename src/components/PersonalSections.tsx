"use client";

import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { getCategory, getTool, toolHref, type Tool } from "@/lib/tools";
import { useFavorites, useRecents } from "@/lib/store";
import { ToolGrid } from "./ToolCard";
import { cn } from "@/lib/utils";

const resolve = (slugs: string[]) => slugs.map(getTool).filter(Boolean) as Tool[];

function Pill({ tool }: { tool: Tool }) {
  const cat = getCategory(tool.category)!;
  return (
    <Link href={toolHref(tool)} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-sm transition hover:border-border-strong">
      <span className={cn("grid size-6 place-items-center rounded-full", cat.tint)}>
        <tool.icon className="size-3" />
      </span>
      {tool.name}
    </Link>
  );
}

export function RecentAndFavorites() {
  const recents = resolve(useRecents());
  const { favorites } = useFavorites();
  const favs = resolve(favorites);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium"><Clock className="size-4 text-muted" /> Recently used</h2>
        {recents.length ? (
          <div className="mt-3 flex flex-wrap gap-2">{recents.map((t) => <Pill key={t.slug} tool={t} />)}</div>
        ) : (
          <p className="mt-2 text-sm text-muted">Tools you open will show up here.</p>
        )}
      </div>
      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium"><Star className="size-4 text-muted" /> Favorites</h2>
        {favs.length ? (
          <div className="mt-3 flex flex-wrap gap-2">{favs.map((t) => <Pill key={t.slug} tool={t} />)}</div>
        ) : (
          <p className="mt-2 text-sm text-muted">Tap the star on any tool to pin it here. Saved in this browser.</p>
        )}
      </div>
    </div>
  );
}

export function FavoritesGrid() {
  const { favorites } = useFavorites();
  const favs = resolve(favorites);
  if (!favs.length)
    return (
      <div className="card grid place-items-center gap-2 px-6 py-20 text-center">
        <Star className="size-6 text-muted" />
        <p className="font-medium">No favorites yet</p>
        <p className="max-w-sm text-sm text-muted">Tap the star on any tool card or tool page and it will be kept here, in this browser only.</p>
      </div>
    );
  return <ToolGrid slugs={favs.map((t) => t.slug)} />;
}
