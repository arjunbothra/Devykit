import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Lock } from "lucide-react";
import { TOOLS, getCategory, getTool, toolsIn } from "@/lib/tools";
import { FavoriteButton, ToolGrid } from "@/components/ToolCard";
import { ToolRenderer } from "@/tools/ToolRenderer";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.filter((t) => !t.href).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return tool ? { title: tool.name, description: `${tool.description} Free, private, runs in your browser.` } : {};
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const cat = getCategory(tool.category)!;
  const related = toolsIn(cat.id).filter((t) => t.slug !== tool.slug).map((t) => t.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <nav className="mb-5 flex items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-fg">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/category/${cat.id}`} className="hover:text-fg">{cat.name}</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-fg">{tool.name}</span>
      </nav>

      <header className="mb-6 flex items-start gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", cat.tint)}>
          <tool.icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tool.name}</h1>
          <p className="mt-1 text-muted">{tool.description}</p>
        </div>
        <FavoriteButton slug={tool.slug} className="size-10 border border-border bg-surface" />
      </header>

      <ToolRenderer slug={tool.slug} />

      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
        <Lock className="size-3" /> Processed locally in your browser. Nothing is uploaded.
      </p>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">More {cat.name.toLowerCase()} tools</h2>
          <ToolGrid slugs={related} />
        </section>
      )}
    </div>
  );
}
