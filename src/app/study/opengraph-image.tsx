import { ogImage, OG_SIZE } from "@/lib/ogImage";

export const alt = "DevyKit Study: Read, highlight and annotate PDFs";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "DevyKit Study", title: "Read, highlight and annotate PDFs", subtitle: "Highlight, draw, add notes and export, all privately in your browser." });
}
