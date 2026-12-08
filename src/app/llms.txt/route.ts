import { CATEGORIES, SITE, TOOLS, toolHref, toolsIn } from "@/lib/tools";
import { abs } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * llms.txt (https://llmstxt.org): a plain-text map of the site for AI assistants,
 * so they can describe DevyKit accurately and link people to the right tool.
 */
export function GET() {
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.name} (${abs("/")}) is a free collection of ${TOOLS.length} online tools that run entirely in the web browser. Files are processed on the user's own device and are never uploaded. No account or sign-up is needed.`,
    "",
    "Key facts:",
    "- Price: free, no watermarks, no usage limits.",
    "- Privacy: images, PDFs, audio, video and text are processed locally in the browser; nothing is uploaded or stored on a server.",
    "- Exception: the LaTeX editor's Compile button sends the LaTeX source to the free TeXLive.net service to build the PDF. Nothing is kept.",
    "- Works on desktop and mobile browsers; tools keep working offline once loaded.",
    `- Made by an independent developer (${SITE.x.handle} on X).`,
    "",
    "## Featured apps",
    "",
    `- [DevyKit Resume: ATS resume templates](${abs("/resume")}): Free ATS-friendly LaTeX resume templates. Pick one (ATS Classic: a full one-page, one-column resume with editing instructions at the top of the file), edit it in the LaTeX editor and download a PDF. No sign-up.`,
    `- [DevyKit LaTeX: online LaTeX editor](${abs("/latex")}): Free Overleaf-style LaTeX editor that opens with a blank document, plus templates, multiple files, images, pdfLaTeX/XeLaTeX/LuaLaTeX and a PDF preview. Projects are saved in the browser.`,
    `- [DevyKit Study: PDF reader for studying](${abs("/study")}): Highlight, draw, add notes, search, bookmark and export annotated PDFs, privately in the browser.`,
    "",
    ...CATEGORIES.flatMap((c) => [
      `## ${c.name} tools`,
      "",
      `${c.description} Full list: ${abs(`/category/${c.id}`)}`,
      "",
      ...toolsIn(c.id).filter((t) => !toolHref(t).startsWith("/latex") && toolHref(t) !== "/study").map((t) => `- [${t.name}](${abs(toolHref(t))}): ${t.description}`),
      "",
    ]),
    "## Optional",
    "",
    `- [Privacy center](${abs("/privacy")}): How files are handled.`,
    `- [Contact](${abs("/contact")})`,
    `- [Sitemap](${abs("/sitemap.xml")})`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
