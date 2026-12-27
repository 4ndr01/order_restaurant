import Link from "next/link";
import { after } from "next/server";
import { redirect } from "next/navigation";
import AdminAccessBanner from "@/components/AdminAccessBanner";
import AdminNavigation from "@/components/AdminNavigation";
import EmailVerificationBanner from "@/components/EmailVerificationBanner";
import BrandMark from "@/components/BrandMark";
import LogoutButton from "@/components/LogoutButton";
import {
  accessForRestaurant,
  describeAdminAccess,
  showSubscriptionLink,
  type AdminSurface,
} from "@/lib/access";
import { analyticsAllowed } from "@/lib/premium-analytics";
import { getSession } from "@/lib/auth";
import { ownerVerification } from "@/lib/email-verification";
import { BRAND_NAME } from "@/lib/brand";
import { getRestaurantById } from "@/lib/repo";
import { deliverDueReviewInvitations } from "@/lib/google-review-send";
import { deliverDueTrialEmails } from "@/lib/trial-email-send";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession();
  // proxy.ts ne vérifie que la signature. Une session fermée depuis (mot de
  // passe changé) arrive jusqu'ici : retour à la connexion plutôt qu'une page vide.
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/r/${slug}/admin`)}`);
  }
  const team = session.role === "team";
  const restaurant = await getRestaurantById(session.restaurantId);
  const access = restaurant ? accessForRestaurant(restaurant) : null;
  const admin = access ? describeAdminAccess(access) : null;
  const surfaceOpen = (surface: AdminSurface) => !admin || admin.surfaces.includes(surface);
  // L'équipe ne gère pas l'abonnement : pas de bandeau d'essai, et pas de lien
  // vers une page que proxy.ts lui refuse. L'abonnement inactif, lui, la
  // concerne : les nouvelles commandes sont en pause, la cuisine reste ouverte.
  const banner = !admin
    ? null
    : !admin.acceptsNewOrders
      ? {
          phase: "blocked" as const,
          audience: team ? ("team" as const) : ("owner" as const),
          billingLink: showSubscriptionLink(team ? "team" : "owner", admin),
        }
      : team
        ? null
        : access?.phase === "trial"
          ? { phase: "trial" as const, daysLeft: access.trialDaysLeft }
          : access?.phase === "past_due"
            ? { phase: "past_due" as const, daysLeft: access.graceDaysLeft }
            : null;
  // Le restaurant de démo et l'équipe n'ont pas ce bandeau. Un email non
  // confirmé n'empêche ni l'accès, ni l'essai, ni les commandes.
  const emailVerified =
    team || !restaurant || restaurant.isDemo
      ? true
      : ((await ownerVerification(session.ownerId))?.verified ?? true);

  // Le cron externe peut manquer une journée (service endormi, planificateur
  // en retard). L'ouverture de l'espace par le responsable rattrape alors
  // le rappel de son restaurant, sans ralentir l'affichage.
  if (!team && restaurant && !restaurant.isDemo) {
    const restaurantId = restaurant.id;
    after(() => {
      void deliverDueTrialEmails({ restaurantId }).catch((error) => {
        console.error("Vérification des emails de fin d'essai impossible:", error);
      });
      void deliverDueReviewInvitations({ restaurantId }).catch((error) => {
        console.error("Vérification des invitations d'avis impossible:", error);
      });
    });
  }

  const base = `/r/${slug}/admin`;
  const LINKS = (
    team
      ? surfaceOpen("kitchen")
        ? [{ href: `${base}/cuisine`, label: "Cuisine" }]
        : []
      : [
          surfaceOpen("orders") || surfaceOpen("export")
            ? { href: base, label: "Tableau de bord" }
            : null,
          restaurant && analyticsAllowed(restaurant) ? { href: `${base}/analyses`, label: "Analyses" } : null,
          { href: `${base}/demarrage`, label: "Démarrage" },
          surfaceOpen("kitchen") ? { href: `${base}/cuisine`, label: "Cuisine" } : null,
          surfaceOpen("menu") ? { href: `${base}/menu`, label: "Menu" } : null,
          surfaceOpen("tables") ? { href: `${base}/tables`, label: "QR codes" } : null,
          surfaceOpen("payments") ? { href: `${base}/paiements`, label: "Paiements" } : null,
          surfaceOpen("billing") ? { href: `${base}/abonnement`, label: "Abonnement" } : null,
        ]
  ).filter((link): link is { href: string; label: string } => link !== null);

  return (
    <div className="flex min-h-full flex-1">
      {!team && (
        <aside className="print-hidden sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 xl:flex">
          <div className="flex items-center gap-2 px-2">
            <BrandMark className="size-9 shrink-0 rounded-xl" />
            <span className="text-lg font-semibold tracking-tight">{BRAND_NAME}</span>
          </div>
          <p className="mt-10 px-2 text-xs font-medium text-muted">Mon restaurant</p>
          <div className="mt-2 rounded-xl bg-background p-3">
            <p className="break-words text-sm font-semibold">{restaurant?.name ?? BRAND_NAME}</p>
            <p className="mt-1 text-xs text-muted">Compte restaurateur</p>
          </div>
          <AdminNavigation links={LINKS} vertical className="mt-6 flex flex-col gap-1 overflow-y-auto" />
          <div className="mt-auto border-t border-line pt-4">
            <Link href="/contact" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-background hover:text-foreground">Besoin d’aide ?</Link>
          </div>
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
      <header className="print-hidden sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className={`mx-auto flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4 ${team ? "max-w-5xl" : "max-w-7xl xl:py-3"}`}>
          <span className="flex min-w-0 items-center gap-2">
            <BrandMark className={`size-7 shrink-0 rounded-lg ${team ? "" : "xl:hidden"}`} />
            <span className="flex flex-wrap items-baseline gap-2">
              <span className={`text-base font-semibold tracking-tight ${team ? "" : "xl:hidden"}`}>{BRAND_NAME}</span>
              <span className="text-xs font-medium text-muted">
                {team ? "Accès équipe" : "Espace restaurant"}
              </span>
            </span>
          </span>
          <div className="flex items-center gap-1">
            {!team && (
              <Link
                href={`/r/${slug}/menu`}
                prefetch={false}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-background hover:text-brand"
              >
                Voir le site
              </Link>
            )}
            <LogoutButton redirectTo={team ? `/r/${slug}/equipe` : "/login"} />
          </div>
        </div>
        <AdminNavigation links={LINKS} className={`no-scrollbar mx-auto flex w-full max-w-5xl gap-1 overflow-x-auto px-5 pb-3 ${team ? "" : "xl:hidden"}`} />
      </header>
      {banner?.phase === "blocked" ? (
        <AdminAccessBanner
          slug={slug}
          phase="blocked"
          audience={banner.audience}
          billingLink={banner.billingLink}
        />
      ) : banner ? (
        <AdminAccessBanner slug={slug} phase={banner.phase} daysLeft={banner.daysLeft} />
      ) : null}
      {!emailVerified && <EmailVerificationBanner />}
      {children}
      </div>
    </div>
  );
}
