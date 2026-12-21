import type { NextConfig } from "next";

// `frame-ancestors 'none'` empêche d'enfermer le site dans une iframe : sans
// ça, un tiers peut superposer une page invisible par-dessus l'espace de
// gestion pour faire cliquer un restaurateur sur des actions à son insu
// (clickjacking). X-Frame-Options couvre les navigateurs plus anciens.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

// Filet pour les robots qui ignorent la balise meta. Les pages HTML
// portent le même noindex dans leurs métadonnées.
const noindexHeader = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const NOINDEX_SOURCES = [
  "/api/:path*",
  "/login",
  "/signup",
  "/plateforme",
  "/plateforme/:path*",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe/:path*",
  "/r/:slug/admin",
  "/r/:slug/admin/:path*",
  "/r/:slug/table/:path*",
  "/r/:slug/commande/:path*",
  "/r/:slug/equipe",
  "/r/:slug/cuisine",
  "/r/:slug/menu",
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...NOINDEX_SOURCES.map((source) => ({ source, headers: [noindexHeader] })),
    ];
  },
};

export default nextConfig;
