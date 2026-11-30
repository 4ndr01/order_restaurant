import { allergenes } from "./allergenes";
import { attente } from "./attente";
import { choisir } from "./choisir";
import { commandeQrCode } from "./commande-qr-code";
import { modesDePaiement } from "./modes-de-paiement";
import { pourboire } from "./pourboire";
import type { BlogPost } from "./types";

export type { BlogPost, BlogSection } from "./types";
export { blogPostWordCount } from "./types";

/** Ordre de lecture sur l'index : du paiement vers le choix d'outil. */
export const BLOG_POSTS: readonly BlogPost[] = [
  modesDePaiement,
  commandeQrCode,
  attente,
  allergenes,
  pourboire,
  choisir,
];

const BY_SLUG = new Map(BLOG_POSTS.map((post) => [post.slug, post]));

export function blogPostBySlug(slug: string): BlogPost | undefined {
  return BY_SLUG.get(slug);
}
