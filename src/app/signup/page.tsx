import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import BrandHeader from "@/components/BrandHeader";
import SignupForm from "@/components/SignupForm";
import { ANNOUNCED_PLAN, TRIAL_PERIOD_DAYS, formatPublicPrice } from "@/lib/plans";
import { PRIVATE_ROBOTS, publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...publicPageMetadata({
    title: "Créer mon restaurant",
    description: `Créez le menu QR code de votre restaurant et encaissez les commandes à table sur votre compte Stripe. ${TRIAL_PERIOD_DAYS} jours d'essai, sans carte, puis ${formatPublicPrice(ANNOUNCED_PLAN.priceCents)}.`,
    path: "/signup",
  }),
  robots: PRIVATE_ROBOTS,
};

export default function Page() {
  return (
    <>
      <Analytics />
      <BrandHeader />
      <SignupForm />
    </>
  );
}
