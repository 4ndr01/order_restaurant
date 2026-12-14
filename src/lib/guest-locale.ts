import "server-only";
import { cookies, headers } from "next/headers";
import { MENU_LANG_COOKIE, resolveMenuLocale, type MenuLocale } from "./menu-locale";

/**
 * Langue de cette requête. Le français du restaurant est le défaut.
 * Un ?lang=, un cookie posé par le sélecteur, ou un Accept-Language dont
 * la langue préférée est proposée (fr, en, es, de) passent devant.
 */
export async function guestMenuLocale(queryLang?: string | string[] | null): Promise<MenuLocale> {
  const query = Array.isArray(queryLang) ? queryLang[0] : queryLang;
  const cookieStore = await cookies();
  const headerStore = await headers();
  return resolveMenuLocale({
    query,
    cookie: cookieStore.get(MENU_LANG_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
}
