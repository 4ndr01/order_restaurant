import Link from "next/link";
import { notFound } from "next/navigation";
import BillPay from "@/components/BillPay";
import MenuLanguage from "@/components/MenuLanguage";
import { guestOnlinePayment } from "@/lib/bill";
import { DEMO_COUNTER_MESSAGE } from "@/lib/demo";
import { loadGuestRestaurant } from "@/lib/demo-seed";
import { guestMenuLocale } from "@/lib/guest-locale";
import { MENU_COPY, fill, withMenuLang } from "@/lib/menu-locale";
import { getTable } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function TableBillPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ paiement?: string; lang?: string | string[] }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const { paiement } = query;
  const locale = await guestMenuLocale(query.lang);
  const copy = MENU_COPY[locale];
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant) notFound();
  const table = await getTable(restaurant.id, id);
  if (!table) notFound();

  if (!guestOnlinePayment(restaurant) || !isStripeConfigured()) {
    return (
      <main lang={locale} className="mx-auto w-full max-w-lg px-5 py-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{table.name}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{copy.billHeading}</h1>
        <MenuLanguage locale={locale} label={copy.language} />
        <p className="mt-3 text-muted">
          {restaurant.isDemo ? DEMO_COUNTER_MESSAGE : copy.payInRoom}
        </p>
        <Link
          href={withMenuLang(`/r/${restaurant.slug}/table/${table.id}`, locale)}
          className="mt-6 inline-block font-semibold text-brand underline"
        >
          {copy.backToMenu}
        </Link>
      </main>
    );
  }

  return (
    <main lang={locale} className="mx-auto w-full max-w-lg px-5 py-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{restaurant.name}</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
        {fill(copy.billWithTable, { table: table.name })}
      </h1>
      <MenuLanguage locale={locale} label={copy.language} keep={{ paiement }} />
      <p className="mt-2 text-muted">{copy.billIntro}</p>
      <BillPay
        restaurantSlug={restaurant.slug}
        scope={{ tableId: table.id }}
        returningFromPayment={paiement === "ok"}
        locale={locale}
      />
      <Link
        href={withMenuLang(`/r/${restaurant.slug}/table/${table.id}`, locale)}
        className="mt-6 inline-block rounded-full bg-surface px-5 py-3 font-semibold"
      >
        {copy.orderSomethingElse}
      </Link>
    </main>
  );
}
