import { notFound } from "next/navigation";
import Analytics from "@/components/Analytics";
import MenuViewBeacon from "@/components/MenuViewBeacon";
import OrderBoard from "@/components/OrderBoard";
import OrdersUnavailable from "@/components/OrdersUnavailable";
import { orderingRefusal } from "@/lib/access";
import { loadGuestRestaurant } from "@/lib/demo-seed";
import { guestMenuLocale } from "@/lib/guest-locale";
import { getPublicMenu } from "@/lib/repo";
import { describeServiceClosure } from "@/lib/service-hours";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function MenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const locale = await guestMenuLocale(query.lang);
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant) {
    notFound();
  }
  if (orderingRefusal(restaurant)) {
    return (
      <>
        <Analytics />
        <OrdersUnavailable restaurantName={restaurant.name} />
      </>
    );
  }
  const menu = await getPublicMenu(restaurant.id);
  return (
    <>
      <Analytics />
      {/* Arrivée par le lien général du menu (site, réseaux sociaux…). */}
      <MenuViewBeacon restaurantSlug={restaurant.slug} source="lien" />
      <OrderBoard
        restaurantSlug={restaurant.slug}
        restaurantName={restaurant.name}
        tableId={null}
        menu={menu}
        onlinePayment={!restaurant.isDemo && restaurant.onlinePayment && isStripeConfigured()}
        tipsEnabled={restaurant.tipsEnabled}
        closure={restaurant.isDemo ? { kind: "open" } : describeServiceClosure(restaurant)}
        isDemo={restaurant.isDemo}
        locale={locale}
      />
    </>
  );
}
