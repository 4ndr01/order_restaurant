import "server-only";
import { cookies, headers } from "next/headers";
import { MENU_LANG_COOKIE, resolveMenuLocale, type MenuLocale } from "./menu-locale";

/** Langue de la carte pour cette requête : ?lang=, cookie, puis Accept-Language. */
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
