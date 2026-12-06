"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label = "Copy", className, iconOnly }: { value: string; label?: string; className?: string; iconOnly?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={!value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        } catch {
          /* clipboard blocked */
        }
      }}
      className={cn(iconOnly ? "btn-ghost size-8 px-0" : "btn-secondary", className)}
      aria-label={label}
    >
      {done ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
      {!iconOnly && (done ? "Copied" : label)}
    </button>
  );
}
