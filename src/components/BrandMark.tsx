/** W sourire de We Good Kim, décliné aussi en favicon et icônes mobiles. */
export default function BrandMark({ className = "h-8 w-8 shrink-0" }: { className?: string }) {
  return (
    // Petite image déjà optimisée : le composant Image de Next.js n'apporte rien ici.
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/mark-192.png" alt="" aria-hidden="true" width={64} height={64} className={className} />
  );
}
