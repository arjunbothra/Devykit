import type { Metadata } from "next";
import { StudyLoader } from "@/study/StudyLoader";
import { AppAbout } from "@/components/AppAbout";

const description = "Free PDF reader for studying: highlight in colour, draw, add sticky notes, search, bookmark and export an annotated PDF, all privately in your browser. Nothing is uploaded.";

export const metadata: Metadata = {
  title: "DevyKit Study: free PDF highlighter and annotator for students",
  description,
  keywords: ["pdf annotator", "highlight pdf online", "pdf reader for students", "annotate pdf free", "pdf notes", "study app", "draw on pdf", "sticky notes pdf"],
  alternates: { canonical: "/study" },
  openGraph: { url: "/study", title: "DevyKit Study: read, highlight and annotate PDFs", description },
  twitter: { card: "summary_large_image", title: "DevyKit Study: read, highlight and annotate PDFs", description },
};

export default function StudyPage() {
  return (
    <>
      <StudyLoader />
      <AppAbout
        name="DevyKit Study"
        heading="A private PDF reader for studying"
        intro="DevyKit Study turns any PDF (lecture notes, textbooks, papers or scanned handwriting) into a study workspace. Highlight, underline, draw, add typed notes and sticky notes, then export an annotated PDF. Everything is stored in your browser and nothing is uploaded."
        path="/study"
        category="EducationalApplication"
        features={[
          "Highlight in 5 colours at any opacity",
          "Pen, marker and an eraser",
          "Typed text and sticky notes anywhere",
          "Search, bookmarks and a focus timer",
          "Export an annotated PDF or your notes",
          "Saved privately in your browser",
        ]}
        steps={[
          "Open a PDF from your device. It stays on your device.",
          "Pick a tool from the toolbar to highlight, draw, type or add a sticky note.",
          "Use search, bookmarks and the focus timer while you study.",
          "Export the annotated PDF or your notes when you're done.",
        ]}
        faqs={[
          { q: "Is DevyKit Study free?", a: "Yes. It's free with no account and no limits on the number of PDFs." },
          { q: "Are my PDFs uploaded?", a: "No. Your PDFs and annotations are kept in your browser's storage on your device." },
          { q: "Can I export my highlights and notes?", a: "Yes. Export an annotated PDF with your highlights, drawings and notes, or export your notes on their own." },
          { q: "Does it work on tablets?", a: "Yes. It runs in any modern browser, including on iPad and Android tablets." },
        ]}
      />
    </>
  );
}
