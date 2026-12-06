"use client";

import { Moon, Sparkles, Sun } from "lucide-react";

const ORDER = ["light", "dark", "glass"] as const;
type Theme = (typeof ORDER)[number];

const current = (): Theme => {
  const c = document.documentElement.classList;
  return c.contains("glass") ? "glass" : c.contains("dark") ? "dark" : "light";
};

/** Cycles Light → Dark → Glass. The icon shows the theme you're on. */
export function ThemeToggle() {
  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length];
    const c = document.documentElement.classList;
    c.toggle("dark", next !== "light");
    c.toggle("glass", next === "glass");
    try {
      localStorage.setItem("dk:theme", next);
    } catch {
      /* storage blocked: theme still changes for this visit */
    }
  };
  return (
    <button onClick={cycle} className="btn-ghost size-9 px-0" aria-label="Change theme (light, dark, glass)" title="Theme: light → dark → glass">
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block glass:hidden" />
      <Sparkles className="hidden size-4 text-accent glass:block" />
    </button>
  );
}
