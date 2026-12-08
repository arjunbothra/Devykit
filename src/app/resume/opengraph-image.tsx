import { ogImage, OG_SIZE } from "@/lib/ogImage";

export const alt = "DevyKit Resume: free ATS resume templates";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "DevyKit Resume", title: "Free ATS resume templates", subtitle: "Pick a template, fill it in and download a PDF. No sign-up." });
}
