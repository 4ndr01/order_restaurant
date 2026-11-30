import type { Metadata } from "next";
import Link from "next/link";
import Analytics from "@/components/Analytics";
import JsonLd from "@/components/JsonLd";
import {
  MarketingShell,
  PRICE,
  RelatedPages,
  TRIAL_CTA,
  TRIAL_DAYS,
  TrialBand,
  primaryCta,
} from "@/components/MarketingChrome";
import { publicSiteUrl } from "@/lib/base-url";
import { BRAND_NAME } from "@/lib/brand";
import { CITY_DIRECTORY, citiesByRegion } from "@/lib/cities/directory";
import { publicPageMetadata } from "@/lib/seo";

const description = `Commande à table par QR code dans les grandes villes de France. Même logiciel, ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`;

export const metadata: Metadata = publicPageMetadata({
  title: "Commande à table par ville",
  description,
  path: "/villes",
});

export default function CitiesIndexPage() {
  const origin = publicSiteUrl().origin;
  const groups = citiesByRegion();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Commande à table par ville — ${BRAND_NAME}`,
    itemListElement: CITY_DIRECTORY.map((city, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: city.name,
      url: new URL(city.href, origin).href,
    })),
  };

  return (
    <>
      <Analytics />
      <JsonLd data={jsonLd} />
      <MarketingShell>
        <main id="contenu">
          <article className="mx-auto w-full max-w-3xl px-5 py-14">
            <p className="inline-flex rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand">
              France
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              La commande à table, ville par ville
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              {`${BRAND_NAME} est le même logiciel à Rennes et à Marseille : le client scanne le QR code de sa table, commande dans le navigateur, et la cuisine suit. Il n'y a pas de forfait local, ni de personne envoyée poser les codes. L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`}
            </p>
            <div className="mt-8">
              <Link href="/signup" className={`${primaryCta} inline-flex w-full sm:w-auto`}>
                {TRIAL_CTA}
              </Link>
            </div>

            <div className="mt-14 space-y-12">
              {groups.map((group) => (
                <section key={group.region} aria-labelledby={group.region}>
                  <h2 id={group.region} className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
                    {group.region}
                  </h2>
                  <ul className="mt-4 space-y-4">
                    {group.cities.map((city) => (
                      <li key={city.href}>
                        <Link href={city.href} className="font-semibold text-brand hover:underline">
                          Commande à table à {city.name}
                        </Link>
                        <p className="mt-0.5 text-sm leading-relaxed text-muted">{city.blurb}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              <section aria-labelledby="partout">
                <h2 id="partout" className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
                  Une ville absente de la liste
                </h2>
                <p className="mt-4 text-base leading-relaxed text-foreground/90">
                  {`Le compte se crée pour un restaurant en France, que sa ville ait une page ou non. La page décrit un service, elle n'ouvre pas un secteur. Le tarif, l'essai de ${TRIAL_DAYS} jours et le fonctionnement restent ceux du site : la carte, les QR codes, l'écran cuisine, le paiement en ligne facultatif.`}
                </p>
                <p className="mt-4 text-base leading-relaxed">
                  <Link href="/tarif" className="font-semibold text-brand hover:underline">
                    {`Lire le tarif : ${PRICE} après ${TRIAL_DAYS} jours`}
                  </Link>
                  {" · "}
                  <Link href="/commande-a-table-qr-code" className="font-semibold text-brand hover:underline">
                    Revoir le parcours de commande
                  </Link>
                  {" · "}
                  <Link href="/blog" className="font-semibold text-brand hover:underline">
                    Lire le blog
                  </Link>
                </p>
              </section>

              <RelatedPages current="/villes" />
            </div>
          </article>
          <TrialBand />
        </main>
      </MarketingShell>
    </>
  );
}
