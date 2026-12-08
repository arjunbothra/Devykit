/**
 * Resume templates shown on /resume. Each opens in the LaTeX editor at
 * /resume/<id>; `template` is the id of its LaTeX template in src/latex/project.ts.
 * To add one: write the .tex, add it to TEMPLATES there, then list it here.
 */
export type ResumeTemplate = {
  id: string;
  name: string;
  description: string;
  bestFor: string;
  tags: string[];
  template: string;
  /** Card thumbnail. */
  preview: string;
  /** Sharp image for the full-screen preview, and its width / height. */
  full: string;
  aspect: number;
  pdf: string;
};

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  {
    id: "ats-classic",
    name: "ATS Classic",
    description: "A full one-page, one-column resume with standard headings and editing instructions at the top of the file.",
    bestFor: "Students, freshers and software roles",
    tags: ["One column", "One page", "ATS-friendly"],
    template: "resume",
    preview: "/templates/ats-resume.webp",
    full: "/templates/ats-resume-full.webp",
    aspect: 1600 / 2264,
    pdf: "/templates/ats-resume.pdf",
  },
];
