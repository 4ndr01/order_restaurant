import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactEmail, Section } from "@/components/LegalPage";
import { BRAND_NAME } from "@/lib/brand";
import { DATABASE, HOST, LEGAL, PUBLISHER_PENDING, knownLegal } from "@/lib/legal";
import { DEMO_ORDER_TTL_HOURS } from "@/lib/demo";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Accord de sous-traitance",
  description: `Accord article 28 pour les données des clients traités par ${BRAND_NAME} pour le compte des restaurants : commandes, reçus, paiement Stripe, conservation et sous-traitants.`,
  path: "/dpa",
});

const linkClass = "font-semibold text-brand underline";

const PROCESSORS = [
  {
    name: "Neon",
    role: "Hébergement de la base de données : commandes, emails de reçu, paiements enregistrés, carte du restaurant.",
    location: DATABASE.region,
  },
  {
    name: "Render",
    role: "Hébergement de l'application. Les journaux techniques de l'hébergeur peuvent conserver temporairement une adresse IP. Cette adresse n'est pas écrite dans notre base.",
    location: HOST.region,
  },
  {
    name: "Resend",
    role: "Envoi du reçu au client qui a laissé une adresse email. Le message contient le récapitulatif de la commande, la table, la précision cuisine, le pourboire s'il y en a un, et le lien de suivi.",
    location: "États-Unis",
  },
  {
    name: "Stripe",
    role: "Paiement en ligne, seulement si le restaurant l'active. Le client saisit sa carte sur le compte Stripe du restaurant. Nous recevons la confirmation, les identifiants de l'opération et, le cas échéant, l'email indiqué à Stripe. Nous ne stockons pas le numéro de carte. Les sommes sont versées au restaurant.",
    location: "Union européenne et États-Unis",
  },
  {
    name: "Umami",
    role: "Mesure d'audience des pages publiques, y compris les menus, sans cookie. Umami ne reçoit ni le contenu des commandes, ni les emails, ni les paiements. Il reçoit l'adresse de la page vue, le type d'appareil, le pays et le site d'origine. Le restaurant ne voit que des totaux journaliers, sans information sur les personnes.",
    location: "Selon la région du compte Umami",
  },
];

export default function DataProcessingPage() {
  const publisher = knownLegal(LEGAL.companyName);

  return (
    <LegalPage title="Accord de sous-traitance">
      <Section title="1. Parties et application">
        <p>
          Le présent accord s&apos;applique dès sa publication.{" "}
          {publisher ? (
            <>Le sous-traitant est {publisher}. </>
          ) : (
            <>{PUBLISHER_PENDING} </>
          )}
          Contact : <ContactEmail />. Site : {LEGAL.website}.
        </p>
        <p>
          Il encadre le traitement des données personnelles des clients d&apos;un restaurant (« le
          Restaurant »), que {BRAND_NAME} (« le sous-traitant ») effectue pour le compte du
          Restaurant afin de faire fonctionner la commande à table. Le Restaurant est responsable
          de traitement. {BRAND_NAME} est sous-traitant, au sens de l&apos;article 28 du RGPD.
        </p>
        <p>
          Le compte du restaurateur (email, mot de passe, abonnement) n&apos;entre pas dans cet
          accord : pour ces données, {BRAND_NAME} est responsable de traitement. Elles sont
          décrites dans la{" "}
          <Link href="/confidentialite" className={linkClass}>
            politique de confidentialité
          </Link>
          . Les règles d&apos;utilisation du service sont dans les{" "}
          <Link href="/cgu" className={linkClass}>
            conditions d&apos;utilisation
          </Link>
          .
        </p>
        <p>
          Créer un restaurant en cochant l&apos;acceptation sur la page d&apos;inscription vaut
          acceptation du présent accord.
        </p>
      </Section>

      <Section title="2. Objet et instructions">
        <p>
          Le traitement a pour seul objet de fournir le service que le Restaurant configure :
          publier sa carte, recevoir les commandes passées par QR code, les afficher en cuisine,
          et, s&apos;il les active, le paiement en ligne, le pourboire, le partage de
          l&apos;addition et l&apos;envoi d&apos;un reçu par email.
        </p>
        <p>
          Les instructions documentées sont cet accord et l&apos;usage que le Restaurant fait du
          service. Une instruction écrite supplémentaire peut être envoyée à <ContactEmail />.
          Si une instruction nous paraît contraire au RGPD, nous le disons au Restaurant et nous
          ne l&apos;appliquons pas tant qu&apos;elle n&apos;est pas précisée. Nous n&apos;utilisons
          pas les données des clients pour notre propre prospection, et nous ne les vendons pas.
        </p>
      </Section>

      <Section title="3. Données et personnes concernées">
        <p>
          Les personnes concernées sont les clients qui commandent via la carte du Restaurant. Le
          service n&apos;a pas de champ « nom du client ». Les données enregistrées pour une
          commande sont :
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>le contenu de la commande : plats, quantités, options, prix et total ;</li>
          <li>le nom de la table, ou la mention d&apos;une vente à emporter ;</li>
          <li>la précision libre laissée pour la cuisine, 300 caractères au plus ;</li>
          <li>le numéro de commande, le statut, la date et l&apos;heure ;</li>
          <li>le pourboire, si le Restaurant l&apos;a activé ;</li>
          <li>
            le partage de l&apos;addition, s&apos;il est utilisé : règlement du tout, de certains
            articles, ou d&apos;une part égale, avec les montants et les commandes concernées ;
          </li>
          <li>
            l&apos;adresse email, seulement si le client la laisse pour recevoir un reçu, ou si
            Stripe la renvoie après un paiement en ligne ;
          </li>
          <li>
            le statut du paiement et les identifiants Stripe de l&apos;opération. Le numéro de
            carte n&apos;est pas enregistré : il est saisi chez Stripe.
          </li>
        </ul>
        <p>
          L&apos;écran cuisine n&apos;affiche pas l&apos;email du client, et l&apos;export CSV ne
          le contient pas. Le lien de suivi de la commande est une adresse qui contient un
          identifiant aléatoire : toute personne qui a ce lien peut voir le statut de cette
          commande.
        </p>
        <p>
          L&apos;adresse IP du visiteur sert, en mémoire seulement, à limiter les abus (connexions,
          commandes) et à ne compter qu&apos;une fois une même ouverture du menu. Elle n&apos;est
          pas écrite dans la base. Les statistiques montrées au Restaurant sont des totaux par
          jour. Les journaux techniques de l&apos;hébergeur peuvent conserver une adresse IP
          temporairement.
        </p>
      </Section>

      <Section title="4. Durée">
        <p>
          Les commandes et les données qui y sont liées sont conservées tant que le compte du
          Restaurant est ouvert. Il n&apos;y a pas de suppression automatique au bout d&apos;un
          délai. La fermeture du compte se demande par email à <ContactEmail />. Il n&apos;existe
          pas de bouton de suppression dans l&apos;espace restaurant.
        </p>
        <p>
          La démonstration publique est à part : elle n&apos;enregistre pas d&apos;email client, et
          ses commandes sont effacées au bout de {DEMO_ORDER_TTL_HOURS} heures. Elle ne crée pas
          le compte d&apos;un restaurant.
        </p>
      </Section>

      <Section title="5. Confidentialité et sécurité">
        <p>
          Les données d&apos;un restaurant ne sont pas accessibles à un autre. L&apos;espace
          restaurant est identifié par la session du responsable, pas par l&apos;adresse saisie
          dans le navigateur. L&apos;équipe, connectée avec un code, voit la cuisine et peut
          ouvrir ou fermer les commandes. Elle n&apos;accède pas à l&apos;abonnement ni aux
          remboursements. Le code équipe est stocké sous forme d&apos;empreinte, pas en clair.
        </p>
        <p>Les mesures en place sont celles du logiciel, et seulement celles-là :</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            le mot de passe du responsable est stocké sous forme d&apos;empreinte scrypt, jamais
            en clair, et comparé en temps constant ;
          </li>
          <li>
            la session est un cookie httpOnly, limité à 30 jours, marqué sécurisé en production ;
          </li>
          <li>
            les liens de réinitialisation du mot de passe et de confirmation d&apos;email sont
            stockés sous forme d&apos;empreinte. Le lien de réinitialisation expire au bout
            d&apos;une heure et ne sert qu&apos;une fois ;
          </li>
          <li>
            les tentatives de connexion et les envois de commandes sont limités en nombre. Le
            compteur est en mémoire : l&apos;adresse IP n&apos;est pas enregistrée dans la base ;
          </li>
          <li>
            les notifications de paiement Stripe ne sont acceptées que si leur signature est
            vérifiée ;
          </li>
          <li>
            les photos de plats envoyées par le Restaurant sont réenregistrées sans leurs
            métadonnées, dont la position GPS.
          </li>
        </ul>
        <p>
          Les mesures de cet article sont celles du logiciel.
        </p>
      </Section>

      <Section title="6. Sous-traitants ultérieurs">
        <p>
          Pour les données des clients, nous faisons appel aux seuls prestataires suivants. Chacun
          traite ce qui est nécessaire à son rôle :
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
          L&apos;import IA facultatif des cartes est destiné uniquement aux documents de menus fournis par le restaurateur. Il ne transmet pas les commandes, les emails ou les données de paiement des clients à Mistral AI ; le Restaurant ne doit pas joindre de données personnelles de clients.
        </p>
        <p>
          Resend envoie aussi les emails du compte restaurateur (confirmation d&apos;adresse, mot
          de passe oublié, fin d&apos;essai). Ces emails concernent le responsable, dont{" "}
          {BRAND_NAME} est responsable de traitement, et non les clients du Restaurant.
        </p>
        <p>
          Un nouveau sous-traitant amené à traiter des données de clients est annoncé par email au
          Restaurant au moins 30 jours avant. Le Restaurant peut s&apos;y opposer en écrivant à{" "}
          <ContactEmail /> avant cette date. Si le service ne peut pas être fourni sans ce
          sous-traitant, le Restaurant peut demander la fermeture de son compte, dans les
          conditions de l&apos;article 10.
        </p>
      </Section>

      <Section title="7. Transferts hors de l'Union européenne">
        <p>
          L&apos;application est exploitée à {HOST.region}. La base de données est chez{" "}
          {DATABASE.name}, région {DATABASE.region}. Lorsque des données sont transférées hors de
          l&apos;Union européenne (reçus envoyés par Resend, paiement Stripe, mesure d&apos;audience
          Umami), ces transferts sont encadrés par les garanties prévues par le RGPD (cadre de
          protection des données UE–États-Unis ou clauses contractuelles types de la Commission
          européenne), comme indiqué dans la{" "}
          <Link href="/confidentialite" className={linkClass}>
            politique de confidentialité
          </Link>
          .
        </p>
      </Section>

      <Section title="8. Droits des personnes et analyse d'impact">
        <p>
          Une personne peut écrire au Restaurant ou à <ContactEmail /> pour accéder à ses données,
          les rectifier, les faire supprimer, en limiter l&apos;utilisation, s&apos;y opposer ou
          les récupérer. Nous aidons le Restaurant à y répondre. Nous répondons sous un mois. Il
          n&apos;y a pas d&apos;outil en ligne pour exercer ces droits à la place de cet email.
        </p>
        <p>
          Si le Restaurant doit mener une analyse d&apos;impact, nous lui fournissons les
          informations de cet accord et nous répondons à ses questions par email à{" "}
          <ContactEmail />. Nous ne réalisons pas cette analyse à sa place.
        </p>
      </Section>

      <Section title="9. Violation de données">
        <p>
          Si nous apprenons une violation de données de clients, nous écrivons à l&apos;adresse
          email du compte Restaurant, sans retard injustifié, en indiquant ce que nous savons :
          la nature de la violation, les données concernées, les conséquences probables et les
          mesures prises. Il n&apos;y a pas d&apos;espace en ligne dédié aux incidents.
        </p>
      </Section>

      <Section title="10. Fin du contrat, restitution et suppression">
        <p>
          Pendant la vie du compte, le Restaurant peut télécharger ses commandes en CSV, un an au
          plus à la fois. Le fichier contient le numéro, la date, l&apos;heure, la table, le
          statut, le mode de paiement, le détail, le total, le pourboire et la précision cuisine.
          Il ne contient pas l&apos;email du client.
        </p>
        <p>
          À la fermeture du compte, demandée par email à <ContactEmail />, nous supprimons de la
          base le restaurant et les données qui en dépendent : commandes, paiements enregistrés,
          carte, tables et photos. Cette suppression n&apos;est pas un bouton de l&apos;espace
          restaurant. Nous confirmons la demande dans le délai d&apos;un mois prévu pour les
          demandes relatives aux données.
        </p>
      </Section>

      <Section title="11. Informations et audit">
        <p>
          Le Restaurant peut nous demander, par email à <ContactEmail />, les informations
          nécessaires pour montrer que le présent accord est respecté. Nous répondons sous un
          mois. Il n&apos;y a pas d&apos;espace d&apos;audit dans le logiciel, ni de certification
          que nous mettrions à disposition.
        </p>
      </Section>

      <Section title="12. Droit applicable">
        <p>
          Le présent accord est soumis au droit français. En cas de litige, une solution amiable
          est recherchée en priorité, en écrivant à <ContactEmail />. À défaut, entre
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
