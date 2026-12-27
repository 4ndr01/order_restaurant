import MenuManager from "@/components/MenuManager";
import { getOwnerSession } from "@/lib/auth";
import { getRestaurantById, listCategories, listMenuItems } from "@/lib/repo";
import { ownerVerification } from "@/lib/email-verification";
import { accessForRestaurant } from "@/lib/access";
import { menuAiConfigured } from "@/lib/mistral-menu-import";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const session = await getOwnerSession();
  if (!session) return null;

  const [categories, items] = await Promise.all([
    listCategories(session.restaurantId),
    listMenuItems(session.restaurantId),
  ]);

  let aiImport;
  if (menuAiConfigured()) {
    const [restaurant, verification] = await Promise.all([getRestaurantById(session.restaurantId), ownerVerification(session.ownerId)]);
    const eligible = Boolean(restaurant && !restaurant.isDemo && accessForRestaurant(restaurant).acceptsOrders);
    aiImport = { allowed: eligible && Boolean(verification?.verified), reason: !eligible ? "L’import IA est réservé aux restaurants en essai ou abonnés." : !verification?.verified ? "Confirmez votre adresse email pour utiliser l’import IA." : undefined };
  }
  return <MenuManager initialData={{ categories, items }} aiImport={aiImport} />;
}
