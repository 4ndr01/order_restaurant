import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import LegalLinks from "@/components/LegalLinks";
import { BLOG_POSTS } from "@/lib/blog";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { CITY_DIRECTORY } from "@/lib/cities/directory";
import {
  ANNOUNCED_PLAN,
  TRIAL_PERIOD_DAYS,
  VAT_NOTE,
  formatPriceHt,
  formatPriceTtc,
  formatPublicPrice,
} from "@/lib/plans";

/** « 29 € HT/mois, soit 34,80 € TTC » */
export const PRICE = formatPublicPrice(ANNOUNCED_PLAN.priceCents);
export const PRICE_HT = formatPriceHt(ANNOUNCED_PLAN.priceCents);
export const PRICE_TTC = formatPriceTtc(ANNOUNCED_PLAN.priceCents);
export { VAT_NOTE };
export const TRIAL_DAYS = TRIAL_PERIOD_DAYS;
export const PLAN_LABEL = ANNOUNCED_PLAN.label;
export const TRIAL_CTA = `Essayer gratuitement ${TRIAL_DAYS} jours`;
export const DEMO_HREF = "/demo";
export const DEMO_CTA = "Essayer la démo";

export const secondaryCta =
  "motion-control min-h-12 items-center justify-center rounded-full border border-line bg-surface px-6 text-center text-base font-semibold text-foreground transition hover:bg-brand-soft hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const primaryCta =
  "motion-control min-h-12 items-center justify-center rounded-full bg-foreground px-6 text-center text-base font-semibold text-white transition hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const CITIES_ALPHA = [...CITY_DIRECTORY].sort((a, b) => a.name.localeCompare(b.name, "fr"));

const navLink =
  "flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium text-foreground/80 transition hover:bg-brand-soft hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const SECTIONS = [
  { href: "/#fonctionnement", label: "Fonctionnement" },
  { href: "/#avantages", label: "Avantages" },
  { href: "/tarif", label: "Tarif" },
  { href: DEMO_HREF, label: "Démo" },
  { href: "/#questions", label: "Questions" },
] as const;

export const GUIDE_PAGES = [
  {
    href: "/tarif",
    label: "Tarif",
    text: `${PRICE} après ${TRIAL_DAYS} jours d'essai : ce qui est inclus, et comment l'abonnement se résilie.`,
  },
  {
    href: "/commande-a-table-qr-code",
    label: "Commande à table par QR code",
    text: "Le menu que le client ouvre sur son téléphone, de la table jusqu'à l'écran cuisine.",
  },
  {
    href: "/paiement-a-table",
    label: "Paiement à table",
    text: "Le client paie sa commande sur le compte Stripe du restaurant, sans commission ajoutée au ticket.",
  },
  {
    href: "/guide/qr-code-tables",
    label: "Poser les QR codes",
    text: "Créer, tester et imprimer un code par table, puis le placer en salle.",
  },
  {
    href: "/menu-qr-code-restaurant",
    label: "Menu QR code",
    text: "La carte en ligne du restaurant : prix, photos, allergènes et plats en rupture.",
  },
  {
    href: "/commande-a-table-rennes",
    label: "Commande à table à Rennes",
    text: "Le même logiciel, pour une salle rennaise : tables, terrasse, horaires du midi et du soir.",
  },
  {
    href: "/commande-a-table-bar-cafe",
    label: "Bar et café",
    text: "QR code au comptoir ou en terrasse, carte des boissons, service qui peut passer minuit.",
  },
  {
    href: "/alternative-sunday",
    label: "Alternative à Sunday",
    text: `Ce que ${BRAND_NAME} fait pour commander et encaisser, et les questions à poser à chaque outil.`,
  },
  {
    href: "/blog",
    label: "Blog",
    text: "Paiement, QR code, attente, allergènes et pourboire : des guides pour la salle.",
  },
  {
    href: "/villes",
    label: "Villes",
    text: "La commande à table dans les grandes villes de France, avec le même logiciel.",
  },
] as const;

export const CITY_PAGES = [
  {
    href: "/commande-a-table-saint-malo",
    label: "Commande à table à Saint-Malo",
    text: "Intra-muros et terrasse : fermer dehors sans retirer les codes, et laisser chaque convive envoyer sa commande.",
  },
  {
    href: "/commande-a-table-vannes",
    label: "Commande à table à Vannes",
    text: "Le déjeuner avant le port : une galette, puis un dessert, deux commandes sur la même table.",
  },
  {
    href: "/commande-a-table-nantes",
    label: "Commande à table à Nantes",
    text: "Le soir en ville : un service qui peut passer minuit, des tournées successives, le paiement en fin de table.",
  },
  {
    href: "/commande-a-table-laval",
    label: "Commande à table à Laval",
    text: "Le service du midi avec une petite équipe : plat du jour en rupture, horaires différents selon le jour.",
  },
  {
    href: "/commande-a-table-saint-brieuc",
    label: "Commande à table à Saint-Brieuc",
    text: "Brasserie de centre : la terrasse coupée par la pluie, le règlement au comptoir ou sur le téléphone.",
  },
] as const;

function SectionNav({ className }: { className: string }) {
  return (
    <nav aria-label="Sections" className={className}>
      {SECTIONS.map((section) => (
        <Link key={section.href} href={section.href} className={navLink}>
          {section.label}
        </Link>
      ))}
    </nav>
  );
}

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <BrandMark className="size-8 shrink-0 rounded-lg" />
          {BRAND_NAME}
        </Link>
        <SectionNav className="hidden items-center gap-1 lg:flex" />
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/tarif" className={`${navLink} lg:hidden`}>
            Tarif
          </Link>
          <Link href="/login" className={navLink}>
            Se connecter
          </Link>
          <Link href="/signup" className={`${primaryCta} hidden px-5 lg:inline-flex`}>
            {TRIAL_CTA}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-lg font-extrabold tracking-tight">{BRAND_NAME}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {BRAND_TAGLINE}, pour les restaurants en France.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <nav aria-label="Guides" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {GUIDE_PAGES.map((page) => (
              <Link key={page.href} href={page.href} className="hover:text-brand">
                {page.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Blog" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {BLOG_POSTS.map((post) => (
              <Link key={post.href} href={post.href} className="hover:text-brand">
                {post.title}
              </Link>
            ))}
          </nav>
          <nav aria-label="Villes" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            <Link href="/villes" className="hover:text-brand">
              Toutes les villes
            </Link>
            {CITIES_ALPHA.map((city) => (
              <Link key={city.href} href={city.href} className="hover:text-brand">
                {city.name}
              </Link>
            ))}
          </nav>
          <nav aria-label="Compte" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            <Link href={DEMO_HREF} className="hover:text-brand">
              {DEMO_CTA}
            </Link>
            <Link href="/signup" className="hover:text-brand">
              Créer mon restaurant
            </Link>
            <Link href="/login" className="hover:text-brand">
              Se connecter
            </Link>
          </nav>
          <LegalLinks />
        </div>
      </div>
    </footer>
  );
}

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="marketing-motion flex min-h-full flex-1 flex-col pb-32 sm:pb-0">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>
      <MarketingHeader />
      {children}
      <MarketingFooter />
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-background/95 px-4 pt-3 backdrop-blur sm:hidden">
        <Link href="/signup" className={`${primaryCta} inline-flex w-full`}>
          {TRIAL_CTA}
        </Link>
      </div>
    </div>
  );
}

export function TrialBand() {
  return (
    <section aria-labelledby="essai-titre" className="bg-brand text-white">
      <div className="mx-auto w-full max-w-3xl px-5 py-16 text-center sm:py-20">
        <h2 id="essai-titre" className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          Ouvrez la commande à table de votre restaurant
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/90">
          {`Créez votre espace aujourd'hui. L'essai de ${TRIAL_DAYS} jours démarre à l'inscription, sans carte bancaire. Ensuite, ${PRICE}.`}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/signup"
            className="motion-control inline-flex min-h-12 w-full items-center justify-center rounded-full bg-surface px-6 font-semibold text-brand transition hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
          >
            {TRIAL_CTA}
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
          >
            Déjà inscrit ? Se connecter
          </Link>
          <Link
            href={DEMO_HREF}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
          >
            {DEMO_CTA}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Grand prix des cartes tarif : montant HT, équivalent TTC, taux de TVA. */
export function PriceHeadline({ priceCents = ANNOUNCED_PLAN.priceCents }: { priceCents?: number }) {
  return (
    <div>
      <p className="mt-2 text-5xl font-extrabold tracking-tight text-brand">{formatPriceHt(priceCents)}</p>
      <p className="mt-2 text-lg font-semibold text-foreground">soit {formatPriceTtc(priceCents)}</p>
      <p className="mt-1 text-sm text-muted">{VAT_NOTE}</p>
    </div>
  );
}

function PageLinks({ pages }: { pages: readonly { href: string; label: string; text: string }[] }) {
  return (
    <ul className="mt-4 space-y-3">
      {pages.map((page) => (
        <li key={page.href}>
          <Link href={page.href} className="font-semibold text-brand hover:underline">
            {page.label}
          </Link>
          <p className="mt-0.5 text-sm leading-relaxed text-muted">{page.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function RelatedPages({ current }: { current: string }) {
  const guides = GUIDE_PAGES.filter((page) => page.href !== current);
  const cities = CITY_PAGES.filter((page) => page.href !== current);
  const articles = BLOG_POSTS.filter((post) => post.href !== current);
  const france = CITIES_ALPHA.filter((city) => city.href !== current);
  return (
    <nav aria-label="Pages liées" className="rounded-3xl bg-surface p-6">
      <h2 className="text-lg font-extrabold tracking-tight">À lire aussi</h2>
      <PageLinks pages={guides} />
      {articles.length > 0 && (
        <>
          <h3 className="mt-8 text-base font-extrabold tracking-tight">Blog</h3>
          <ul className="mt-4 space-y-3">
            {articles.map((post) => (
              <li key={post.href}>
                <Link href={post.href} className="font-semibold text-brand hover:underline">
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {cities.length > 0 && (
        <>
          <h3 className="mt-8 text-base font-extrabold tracking-tight">Autour de Rennes</h3>
          <PageLinks pages={cities} />
        </>
      )}
      {france.length > 0 && (
        <>
          <h3 className="mt-8 text-base font-extrabold tracking-tight">Villes</h3>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {france.map((city) => (
              <Link key={city.href} href={city.href} className="text-brand hover:underline">
                {city.name}
              </Link>
            ))}
          </p>
        </>
      )}
    </nav>
  );
}

export function Prose({ paragraphs }: { paragraphs: readonly string[] }) {
  return (
    <div className="mt-4 space-y-4 text-base leading-relaxed text-foreground/90">
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

const h2 = "text-2xl font-extrabold tracking-tight text-balance sm:text-3xl";

export function ArticleSection({
  id,
  title,
  paragraphs,
  children,
}: {
  id: string;
  title: string;
  paragraphs: readonly string[];
  children?: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={h2}>
        {title}
      </h2>
      <Prose paragraphs={paragraphs} />
      {children}
    </section>
  );
}
