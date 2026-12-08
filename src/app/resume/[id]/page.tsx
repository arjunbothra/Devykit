import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LatexLoader } from "@/latex/LatexLoader";
import { RESUME_TEMPLATES } from "@/lib/resumeTemplates";

// The resume editor: the LaTeX editor opened on one template. It has its own
// route so the sidebar's "LaTeX Editor" (/latex) is a different page and always
// opens a blank document.
export const dynamicParams = false;

export function generateStaticParams() {
  return RESUME_TEMPLATES.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t = RESUME_TEMPLATES.find((x) => x.id === id);
  if (!t) return {};
  const title = `${t.name} resume template: edit online and download PDF`;
  return {
    title,
    description: `${t.description} Edit it in DevyKit's free online LaTeX editor and download a PDF. No sign-up.`,
    alternates: { canonical: `/resume/${t.id}` },
    openGraph: { url: `/resume/${t.id}`, title, description: t.description },
  };
}

export default async function ResumeEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = RESUME_TEMPLATES.find((x) => x.id === id);
  if (!t) notFound();
  return <LatexLoader template={t.template} />;
}
