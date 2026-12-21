import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import BrandHeader from "@/components/BrandHeader";
import LoginForm from "@/components/LoginForm";
import { PRIVATE_ROBOTS, publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...publicPageMetadata({
    title: "Connexion",
    description:
      "Connectez-vous à l'espace restaurant : carte, QR codes des tables, écran cuisine et abonnement We Good Kim.",
    path: "/login",
  }),
  robots: PRIVATE_ROBOTS,
};

export default function Page() {
  return (
    <>
      <Analytics />
      <BrandHeader />
      <LoginForm />
    </>
  );
}
