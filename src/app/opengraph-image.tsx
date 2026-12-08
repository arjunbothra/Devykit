import { ogImage, OG_SIZE } from "@/lib/ogImage";
import { TOOLS } from "@/lib/tools";

export const alt = "DevyKit: free private online tools that run in your browser";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ title: "Every everyday tool, private by default.", subtitle: `${TOOLS.length} free tools for images, PDFs, JSON, text and more. Your files never leave your device.` });
}
