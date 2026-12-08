import { ogImage, OG_SIZE } from "@/lib/ogImage";
import { TOOLS, getCategory, getTool } from "@/lib/tools";

export const alt = "DevyKit tool";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const tool = getTool((await params).slug)!;
  return ogImage({ eyebrow: `${getCategory(tool.category)?.name ?? ""} tool`, title: tool.name, subtitle: tool.description });
}

export function generateStaticParams() {
  return TOOLS.filter((t) => !t.href).map((t) => ({ slug: t.slug }));
}
