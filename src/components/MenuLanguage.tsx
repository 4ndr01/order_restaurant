import Link from "next/link";
import { MENU_LOCALES, type MenuLocale } from "@/lib/menu-locale";

/** Sélecteur ?lang= des écrans client qui ne sont pas la carte. */
export default function MenuLanguage({
  locale,
  label,
  keep,
}: {
  locale: MenuLocale;
  label: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <div className="mt-4 flex gap-1" role="group" aria-label={label}>
      {MENU_LOCALES.map((code) => {
        const params = new URLSearchParams();
        if (keep) {
          for (const [key, value] of Object.entries(keep)) {
            if (value) params.set(key, value);
          }
        }
        params.set("lang", code);
        return (
          <Link
            key={code}
            href={`?${params.toString()}`}
            hrefLang={code}
            aria-current={code === locale ? "true" : undefined}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 text-xs font-bold uppercase ${
              code === locale ? "bg-brand text-white" : "bg-surface text-foreground/70"
            }`}
          >
            {code}
          </Link>
        );
      })}
    </div>
  );
}
