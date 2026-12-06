import type { Metadata } from "next";
import { FavoritesGrid } from "@/components/PersonalSections";

export const metadata: Metadata = { title: "Favorites" };

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Favorites</h1>
      <p className="mb-8 text-muted">Your pinned tools, stored in this browser.</p>
      <FavoritesGrid />
    </div>
  );
}
