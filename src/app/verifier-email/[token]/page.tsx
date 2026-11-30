import BrandHeader from "@/components/BrandHeader";
import VerifyEmailForm from "@/components/VerifyEmailForm";
import { privatePageMetadata } from "@/lib/seo";

export const metadata = privatePageMetadata("Confirmer l'email");

export default async function VerifyEmailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <>
      <BrandHeader />
      <VerifyEmailForm token={decodeURIComponent(token)} />
    </>
  );
}
