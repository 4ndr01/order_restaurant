import { redirect } from "next/navigation";
import Link from "next/link";
import RestaurantOnboarding from "@/components/RestaurantOnboarding";
import { menuAiConfigured } from "@/lib/mistral-menu-import";
import { getOwnerSession } from "@/lib/auth";
import { getRestaurantById, listMenuItems, listTables } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/r/${slug}/admin/demarrage`)}`);
  if (session.slug !== slug) redirect(`/r/${session.slug}/admin/demarrage`);
  const [restaurant, menuItems, tables] = await Promise.all([
    getRestaurantById(session.restaurantId),
    listMenuItems(session.restaurantId),
    listTables(session.restaurantId),
  ]);
  if (!restaurant) redirect("/login");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-brand">Premiers pas</span>
        <Link href={`/r/${slug}/admin`} prefetch={false} className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-brand hover:bg-brand-soft">Passer au tableau de bord</Link>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Bienvenue, {restaurant.name} !</h1>
      <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">Préparez votre restaurant en quatre étapes. Vous pouvez revenir à ce guide quand vous le voulez ; il ne bloque aucune fonctionnalité de votre espace.</p>
      <RestaurantOnboarding restaurantId={session.restaurantId} slug={slug} firstTableId={tables[0]?.id ?? null} aiImportEnabled={menuAiConfigured()} facts={{
        availableItems: menuItems.filter((item) => item.available).length,
        tableCount: tables.length,
        onlinePayment: restaurant.onlinePayment,
      }} />
    </main>
  );
}
