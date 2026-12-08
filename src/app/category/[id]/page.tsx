import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategory, toolsIn } from "@/lib/tools";
import { ToolGrid } from "@/components/ToolCard";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const cat = getCategory((await params).id);
  if (!cat) return { title: "Category" };
  const n = toolsIn(cat.id).length;
  const description = `${n} free online ${cat.name.toLowerCase()} tools. ${cat.description} Everything runs in your browser, with no uploads and no sign-up.`;
  return {
    title: `Free online ${cat.name.toLowerCase()} tools (${n}), no upload`,
    description,
    alternates: { canonical: `/category/${cat.id}` },
    openGraph: { url: `/category/${cat.id}`, title: `${cat.name} tools | DevyKit`, description },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const cat = getCategory((await params).id);
  if (!cat) notFound();
  const tools = toolsIn(cat.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <JsonLd data={[itemListJsonLd(`${cat.name} tools`, tools), breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: `${cat.name} tools`, path: `/category/${cat.id}` }])]} />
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
