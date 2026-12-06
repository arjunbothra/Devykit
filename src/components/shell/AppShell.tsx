"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { CommandMenu } from "./CommandMenu";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/tools";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setNavOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="lg-pane sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-surface lg:block glass:top-3 glass:m-3 glass:mr-0 glass:h-[calc(100dvh-1.5rem)] glass:overflow-hidden">
        <Sidebar onSearch={() => setCmdOpen(true)} />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn("fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity lg:hidden", navOpen ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setNavOpen(false)}
      />
      <aside
        className={cn(
          "lg-pane fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-surface transition-transform lg:hidden glass:inset-y-3 glass:left-3 glass:overflow-hidden",
          navOpen ? "translate-x-0" : "-translate-x-[calc(100%+1rem)]",
        )}
      >
        <Sidebar onSearch={() => setCmdOpen(true)} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="lg-pane sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-bg/80 px-4 backdrop-blur-xl sm:px-6 glass:top-3 glass:mx-3 glass:mt-3 glass:px-3 sm:glass:px-3">
          <button className="btn-ghost -ml-2 px-2 lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <button
            onClick={() => setCmdOpen(true)}
            className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-muted transition hover:border-border-strong glass:rounded-full glass:border-transparent glass:bg-white/[0.07] glass:shadow-[inset_0_1px_3px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.08)]"
          >
            <Search className="size-4" />
            <span className="flex-1 text-left">Search tools…</span>
            <kbd className="hidden rounded border border-border bg-surface-2 px-1.5 font-mono text-[11px] sm:inline">⌘K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted sm:inline-flex">
              <span className="size-1.5 rounded-full bg-success" />
              Runs locally
            </span>
            {!SITE.forcedTheme && <ThemeToggle />}
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>

      <CommandMenu open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
