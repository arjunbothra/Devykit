import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * DevyKit mark: a rounded tile holding a "D" whose bowl doubles as a code
 * bracket, with a spark for the "instant, in-browser" promise.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7C6CFF" />
          <stop offset="1" stopColor="#C04DFF" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id}-g)`} />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      {/* D stem + bowl */}
      <path d="M10 9.5h4.75a6.5 6.5 0 0 1 0 13H10z" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      {/* inner chevron: the "dev" in DevyKit */}
      <path d="M14.2 13.6l2.4 2.4-2.4 2.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* spark */}
      <path d="M24.5 6.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="#fff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label="DevyKit home">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">
        Devy<span className="text-accent">Kit</span>
      </span>
    </Link>
  );
}
