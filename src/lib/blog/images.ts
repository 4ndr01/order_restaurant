/** Illustrations originales pour le blog, sans dépendance à un hébergeur externe.
 * Les trois formats correspondent aux recommandations des données Article. */
export const BLOG_IMAGE_VARIANTS = [
  { name: "16x9.png", width: 1200, height: 675 },
  { name: "4x3.png", width: 1200, height: 900 },
  { name: "1x1.png", width: 1200, height: 1200 },
] as const;

export type BlogImageVariant = (typeof BLOG_IMAGE_VARIANTS)[number];

// Traits sur une toile de 640 × 440 ; l'illustration entière reste visible
// quelle que soit la proportion. Aucun texte n'est incrusté dans l'image.
const ARTWORK: Record<string, { alt: string; illustration: string }> = {
  "modes-de-paiement-restaurant": {
    alt: "Terminal de paiement, carte bancaire et téléphone pour régler au restaurant",
    illustration: `<rect x="80" y="65" width="230" height="320" rx="34" fill="#1f4d36"/><rect x="108" y="94" width="174" height="118" rx="16" fill="#eef6ec"/><path d="M138 153h35m-35 22h90" stroke="#69a987" stroke-width="12" stroke-linecap="round"/><g fill="#a9d2b7"><rect x="115" y="235" width="46" height="36" rx="7"/><rect x="172" y="235" width="46" height="36" rx="7"/><rect x="229" y="235" width="46" height="36" rx="7"/><rect x="115" y="283" width="46" height="36" rx="7"/><rect x="172" y="283" width="46" height="36" rx="7"/><rect x="229" y="283" width="46" height="36" rx="7"/></g><rect x="115" y="331" width="160" height="29" rx="8" fill="#f2bd6d"/><rect x="332" y="100" width="235" height="148" rx="22" fill="#e3ae5e"/><path d="M350 152h198" stroke="#8a5a29" stroke-width="17"/><rect x="356" y="183" width="42" height="27" rx="5" fill="#fff4d9"/><rect x="352" y="270" width="164" height="104" rx="20" fill="#fff" stroke="#1f4d36" stroke-width="8"/><path d="M408 322l18 18 42-46" fill="none" stroke="#36986a" stroke-linecap="round" stroke-linejoin="round" stroke-width="13"/>`,
  },
  "commande-a-table-qr-code": {
    alt: "Téléphone scannant un QR code sur une table et ouvrant un menu",
    illustration: `<rect x="90" y="46" width="208" height="348" rx="34" fill="#1f4d36"/><rect x="108" y="72" width="172" height="280" rx="20" fill="#fff"/><g fill="#e1eee3"><rect x="124" y="103" width="140" height="57" rx="10"/><rect x="124" y="174" width="140" height="57" rx="10"/><rect x="124" y="245" width="140" height="57" rx="10"/></g><g fill="#79ac78"><circle cx="145" cy="131" r="14"/><circle cx="145" cy="202" r="14"/><circle cx="145" cy="273" r="14"/></g><g stroke="#6b997e" stroke-width="7" stroke-linecap="round"><path d="M170 125h75m-75 15h50m-50 56h75m-75 15h50m-50 56h75m-75 15h50"/></g><rect x="163" y="366" width="62" height="8" rx="4" fill="#a8d1b3"/><rect x="351" y="98" width="205" height="205" rx="24" fill="#fff" stroke="#8dad98" stroke-width="5"/><g fill="#1f4d36"><path fill-rule="evenodd" d="M374 121h60v60h-60zm10 10v40h40v-40zM474 121h60v60h-60zm10 10v40h40v-40zM374 221h60v60h-60zm10 10v40h40v-40z"/><path d="M394 141h20v20h-20zM494 141h20v20h-20zM394 241h20v20h-20zM447 131h13v47h-13zM447 195h35v13h-35zM492 195h12v31h-12zM512 210h22v12h-22zM448 223h14v41h-14zM476 238h20v20h-20zM510 238h24v43h-24zM477 269h20v12h-20z"/></g><path d="M323 198h20m-10-10 10 10-10 10" stroke="#d29747" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M420 303l-30 70h138l-30-70" fill="#ddbc83"/>`,
  },
  "reduire-attente-restaurant": {
    alt: "Horloge et cloche de service symbolisant un service plus rapide au restaurant",
    illustration: `<circle cx="228" cy="196" r="144" fill="#fff" stroke="#1f4d36" stroke-width="15"/><circle cx="228" cy="196" r="12" fill="#1f4d36"/><path d="M228 96v100l72 43" stroke="#1f4d36" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g stroke="#91b99e" stroke-width="10" stroke-linecap="round"><path d="M228 65v18m130 113h-18m-112 130v-18M98 196h18"/></g><path d="M60 367h520" stroke="#aa7e45" stroke-width="15" stroke-linecap="round"/><path d="M338 337c0-67 51-122 115-122s115 55 115 122z" fill="#e8b968" stroke="#a26d37" stroke-width="8"/><path d="M438 215v-19h30v19M320 337h267" stroke="#a26d37" stroke-width="14" stroke-linecap="round"/><path d="M422 249c-24 8-40 24-47 46" stroke="#fff0c8" stroke-width="10" stroke-linecap="round" fill="none"/>`,
  },
  "menu-digital-allergenes": {
    alt: "Assiette et fiche de menu avec liste d’ingrédients et symbole d’attention pour les allergènes",
    illustration: `<circle cx="216" cy="220" r="150" fill="#fff" stroke="#b6cbb9" stroke-width="12"/><circle cx="216" cy="220" r="112" fill="#f9f1dc"/><g fill="#7bab75"><ellipse cx="190" cy="181" rx="48" ry="29" transform="rotate(-36 190 181)"/><ellipse cx="242" cy="243" rx="56" ry="30" transform="rotate(40 242 243)"/></g><g fill="#c56550"><circle cx="187" cy="248" r="24"/><circle cx="253" cy="177" r="24"/></g><path d="M156 215c40 9 84 2 120-15" stroke="#efcb79" stroke-width="17" stroke-linecap="round" fill="none"/><rect x="348" y="64" width="210" height="312" rx="22" fill="#fff" stroke="#1f4d36" stroke-width="9"/><rect x="372" y="93" width="162" height="70" rx="12" fill="#e3eee3"/><path d="M453 106l22 41h-44z" fill="#e0aa55"/><path d="M453 118v12m0 7v2" stroke="#704725" stroke-width="5" stroke-linecap="round"/><g stroke="#6b997e" stroke-width="10" stroke-linecap="round"><path d="M392 194h120m-120 36h94m-94 36h120m-120 36h76m-76 36h106"/></g>`,
  },
  "pourboire-paiement-a-table": {
    alt: "Reçu numérique et pièces de monnaie illustrant le pourboire au moment du paiement",
    illustration: `<rect x="113" y="35" width="232" height="366" rx="34" fill="#1f4d36"/><rect x="131" y="61" width="196" height="298" rx="20" fill="#fff"/><rect x="150" y="90" width="158" height="78" rx="14" fill="#e4f2e5"/><path d="M206 129l17 16 32-37" fill="none" stroke="#3b9566" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><g fill="#d5e7d9"><rect x="148" y="188" width="70" height="48" rx="10"/><rect x="240" y="188" width="70" height="48" rx="10"/><rect x="148" y="248" width="70" height="48" rx="10"/><rect x="240" y="248" width="70" height="48" rx="10"/></g><path d="M162 325h134" stroke="#1f4d36" stroke-width="16" stroke-linecap="round"/><g stroke="#a57435" stroke-width="7" fill="#e8b968"><ellipse cx="450" cy="319" rx="92" ry="39"/><ellipse cx="450" cy="288" rx="92" ry="39"/><ellipse cx="450" cy="257" rx="92" ry="39"/><ellipse cx="450" cy="226" rx="92" ry="39"/></g><circle cx="475" cy="137" r="64" fill="#f5cb79" stroke="#a57435" stroke-width="8"/><path d="M475 111c-15-23-50-5-35 19l35 33 35-33c15-24-20-42-35-19z" fill="#b56b49"/>`,
  },
  "choisir-solution-commande-a-table": {
    alt: "Deux interfaces de commande et une liste à cocher pour comparer les solutions à table",
    illustration: `<rect x="62" y="84" width="212" height="282" rx="28" fill="#fff" stroke="#8dad98" stroke-width="7"/><rect x="82" y="105" width="172" height="68" rx="14" fill="#d8e9da"/><g stroke="#7aa184" stroke-width="10" stroke-linecap="round"><path d="M99 201h137m-137 35h110m-110 35h137m-137 35h87"/></g><rect x="367" y="84" width="212" height="282" rx="28" fill="#fff" stroke="#8dad98" stroke-width="7"/><rect x="387" y="105" width="172" height="68" rx="14" fill="#e9d8b6"/><g stroke="#b29a6d" stroke-width="10" stroke-linecap="round"><path d="M404 201h137m-137 35h110m-110 35h137m-137 35h87"/></g><rect x="253" y="43" width="142" height="354" rx="24" fill="#1f4d36"/><g fill="#b9dcbf"><circle cx="324" cy="111" r="38"/><circle cx="324" cy="216" r="38"/><circle cx="324" cy="321" r="38"/></g><g fill="none" stroke="#1f4d36" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M305 109l13 13 24-28m-37 120 13 13 24-28m-37 120 13 13 24-28"/></g>`,
  },
};

export function hasBlogArtwork(slug: string): boolean {
  return Object.hasOwn(ARTWORK, slug);
}

export function blogImages(slug: string) {
  const artwork = Object.hasOwn(ARTWORK, slug) ? ARTWORK[slug] : undefined;
  if (!artwork) throw new Error(`Illustration manquante pour l'article ${slug}`);
  return BLOG_IMAGE_VARIANTS.map((variant) => ({
    url: `/blog-images/${slug}/${variant.name}`,
    width: variant.width,
    height: variant.height,
    alt: artwork.alt,
  }));
}

export function blogArtworkSvg(slug: string, variant: BlogImageVariant): string {
  const artwork = Object.hasOwn(ARTWORK, slug) ? ARTWORK[slug] : undefined;
  if (!artwork) throw new Error(`Illustration manquante pour l'article ${slug}`);
  const { width, height } = variant;
  const scale = 1.28;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#e7eee2"/>
  <circle cx="600" cy="${height / 2}" r="${Math.min(width, height) * 0.45}" fill="#f6f1e4"/>
  <path d="M0 ${height * 0.83} Q${width * 0.25} ${height * 0.67} ${width * 0.5} ${height * 0.9} T${width} ${height * 0.84} V${height} H0Z" fill="#d5e5d7"/>
  <g transform="translate(${(width - 640 * scale) / 2} ${(height - 440 * scale) / 2}) scale(${scale})">${artwork.illustration}</g>
</svg>`;
}
