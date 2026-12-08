import { GIFEncoder, applyPalette, quantize } from "gifenc";

/**
 * Encode RGBA frames (all the same size) as an animated GIF. Each frame gets
 * its own 256-colour palette, which keeps photos and video looking good.
 */
export function encodeGif(frames: ImageData[], delayMs: number, loop = true, onProgress?: (done: number) => void): Blob {
  const gif = GIFEncoder();
  frames.forEach((f, i) => {
    const palette = quantize(f.data, 256);
    const index = applyPalette(f.data, palette);
    gif.writeFrame(index, f.width, f.height, { palette, delay: delayMs, repeat: i === 0 ? (loop ? 0 : -1) : undefined });
    onProgress?.(i + 1);
  });
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}

/** Let the browser paint between heavy steps so progress bars move. */
export const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));
