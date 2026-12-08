import type { MetadataRoute } from "next";
import { CATEGORIES, TOOLS, toolHref } from "@/lib/tools";
import { abs } from "@/lib/seo";
import { RESUME_TEMPLATES } from "@/lib/resumeTemplates";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: "weekly" | "monthly" = "monthly") => ({ url: abs(path), lastModified: now, changeFrequency, priority });
  const featured = ["/latex", "/resume", "/study"];
  return [
    page("/", 1, "weekly"),
    ...featured.map((p) => page(p, 0.9, "weekly")),
    ...RESUME_TEMPLATES.map((t) => page(`/resume/${t.id}`, 0.8)),
    ...CATEGORIES.map((c) => page(`/category/${c.id}`, 0.7, "weekly")),
    ...TOOLS.filter((t) => !featured.includes(toolHref(t)) && !toolHref(t).includes("?")).map((t) => page(toolHref(t), t.featured ? 0.8 : 0.6)),
    page("/privacy", 0.4),
    page("/contact", 0.3),
  ];
}
