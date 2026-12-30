import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import HomeLanding from "@/components/HomeLanding";
import { publicSiteUrl } from "@/lib/base-url";
import { BRAND_NAME } from "@/lib/brand";
import { ANNOUNCED_PLAN, TRIAL_PERIOD_DAYS, formatPublicPrice, subscriptionOfferLd } from "@/lib/plans";
import { publicPageMetadata } from "@/lib/seo";

const planName = `Abonnement ${ANNOUNCED_PLAN.label}`;
const price = formatPublicPrice(ANNOUNCED_PLAN.priceCents);

const title = `${BRAND_NAME} : commande à table, payée sur votre compte`;
const description = `Commande à table par QR code. Paiements Stripe sur votre compte, sans commission. ${planName} à ${price}, après ${TRIAL_PERIOD_DAYS} jours d'essai dès l'inscription, sans carte.`;

export const metadata: Metadata = publicPageMetadata({
  title,
  description,
  path: "/",
  absoluteTitle: true,
});

const origin = publicSiteUrl().origin;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: BRAND_NAME,
      url: origin,
      logo: `${origin}/brand/mark-512.png`,
      areaServed: { "@type": "Country", name: "France" },
    },
    {
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: BRAND_NAME,
      url: origin,
      inLanguage: "fr-FR",
      publisher: { "@id": `${origin}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${origin}/#software`,
      name: BRAND_NAME,
      alternateName: "WeGoodKim",
      featureList: [
        "Commande à table par QR code sans application",
        "Réception des commandes en cuisine avec le nom de la table",
        "Suivi de la préparation sur le téléphone du client",
        "Paiement en ligne facultatif sur le compte Stripe du restaurant",
      ],
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "fr-FR",
      url: origin,
      description,
      publisher: { "@id": `${origin}/#organization` },
      offers: subscriptionOfferLd(`${origin}/tarif`),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <Analytics />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomeLanding />
    </>
  );
}
