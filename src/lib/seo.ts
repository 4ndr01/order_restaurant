import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";

/**
 * Pages hors index : espace restaurateur, administration plateforme,
 * authentification à jeton, menus et parcours de commande.
 * `nocache` et `noimageindex` évitent qu'un aperçu ou une photo de plat
 * reste dans les résultats après le noindex.
 */
export const PRIVATE_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
};

export function privatePageMetadata(title: string): Metadata {
  return {
    title,
    description: "Page réservée de We Good Kim.",
    robots: PRIVATE_ROBOTS,
  };
}

/**
 * Titre, description et canonique d'une page marketing.
 * Open Graph et Twitter reprennent ce titre et cette description depuis
 * la mise en page racine, avec l'image générée à la racine.
 */
export function publicPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
  };
}

/**
 * Article de blog. L'Open Graph est redéfini ici : un `openGraph` de page
 * remplace celui de la mise en page racine, il ne le complète pas.
 * L'image reste celle du fichier `opengraph-image` à la racine, tant qu'on
 * n'en impose pas une autre.
 */
export function articlePageMetadata({
  title,
  description,
  path,
  publishedAt,
  updatedAt,
}: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  updatedAt: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: BRAND_NAME,
      locale: "fr_FR",
      type: "article",
      publishedTime: publishedAt,
      modifiedTime: updatedAt,
      // Le fichier racine n'est plus repris dès qu'une page définit `openGraph`.
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${BRAND_NAME} : commande à table, payée sur votre compte Stripe`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}
