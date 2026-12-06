import type { Metadata } from "next";
import { StudyLoader } from "@/study/StudyLoader";

export const metadata: Metadata = {
  title: "DevyKit Study: read, highlight and annotate PDFs",
  description: "Open your PDF notes, highlight in colour, add sticky notes, draw, search, bookmark and export, all privately in your browser. Nothing is uploaded.",
};

export default function StudyPage() {
  return <StudyLoader />;
}
