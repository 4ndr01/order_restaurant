import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const pourboire = definePost({
  slug: "pourboire-paiement-a-table",
  title: "Pourboire et paiement à table",
  description:
    "Le pourboire en ligne est désactivé tant que le restaurant ne l'ouvre pas. Ensuite : 0 %, 5 %, 10 %, 15 % ou un montant libre, versé sur son compte Stripe.",
  intro: `Le pourboire et le paiement de l'addition ne sont pas la même chose, même s'ils se croisent à la fin du repas. Le client peut vouloir laisser quelque chose pour le service. Il peut aussi vouloir simplement payer ce qu'il a mangé. ${BRAND_NAME} sépare les deux. Le pourboire en ligne est désactivé tant que le restaurant ne l'active pas dans ses réglages de paiement. Cet article décrit ce qui s'affiche alors, ce qui reste en salle, et le partage de l'addition. Il ne décrit pas le régime social ou fiscal du pourboire : ce n'est pas son sujet, et ces règles ne se résument pas ici.`,
  sections: [
    {
      id: "desactive",
      title: "Désactivé, tant que la salle ne l'ouvre pas",
      paragraphs: [
        "À l'ouverture du compte, le parcours ne propose pas de pourboire. Le client paie le total de sa commande, ou sa part de l'addition, et rien d'autre. Aucun pourcentage n'est suggéré. Aucun montant libre n'est demandé. Une équipe qui encaisse déjà le pourboire en espèces ou sur le terminal de la salle ne voit donc rien changer le jour où elle active seulement le paiement en ligne.",
        "Le restaurateur ouvre le pourboire dans ses réglages de paiement, pas dans l'abonnement. Ce n'est pas une option payante. Tant que ce réglage est fermé, la page ne le propose pas. Le refermer retire la proposition des prochains paiements. Les QR codes ne changent pas.",
        `L'abonnement, ${PRICE} après ${TRIAL_DAYS} jours d'essai, est une facture à part. ${BRAND_NAME} n'ajoute pas de commission au ticket, pourboire compris ou non.`,
      ],
      links: [{ href: "/paiement-a-table", label: "Le paiement à table" }],
    },
    {
      id: "choix",
      title: "0 %, 5 %, 10 %, 15 %, ou un montant libre",
      paragraphs: [
        "Quand le pourboire est activé, le client le choisit avant d'ouvrir la page Stripe. Les paliers sont 0 %, 5 %, 10 % et 15 %. Il peut aussi saisir un montant libre. Zéro pour cent est un choix explicite : le client paie alors le repas sans ajouter de pourboire, sans avoir à chercher comment refuser une case déjà cochée.",
        "Le pourboire s'ajoute au montant encaissé. Il est versé sur le compte Stripe du restaurant, avec le paiement, sans commission de la plateforme. Il reste inscrit à part sur la commande, dans l'écran du restaurant et dans l'export. Ce n'est pas une ligne noyée dans le prix des plats.",
        "Sans paiement en ligne, cette étape n'existe pas. Le bouton envoie la commande et le client règle en salle. Le pourboire, s'il y en a un, se décide au comptoir ou sur le terminal, en dehors du logiciel. Les codes sont les mêmes dans les deux cas.",
      ],
    },
    {
      id: "salle",
      title: "Ce qui continue en dehors du téléphone",
      paragraphs: [
        "Un pourboire en espèces, une cagnotte au comptoir, ou le pourboire saisi sur le terminal de la salle quand on encaisse en salle, continuent. Le logiciel ne les enregistre pas, parce qu'ils ne passent pas par lui. L'export ne contient pas une somme laissée en pièces sur la table.",
        "Quand le client paie en ligne, ce ticket ne passe pas par le terminal de la salle. Le pourboire du terminal n'apparaît donc pas sur ce paiement Stripe. Si le restaurant a activé le pourboire dans le logiciel, c'est celui choisi sur le téléphone qui est encaissé. Les deux ne se cumulent pas tout seuls.",
        "Mieux vaut le dire à l'équipe avant le premier service avec Stripe. Une salle qui comptait seulement sur l'écran du terminal ne le retrouvera pas sur les commandes payées dans le parcours, sauf si elle a ouvert le pourboire dans les réglages.",
      ],
    },
    {
      id: "service-compris",
      title: "Le prix de la carte, puis éventuellement un pourboire",
      paragraphs: [
        "En France, le prix indiqué au client s'entend en général service compris. Le logiciel affiche le prix que le restaurant a saisi. Il n'ajoute pas une ligne de service au nom du logiciel, ni un pourcentage caché. Si la carte papier est service compris, la carte en ligne doit l'être aussi, parce que ce sont les mêmes prix, tapés par la salle.",
        "Le pourboire activé n'est pas cette ligne de service. C'est un choix du client, après le total des plats, et il peut rester à zéro. Nous n'entrons pas ici dans la distinction juridique entre un supplément et un pourboire volontaire. Ces questions relèvent des textes et, le cas échéant, d'un conseil.",
        "Un client qui veut payer exactement le menu le peut : 0 %, ou le pourboire laissé désactivé par le restaurant. Un client qui veut laisser davantage le fait sur le téléphone si le réglage est ouvert, ou en salle s'il ne l'est pas.",
      ],
      links: [{ href: "/blog/modes-de-paiement-restaurant", label: "Les modes de paiement au restaurant" }],
    },
    {
      id: "partage",
      title: "Partager l'addition, avec ou sans pourboire",
      paragraphs: [
        "Quand le paiement en ligne est activé, l'addition de la table se partage. Chacun paie les articles qu'il sélectionne, ou une part égale du reste. Le reste à payer se met à jour. La table est réglée quand le total l'est, et la cuisine reçoit alors les commandes. Chacun peut aussi envoyer sa propre commande, avec son propre total, depuis le même QR code.",
        "Le pourboire, s'il est activé, se choisit sur le paiement de celui qui paie, pas comme une cagnotte imposée à toute la table. Une personne qui règle sa part peut ajouter un pourboire sur cette part. Une personne qui envoie toute la commande peut l'ajouter sur ce total. Le logiciel ne lit pas une note déjà ouverte sur une autre caisse, et il ne la répartit pas.",
        "Sans paiement en ligne, il n'y a pas cette addition partagée : chaque envoi part en cuisine, et le règlement se fait en salle. Un dessert envoyé plus tard est une nouvelle commande.",
      ],
      links: [{ href: "/commande-a-table-nantes", label: "Un service du soir, et le partage de l'addition" }],
    },
    {
      id: "remboursement",
      title: "Export, frais, remboursement",
      paragraphs: [
        "L'export des commandes, sur un an au plus, reprend les envois, les montants et, quand il y en a un, le pourboire inscrit à part. Il ne reconstitue pas un pourboire laissé en espèces. Les frais de traitement Stripe portent sur le paiement encaissé. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne. C'est une indication : le montant exact est celui de Stripe.",
        "Annuler une commande déjà payée, depuis l'écran cuisine, demande confirmation puis rembourse l'intégralité du montant sur le moyen de paiement utilisé. Il n'y a pas de remboursement partiel. Le statut de la commande passe à annulée.",
        `Activer le paiement en ligne, puis le pourboire, sont deux choix. L'essai de ${TRIAL_DAYS} jours ne demande pas de carte bancaire à l'inscription. Ensuite, ${PRICE}, sans engagement. La question utile, face à un autre outil, reste la même : le téléphone propose-t-il un pourboire, qui le reçoit, et la commande peut-elle partir sans paiement en ligne ?`,
      ],
      links: [
        { href: "/tarif", label: `Le tarif : ${PRICE}` },
        { href: "/alternative-sunday", label: "Comparer à partir de questions précises" },
        { href: "/blog/choisir-solution-commande-a-table", label: "Choisir une solution de commande à table" },
      ],
    },
  ],
});