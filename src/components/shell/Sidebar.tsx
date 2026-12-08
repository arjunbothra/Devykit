"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Coffee, FileCode2, FileUser, House, Search, Star } from "lucide-react";
import { CATEGORIES, SITE, toolsIn } from "@/lib/tools";
import { Logo } from "@/components/Logo";
import { useFavorites } from "@/lib/store";
import { cn } from "@/lib/utils";

function NavItem({ href, active, children, count }: { href: string; active: boolean; children: React.ReactNode; count?: number }) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
        active ? "bg-surface-2 font-medium text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      {children}
      {count !== undefined && <span className="ml-auto font-mono text-[11px] text-muted">{count}</span>}
    </Link>
  );
}

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const pathname = usePathname();
  const { favorites } = useFavorites();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
        <div className="space-y-0.5">
          <button onClick={onSearch} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted hover:bg-surface-2 hover:text-fg">
            <Search className="size-4" /> Search
          </button>
          <NavItem href="/" active={pathname === "/"}>
            <House className="size-4" /> Home
          </NavItem>
          <NavItem href="/favorites" active={pathname === "/favorites"} count={favorites.length || undefined}>
            <Star className="size-4" /> Favorites
          </NavItem>
          <NavItem href="/study" active={pathname === "/study"}>
            <BookOpen className="size-4" /> DevyKit Study
            <span className="ml-auto rounded-full bg-accent px-1.5 py-px text-[10px] font-semibold text-accent-fg">New</span>
          </NavItem>
          <NavItem href="/resume" active={pathname.startsWith("/resume")}>
            <FileUser className="size-4" /> DevyKit Resume
            <span className="ml-auto rounded-full bg-accent px-1.5 py-px text-[10px] font-semibold text-accent-fg">New</span>
          </NavItem>
          <NavItem href="/latex" active={pathname === "/latex"}>
            <FileCode2 className="size-4" /> LaTeX Editor
            <span className="ml-auto rounded-full bg-accent px-1.5 py-px text-[10px] font-semibold text-accent-fg">New</span>
          </NavItem>
        </div>
        <div>
          <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted">Categories</p>
          <div className="space-y-0.5">
            {CATEGORIES.map((c) => (
              <NavItem key={c.id} href={`/category/${c.id}`} active={pathname === `/category/${c.id}`} count={toolsIn(c.id).length}>
                <span className={cn("grid size-5 place-items-center rounded-md", c.tint)}>
                  <c.icon className="size-3" />
                </span>
                {c.name}
              </NavItem>
            ))}
          </div>
        </div>
      </nav>
      <div className="space-y-2 p-3">
        <a
          href={SITE.coffee}
          target="_blank"
          rel="noopener"
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-medium text-amber-950 transition hover:bg-amber-300"
        >
          <Coffee className="size-4" /> Buy me a coffee
        </a>
        <div className="flex items-center gap-3 px-1 text-xs text-muted">
          <Link href="/contact" className={cn("hover:text-fg", pathname === "/contact" && "text-fg")}>Contact</Link>
          <Link href="/privacy" className={cn("hover:text-fg", pathname === "/privacy" && "text-fg")}>Privacy</Link>
          <a href={SITE.x.href} target="_blank" rel="noopener" className="ml-auto hover:text-fg">{SITE.x.handle}</a>
        </div>
      </div>
    </div>
  );
}
