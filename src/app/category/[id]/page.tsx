import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategory, toolsIn } from "@/lib/tools";
import { ToolGrid } from "@/components/ToolCard";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const cat = getCategory((await params).id);
  return { title: cat ? `${cat.name} tools` : "Category" };
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const cat = getCategory((await params).id);
  if (!cat) notFound();
  const tools = toolsIn(cat.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8 flex items-center gap-4">
        <span className={cn("grid size-12 place-items-center rounded-2xl", cat.tint)}>
          <cat.icon className="size-6" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{cat.name} tools</h1>
          <p className="text-muted">{cat.description} · {tools.length} tools</p>
        </div>
      </div>
      <ToolGrid slugs={tools.map((t) => t.slug)} />
    </div>
  );
}
