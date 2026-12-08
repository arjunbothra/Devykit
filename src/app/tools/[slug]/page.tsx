import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Lock } from "lucide-react";
import { SITE, TOOLS, getCategory, getTool, toolsIn } from "@/lib/tools";
import { appJsonLd, breadcrumbJsonLd, faqJsonLd, toolAppCategory, toolFaqs } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { FaqList } from "@/components/Faq";
import { FavoriteButton, ToolGrid } from "@/components/ToolCard";
import { ToolRenderer } from "@/tools/ToolRenderer";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.filter((t) => !t.href).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = getTool((await params).slug);
  if (!tool) return {};
  const title = `${tool.name}: free online, no upload`;
  const description = `${tool.description} Free, private and runs entirely in your browser: nothing is uploaded, no sign-up.`;
  const path = `/tools/${tool.slug}`;
  return {
    title,
    description,
    keywords: [tool.name.toLowerCase(), ...tool.keywords, "free", "online", "no upload"],
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, title: `${tool.name} | ${SITE.name}`, description },
    twitter: { card: "summary_large_image", title: `${tool.name} | ${SITE.name}`, description },
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const cat = getCategory(tool.category)!;
  const related = toolsIn(cat.id).filter((t) => t.slug !== tool.slug).map((t) => t.slug);
  const faqs = toolFaqs(tool);
  const path = `/tools/${tool.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <JsonLd
        data={[
          appJsonLd({ name: tool.name, description: tool.description, path, category: toolAppCategory(tool), features: ["Runs in the browser", "No file uploads", "No sign-up", "Free"] }),
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: `${cat.name} tools`, path: `/category/${cat.id}` }, { name: tool.name, path }]),
          faqJsonLd(faqs),
        ]}
      />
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

      <FaqList faqs={faqs} title={`${tool.name}: questions and answers`} className="mt-14" />

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">More {cat.name.toLowerCase()} tools</h2>
          <ToolGrid slugs={related} />
        </section>
      )}
    </div>
  );
}
