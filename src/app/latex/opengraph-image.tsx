import { ogImage, OG_SIZE } from "@/lib/ogImage";

export const alt = "DevyKit LaTeX: Online LaTeX editor";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "DevyKit LaTeX", title: "Online LaTeX editor", subtitle: "Write papers, homework, slides or a resume with templates and a live PDF preview." });
}
