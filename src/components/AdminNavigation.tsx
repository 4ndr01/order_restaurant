"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminNavLink = { href: string; label: string };
const icons: Record<string, string> = {
  "Tableau de bord": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "Analyses": "M3 3v18h18 M8 16v-4 M13 16V5 M18 16V9",
  "Démarrage": "M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z",
  "Cuisine": "M5 3v7a3 3 0 0 0 6 0V3 M8 3v18 M19 3c-3 2-4 5-4 9h4v9",
  "Menu": "M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M8 8h8 M8 12h8 M8 16h5",
  "QR codes": "M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 14h3v3h-3z M21 14v7h-7",
  "Paiements": "M3 5h18v14H3z M3 10h18 M7 15h4",
  "Abonnement": "M6 3h12v18l-3-2-3 2-3-2-3 2z M9 7h6 M9 12h6",
};

export default function AdminNavigation({ links, vertical = false, className = "" }: { links: AdminNavLink[]; vertical?: boolean; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Espace restaurant" className={className}>
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
            className={`motion-control flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${active ? "bg-brand-soft text-brand font-semibold" : "text-muted hover:bg-background hover:text-foreground"}`}
          >
            {vertical && <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0"><path d={icons[link.label] ?? icons.Menu} /></svg>}
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
