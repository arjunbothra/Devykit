import type { Metadata } from "next";
import { LatexLoader } from "@/latex/LatexLoader";
import { AppAbout } from "@/components/AppAbout";

const description = "Free online LaTeX editor with an ATS-friendly resume template, syntax highlighting, multiple files, images and a PDF preview. No sign-up; projects are saved in your browser.";

export const metadata: Metadata = {
  title: "Free online LaTeX editor and ATS resume template, no sign-up",
  description,
  keywords: ["latex resume template", "ats resume template", "ats friendly resume", "resume latex", "online latex editor", "latex editor", "free latex editor", "overleaf alternative", "latex to pdf", "pdflatex online", "xelatex online", "latex resume", "beamer"],
  alternates: { canonical: "/latex" },
  openGraph: { url: "/latex", title: "DevyKit LaTeX: free online LaTeX editor", description },
  twitter: { card: "summary_large_image", title: "DevyKit LaTeX: free online LaTeX editor", description },
};

export default function LatexPage() {
  return (
    <>
      <LatexLoader />
      <AppAbout
        name="DevyKit LaTeX Editor"
        heading="A free online LaTeX editor"
        intro="Write LaTeX documents in your browser with syntax highlighting, autocomplete and a PDF preview. Start from a template for an ATS-friendly one-page resume, an article, homework, a cover letter or Beamer slides. Projects are saved in your browser with no account. When you compile, your LaTeX source is sent to the free TeXLive.net service, which returns the PDF; nothing is stored."
        path="/latex"
        category="DeveloperApplication"
        features={[
          "pdfLaTeX, XeLaTeX and LuaLaTeX",
          "Full TeX Live package set",
          "Multiple files, .bib and images",
          "Clickable errors that jump to the line",
          "ATS-friendly one-page resume template with instructions",
          "Templates: article, homework, letter, slides",
          "Download PDF, .tex or a .zip of the project",
        ]}
        steps={[
          "The editor opens with a blank document. Use New project for a template, or upload .tex, .bib, images or a whole .zip project.",
          "Edit with highlighting, autocomplete and toolbar shortcuts for sections, lists, equations, tables and figures.",
          "Press Compile or Ctrl/Cmd + S to build the PDF and see it beside your code.",
          "Download the PDF or the source files whenever you like.",
        ]}
        faqs={[
          { q: "Is this LaTeX editor free?", a: "Yes. It's free with no sign-up and no project limits." },
          { q: "How do I make an ATS-friendly resume in LaTeX?", a: "Go to DevyKit Resume (devykit.site/resume) and pick the ATS Classic template, or choose ATS Resume under New project. It is a full one-page, one-column resume with standard section headings, and the top of the file explains how to edit it. Replace the placeholders such as Your Name, Job Title 1, Project 1 and Achievement 1 with your own details, press Compile and download the PDF." },
          { q: "Why is the resume template ATS-friendly?", a: "Applicant tracking systems read resumes top to bottom as text. The template uses a single column, standard headings like Education, Skills and Experience, real selectable text and machine-readable characters, with no tables of boxes or images that parsers can scramble." },
          { q: "Is it an Overleaf alternative?", a: "For single-author documents, yes: you get an editor, templates, multiple files and a PDF preview without creating an account. It does not offer real-time collaboration." },
          { q: "Where are my projects saved?", a: "In your browser's storage on your device. Download a .zip to back them up or move them to another computer." },
          { q: "Which LaTeX packages are available?", a: "Compilation uses a full TeX Live installation, so common packages like amsmath, graphicx, hyperref, tikz, beamer, fontawesome5 and titlesec work." },
          { q: "Can I use images?", a: "Yes. Upload PNG or JPEG images and include them with \\includegraphics. They're converted to a compact format the compile service accepts." },
        ]}
      />
    </>
  );
}
