import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactEmail, Section } from "@/components/LegalPage";
import { BRAND_NAME } from "@/lib/brand";
import { LEGAL, PUBLISHER_PENDING, knownLegal } from "@/lib/legal";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Politique de confidentialité",
  description: `Données traitées par ${BRAND_NAME}, durée de conservation, cookie de connexion, mesure d'audience sans cookie et exercice de vos droits.`,
  path: "/confidentialite",
});

const PROCESSORS = [
  { name: "Render", role: "Hébergement de l'application", location: "Francfort, Allemagne (Union européenne)" },
  { name: "Neon", role: "Hébergement de la base de données", location: "eu-central-1, Francfort (Union européenne)" },
  { name: "Resend", role: "Envoi des emails (reçus, mot de passe oublié)", location: "États-Unis" },
  { name: "Stripe", role: "Abonnement du restaurant et paiement en ligne des commandes", location: "Union européenne et États-Unis" },
  { name: "Mistral AI", role: "Analyse facultative des documents de carte à la demande du restaurateur (si l’option IA est activée)", location: "Endpoint de traitement européen" },
  { name: "Umami", role: "Mesure d'audience anonyme des pages publiques, sans cookie", location: "Selon la région du compte Umami" },
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <Section title="Qui est responsable de vos données ?">
        <p>
          {knownLegal(LEGAL.companyName) ? (
            <>{knownLegal(LEGAL.companyName)}, éditeur de {BRAND_NAME}, </>
          ) : (
            <>
              {BRAND_NAME} ({LEGAL.website}){" "}
            </>
          )}
          est responsable des données des restaurateurs qui créent un compte.{" "}
          {knownLegal(LEGAL.companyName) ? null : <>{PUBLISHER_PENDING} </>}
          Contact : <ContactEmail />.
        </p>
        <p>
          Quand vous commandez dans un restaurant, c&apos;est le restaurant qui est responsable
          des données de votre commande. {BRAND_NAME} les traite pour son compte, uniquement pour
          faire fonctionner le service. Cet accord de sous-traitance est publié sur la page{" "}
          <Link href="/dpa" className="font-semibold text-brand underline">
            Sous-traitance
          </Link>
          .
        </p>
      </Section>

      <Section title="Quelles données, et pourquoi ?">
        <p>
          <strong>Restaurateurs :</strong> email, nom du restaurant et mot de passe (stocké sous
          forme chiffrée irréversible, jamais en clair). Ces données servent à gérer votre compte
          et à vous contacter au sujet du service. Base légale : l&apos;exécution du contrat.
        </p>
        <p>
          <strong>Import IA facultatif :</strong> si vous choisissez cette option, le document de
          votre carte est transmis à Mistral AI pour en extraire un brouillon que vous pouvez
          corriger. Ne transmettez pas de données de clients, de pièces d&apos;identité ni de documents
          confidentiels. Le fichier d&apos;origine n&apos;est pas stocké dans la base de données de
          We Good Kim. Les données de menu que vous confirmez sont enregistrées dans votre espace.
          Le traitement par le fournisseur est soumis à ses propres conditions.
        </p>
        <p>
          <strong>Clients des restaurants :</strong> contenu de la commande, table, précisions
          laissées pour la cuisine et, si vous la donnez, votre adresse email pour recevoir le
          reçu. Ces données servent à transmettre la commande au restaurant et à vous en envoyer
          le récapitulatif. Base légale : l&apos;exécution de votre commande.
        </p>
        <p>
          <strong>Paiement :</strong> vos coordonnées bancaires sont saisies directement chez
          Stripe. Ni {BRAND_NAME} ni le restaurant n&apos;y ont accès. Nous recevons seulement la
          confirmation du paiement et l&apos;email que vous avez indiqué à Stripe, pour le reçu.
        </p>
        <p>
          <strong>Sécurité :</strong> votre adresse IP est utilisée pour bloquer les abus (trop de
          tentatives de connexion ou de commandes) et pour ne compter qu&apos;une fois une même
          ouverture du menu. Elle n&apos;est pas enregistrée dans notre base de données ; les
          journaux techniques de notre hébergeur peuvent la conserver temporairement.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          {BRAND_NAME} dépose deux cookies au plus sur son propre site. Le cookie de session est
          httpOnly : il garde le restaurateur connecté à son espace pendant 30 jours au plus. Sur
          la carte, un cookie mémorise la langue affichée (français, anglais, espagnol ou
          allemand). Il ne sert ni à la publicité ni à la mesure d&apos;audience. Il n&apos;y a
          aucun cookie publicitaire, et la mesure d&apos;audience n&apos;en dépose pas : aucun
          bandeau de consentement n&apos;est demandé.
        </p>
      </Section>

      <Section title="Mesure d'audience">
        <p>
          Pour savoir combien de personnes visitent le site, nous utilisons Umami, un outil de
          statistiques qui ne dépose aucun cookie et ne suit pas les visiteurs d&apos;un site à
          l&apos;autre. Il ne nous donne que des chiffres d&apos;ensemble : pages vues, site
          d&apos;origine, type d&apos;appareil et pays. Il n&apos;est présent que sur les pages
          publiques (accueil, inscription, connexion, pages légales et menus des restaurants),
          jamais sur le suivi d&apos;une commande ni dans l&apos;espace des restaurateurs. Si votre
          navigateur demande à ne pas être suivi (« Do Not Track »), aucune mesure n&apos;est faite.
        </p>
        <p>
          Chaque restaurant voit aussi combien de fois son menu a été ouvert chaque jour. Ce
          compteur ne contient que des totaux, sans aucune information sur les personnes.
        </p>
      </Section>

      <Section title="Combien de temps ?">
        <p>
          Les données d&apos;un restaurant et de ses commandes sont conservées tant que son
          compte est actif, puis supprimées à la fermeture du compte. Cette fermeture se demande
          par email à <ContactEmail />. Un lien de réinitialisation de mot de passe expire au
          bout d&apos;une heure. Les données de paiement sont conservées par Stripe selon ses
          propres obligations légales.
        </p>
      </Section>

      <Section title="Qui y a accès ?">
        <p>
          Vos données ne sont jamais vendues. Elles ne sont accessibles qu&apos;au restaurant
          concerné et aux prestataires techniques suivants, qui les traitent pour notre compte :
        </p>
        <ul className="space-y-2">
          {PROCESSORS.map((processor) => (
            <li key={processor.name} className="rounded-2xl bg-surface px-4 py-3">
              <span className="font-semibold">{processor.name}</span> — {processor.role}
              <span className="block text-sm text-muted">{processor.location}</span>
            </li>
          ))}
        </ul>
        <p>
          L&apos;application et la base de données sont hébergées dans l&apos;Union européenne.
          Lorsque des données sont transférées hors de l&apos;Union européenne (emails, paiement,
          mesure d&apos;audience), ces transferts sont encadrés par les garanties prévues par le
          RGPD (cadre de protection des données UE–États-Unis ou clauses contractuelles types de
          la Commission européenne).
        </p>
      </Section>

      <Section title="Vos droits">
        <p>
          Vous pouvez accéder à vos données, les rectifier, les faire supprimer, en limiter
          l&apos;utilisation, vous opposer à leur traitement ou demander à les récupérer. Écrivez
          à <ContactEmail /> ; nous répondons sous un mois. La suppression d&apos;un compte
          restaurant se demande par le même email. Pour une commande, vous pouvez aussi vous
          adresser directement au restaurant.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL
          (cnil.fr).
        </p>
      </Section>
    </LegalPage>
  );
}
