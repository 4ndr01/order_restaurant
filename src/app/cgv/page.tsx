import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactEmail, Section } from "@/components/LegalPage";
import { PAST_DUE_GRACE_DAYS } from "@/lib/access";
import { BRAND_NAME } from "@/lib/brand";
import { LEGAL, PUBLISHER_PENDING, knownLegal } from "@/lib/legal";
import { ANNOUNCED_PLAN, PREMIUM_PLAN, formatPublicPrice, TRIAL_PERIOD_DAYS, VAT_RATE, formatPriceHt, formatPriceTtc } from "@/lib/plans";
import { publicPageMetadata } from "@/lib/seo";

const priceHt = formatPriceHt(ANNOUNCED_PLAN.priceCents);
const priceTtc = formatPriceTtc(ANNOUNCED_PLAN.priceCents);
const vatPercent = Math.round(VAT_RATE * 100);

export const metadata: Metadata = publicPageMetadata({
  title: "Conditions générales de vente",
  description: `Abonnement ${ANNOUNCED_PLAN.label} ${BRAND_NAME} : ${priceHt}, TVA ${vatPercent} %, ${priceTtc}. Essai de ${TRIAL_PERIOD_DAYS} jours, puis résiliation dans le portail Stripe.`,
  path: "/cgv",
});

const linkClass = "font-semibold text-brand underline";

export default function SalesTermsPage() {
  const publisher = knownLegal(LEGAL.companyName);

  return (
    <LegalPage title="Conditions générales de vente">
      <Section title="1. Objet">
        <p>
          Les présentes conditions générales de vente encadrent l&apos;abonnement payant à{" "}
          {BRAND_NAME}, accessible sur {LEGAL.website}. Elles s&apos;adressent aux restaurants
          (« le Restaurant ») et complètent les{" "}
          <Link href="/cgu" className={linkClass}>
            conditions générales d&apos;utilisation
          </Link>
          . Pour le prix, l&apos;essai, le paiement et la résiliation de l&apos;abonnement, ce
          sont les présentes conditions qui s&apos;appliquent. L&apos;article 3 des conditions
          d&apos;utilisation en reprend les mêmes règles. Les commandes des clients et le paiement
          en ligne de ces commandes restent décrits dans ces conditions d&apos;utilisation.
        </p>
        <p>
          {publisher ? (
            <>Le service est édité par {publisher}. </>
          ) : (
            <>{PUBLISHER_PENDING} </>
          )}
          Contact : <ContactEmail />. Le formulaire{" "}
          <Link href="/contact" className={linkClass}>
            /contact
          </Link>{" "}
          écrit à la même adresse.
        </p>
        <p>
          Souscrire l&apos;abonnement, depuis la page Abonnement de l&apos;espace restaurant, vaut
          acceptation des présentes conditions. Créer un compte, qui est gratuit, vaut acceptation
          des conditions d&apos;utilisation et de la{" "}
          <Link href="/confidentialite" className={linkClass}>
            politique de confidentialité
          </Link>
          .
        </p>
      </Section>

      <Section title="2. Le service">
        <p>
          L&apos;abonnement ouvre le service déjà en place sur {LEGAL.website}. Le Restaurant peut :
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            publier sa carte : catégories, plats, descriptions, prix TTC, allergènes, photos et
            plats en rupture ;
          </li>
          <li>
            afficher cette carte en français, et en anglais, espagnol ou allemand lorsqu&apos;il a
            saisi ces traductions ; sinon, le français s&apos;affiche ;
          </li>
          <li>importer sa carte depuis un fichier CSV ;</li>
          <li>
            poser un QR code par table : le client commande dans le navigateur de son téléphone,
            sans application à installer ;
          </li>
          <li>
            recevoir les commandes sur un écran cuisine, le client suivant l&apos;avancement de la
            sienne ;
          </li>
          <li>exporter ses commandes en CSV.</li>
        </ul>
        <p>
          Le paiement en ligne est facultatif. S&apos;il est activé, le client paie par Stripe sur
          le compte Stripe du Restaurant, qui conserve les sommes. {BRAND_NAME} ne les détient pas
          et ne prélève pas de commission sur les commandes. Les frais de Stripe restent à la
          charge du Restaurant, selon la grille de Stripe. Le Restaurant peut alors proposer un
          pourboire, et le client peut régler toute l&apos;addition, certains articles, ou une
          part égale. Sans paiement en ligne, la commande part en cuisine et le client règle en
          salle.
        </p>
        <p>
          Si le client laisse une adresse email, il peut recevoir un reçu de sa commande.{" "}
          {BRAND_NAME} transmet la commande et, le cas échéant, le paiement : il n&apos;est pas le
          vendeur des plats. Le contrat de vente est entre le client et le Restaurant.
        </p>
      </Section>

      <Section title="3. Prix">
        <p>
          L&apos;abonnement {ANNOUNCED_PLAN.label} coûte {priceHt}. La TVA au taux de {vatPercent}{" "}
          % s&apos;ajoute, soit {priceTtc} par mois.
          La formule Premium coûte {formatPublicPrice(PREMIUM_PLAN.priceCents)}. Elle inclut
          les fonctions Standard et les analyses de ventes. La connexion à Square
          n&apos;est pas disponible à ce jour.
        </p>
        <p>
          Ce prix paie le logiciel. Il n&apos;est pas retenu sur les paiements des clients. Aucun
          autre frais d&apos;abonnement n&apos;est facturé. L&apos;inscription et l&apos;essai ne
          demandent pas de carte bancaire et ne prélèvent rien.
        </p>
      </Section>

      <Section title="4. Essai">
        <p>
          L&apos;inscription ouvre un essai de {TRIAL_PERIOD_DAYS} jours, sans carte bancaire,
          avec les analyses Premium. Après l’essai, ces analyses nécessitent un abonnement Premium. À la fin de cet essai, les nouvelles commandes en
          ligne sont mises en pause tant que le Restaurant n&apos;a pas souscrit l&apos;abonnement.
        </p>
        <p>
          Aucun montant n&apos;est prélevé sans cette souscription. S&apos;abonner pendant
          l&apos;essai conserve les jours restants : le premier prélèvement a lieu à la fin de
          l&apos;essai. Une fois l&apos;essai terminé, le prélèvement a lieu le jour de la
          souscription. S&apos;il reste moins de 48 heures d&apos;essai au moment de la
          souscription, cette date est repoussée au minimum accepté par Stripe, un peu plus de 48
          heures, pour ne pas perdre les heures restantes. Un moyen de paiement est enregistré au
          moment de la souscription, afin que ce premier prélèvement puisse avoir lieu.
        </p>
      </Section>

      <Section title="5. Paiement">
        <p>
          Le Restaurant paie l&apos;abonnement par carte bancaire, via Stripe, depuis la page
          Abonnement. La TVA de {vatPercent} % est ajoutée au prix hors taxe. L&apos;abonnement est
          mensuel et se renouvelle tacitement, au même prix, jusqu&apos;à résiliation.
        </p>
        <p>
          Les factures, qui indiquent le prix hors taxe, la TVA et le montant TTC, se consultent
          dans le portail client Stripe, ouvert depuis la page Abonnement. Le Restaurant y met
          aussi à jour sa carte.
        </p>
      </Section>

      <Section title="6. Résiliation">
        <p>
          Le Restaurant résilie à tout moment depuis ce portail, sans écrire au support. La
          résiliation prend effet à la fin de la période mensuelle en cours. Cette période reste
          due : elle n&apos;est pas remboursée. Le service reste ouvert jusqu&apos;à cette date.
          Ensuite, les nouvelles commandes en ligne sont mises en pause. Le menu, les données et
          les réglages sont conservés.
        </p>
        <p>
          Si le Restaurant résilie avant tout prélèvement, pendant l&apos;essai ou avant la fin de
          l&apos;essai conservé à la souscription, aucun montant d&apos;abonnement n&apos;est
          facturé.
        </p>
        <p>
          La suppression du compte est distincte de la résiliation. Elle se demande par email à{" "}
          <ContactEmail />.
        </p>
      </Section>

      <Section title="7. Refus et blocage du service">
        <p>
          Les nouvelles commandes en ligne sont refusées, et le client voit qu&apos;elles sont
          temporairement indisponibles, lorsque :
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            l&apos;essai de {TRIAL_PERIOD_DAYS} jours est terminé et le Restaurant n&apos;a pas
            d&apos;abonnement en cours ;
          </li>
          <li>la résiliation a pris effet ;</li>
          <li>
            un prélèvement a échoué après la fin de l&apos;essai et n&apos;a pas été régularisé
            sous {PAST_DUE_GRACE_DAYS} jours — pendant ces {PAST_DUE_GRACE_DAYS} jours, les
            commandes restent ouvertes ;
          </li>
          <li>l&apos;abonnement est impayé, une fois l&apos;essai terminé.</li>
        </ul>
        <p>
          Pendant l&apos;essai, les commandes restent ouvertes même si un prélèvement a échoué. Le
          Restaurant garde son espace : il peut terminer les commandes déjà en cours, consulter
          son menu, exporter, rembourser une commande déjà payée et gérer l&apos;abonnement. Les
          commandes reprennent dès que l&apos;abonnement est de nouveau ouvert, sans changer les
          QR codes.
        </p>
        <p>
          Nous pouvons suspendre un compte qui ne respecte pas les{" "}
          <Link href="/cgu" className={linkClass}>
            conditions d&apos;utilisation
          </Link>
          , après en avoir averti le Restaurant sauf urgence.
        </p>
      </Section>

      <Section title="8. Responsabilité">
        <p>
          Nous faisons notre possible pour que {BRAND_NAME} soit disponible, sans pouvoir le
          garantir : une maintenance, une panne d&apos;un prestataire ou du réseau peut
          l&apos;interrompre. Le Restaurant conserve un moyen de prendre les commandes en salle.
        </p>
        <p>
          Notre responsabilité ne peut être engagée pour les dommages indirects (perte de chiffre
          d&apos;affaires, de clientèle ou de données), ni pour les contenus publiés par le
          Restaurant (carte, prix, allergènes), ni pour la préparation, la qualité ou la sécurité
          des plats. Toute réclamation d&apos;un client sur une commande s&apos;adresse au
          Restaurant.
        </p>
      </Section>

      <Section title="9. Droit de rétractation">
        <p>
          L&apos;abonnement est souscrit à distance, en ligne, par un restaurant qui agit pour les
          besoins de son activité professionnelle.
        </p>
        <p>
          L&apos;article L. 221-18 du code de la consommation ouvre un délai de rétractation de
          quatorze jours au consommateur, pour un contrat conclu à distance. L&apos;article
          L. 221-3 étend certaines de ces règles, dont ce délai, aux seuls contrats conclus hors
          établissement entre deux professionnels, et seulement lorsque l&apos;objet du contrat
          n&apos;entre pas dans le champ de l&apos;activité principale du professionnel sollicité
          et que celui-ci emploie au plus cinq salariés.
        </p>
        <p>
          La souscription sur {LEGAL.website} n&apos;est pas un contrat hors établissement : le
          Restaurant la conclut lui-même, à distance, depuis son espace. L&apos;article L. 221-3
          ne s&apos;applique donc pas à cet abonnement, et le délai de rétractation de
          l&apos;article L. 221-18 non plus.
        </p>
        <p>
          Les {TRIAL_PERIOD_DAYS} jours qui suivent l&apos;inscription sont un essai commercial du
          logiciel. Ce n&apos;est pas ce délai légal. Pendant l&apos;essai, rien n&apos;est prélevé
          tant que le Restaurant ne s&apos;abonne pas. Une fois un mois facturé, la période en
          cours n&apos;est pas remboursée, comme indiqué à l&apos;article 6.
        </p>
      </Section>

      <Section title="10. Modification des conditions">
        <p>
          Nous pouvons faire évoluer ces conditions. Toute modification importante est annoncée
          aux Restaurants par email au moins 30 jours avant son entrée en vigueur.
        </p>
      </Section>

      <Section title="11. Droit applicable">
        <p>
          Les présentes conditions sont soumises au droit français. En cas de litige, une solution
          amiable est recherchée en priorité, en écrivant à <ContactEmail />. À défaut, entre
          professionnels, sont compétents les tribunaux du siège de l&apos;éditeur. Ce siège
          figurera dans les{" "}
          <Link href="/mentions-legales" className={linkClass}>
            mentions légales
          </Link>{" "}
          dès l&apos;immatriculation de la société.
        </p>
      </Section>
    </LegalPage>
  );
}
