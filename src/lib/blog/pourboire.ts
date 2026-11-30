import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const pourboire = definePost({
  slug: "pourboire-paiement-a-table",
  title: "Pourboire et paiement à table",
  description:
    "Le paiement à table demande le total de la commande, sans ligne de pourboire. Ce qui reste en salle, et ce que le logiciel n'enregistre pas.",
  intro: `Le pourboire et le paiement de l'addition ne sont pas la même chose, même s'ils se croisent souvent à la fin du repas. Le client peut vouloir laisser quelque chose pour le service. Il peut aussi vouloir simplement payer ce qu'il a mangé. ${BRAND_NAME} ne mélange pas les deux : la page de paiement demande le total de la commande, et elle ne propose pas de pourboire. Cet article explique ce choix, ce qui continue de se passer en salle, et ce qu'il ne faut pas attendre du logiciel. Il ne décrit pas le régime social ou fiscal du pourboire : ce n'est pas son sujet, et ces règles ne se résument pas ici.`,
  sections: [
    {
      id: "total",
      title: "Le montant demandé est celui de la commande",
      paragraphs: [
        "Quand le paiement en ligne est activé, le client voit le total de ce qu'il envoie : les plats, les quantités, les options, les prix saisis par le restaurant. La page Stripe ne propose pas d'ajouter un pourboire, ni un montant libre, ni un pourcentage. Il n'y a pas de bouton « arrondir » ni de suggestion. Le client paie la commande, ou il n'envoie pas.",
        `Ce total est aussi celui qui part en cuisine une fois le paiement confirmé. Il n'y a pas une somme pour la salle et une somme pour le service à l'intérieur du ticket. ${BRAND_NAME} n'ajoute pas non plus de commission à ce montant. L'abonnement, ${PRICE} après ${TRIAL_DAYS} jours d'essai, est une facture à part.`,
        "Sans paiement en ligne, la question ne se pose pas dans le logiciel : le bouton envoie la commande, et le client règle en salle. Le pourboire, s'il y en a un, se décide là où l'on encaisse déjà, pas sur le téléphone.",
      ],
      links: [{ href: "/paiement-a-table", label: "Ce que la page de paiement demande" }],
    },
    {
      id: "salle",
      title: "Le pourboire qui reste en salle",
      paragraphs: [
        "Un pourboire en espèces, une cagnotte au comptoir, ou le pourboire saisi sur le terminal de la salle quand le règlement se fait en salle, continuent en dehors du logiciel. Rien ne les interdit. Rien ne les enregistre non plus. Il n'y a pas d'écran « pourboires du soir », ni d'export qui les isolerait, parce qu'ils ne sont pas saisis.",
        "Quand le paiement en ligne est activé, les commandes payées sur le téléphone ne passent pas par le terminal de la salle. Le pourboire qu'on aurait proposé sur ce terminal n'apparaîtra donc pas sur ce ticket Stripe. Si la salle tient à le proposer, elle le fait autrement : en espèces, de vive voix, par un autre moyen qu'elle organise elle-même. Le produit ne fournit pas ce moyen.",
        "Cela se dit clairement au personnel avant d'activer Stripe. Une équipe qui comptait sur l'écran du terminal pour le pourboire ne le retrouvera pas sur les commandes payées dans le parcours. Mieux vaut le savoir le premier soir, pas à la fin du mois.",
      ],
    },
    {
      id: "service-compris",
      title: "Le prix affiché, sans majoration dans le parcours",
      paragraphs: [
        "En France, le prix indiqué au client s'entend en général service compris. Le logiciel ne modifie pas cette logique : il affiche le prix que le restaurant a saisi, et il le reprend dans le total. Il n'ajoute pas une ligne de service, ni un pourcentage au moment de payer. Si votre carte papier est déjà service compris, la carte en ligne doit l'être aussi, parce que c'est vous qui tapez les prix.",
        "Nous n'entrons pas ici dans le détail de ce qu'un établissement peut ou non ajouter, ni dans la façon dont un pourboire volontaire se distingue d'un supplément. Ces questions relèvent des textes et, le cas échéant, d'un conseil. Le seul point produit est simple : le parcours n'a pas de case pour majorer le ticket au nom du service.",
        "Un client qui veut laisser davantage le fait donc en dehors de la page. Un client qui veut payer exactement le menu le fait sur la page, sans avoir à refuser une suggestion. Les deux attitudes existent. Le logiciel n'en favorise aucune par un bouton.",
      ],
      links: [{ href: "/blog/modes-de-paiement-restaurant", label: "Les modes de paiement, pourboire mis à part" }],
    },
    {
      id: "table",
      title: "Une table, plusieurs commandes, toujours sans pourboire",
      paragraphs: [
        "Une table de quatre n'a pas une note commune à laquelle on ajouterait un pourboire global. Chaque envoi a son total. Chacun peut envoyer le sien depuis le même QR code. Une personne peut aussi tout envoyer si c'est elle qui règle. Dans les deux cas, aucun de ces totaux ne propose un pourboire.",
        "Un dessert envoyé plus tard est une nouvelle commande. S'il est payé en ligne, il est payé pour son montant, sans reprise du ticket précédent et sans ligne supplémentaire. S'il est réglé en salle, le pourboire éventuel se décide en salle, sur cet encaissement-là ou sur un autre, selon ce que la salle pratique. Le logiciel ne relie pas ces gestes.",
        "Il n'y a pas non plus de partage d'une addition en plusieurs cartes avec un pourboire réparti. Cette fonction n'existe pas. Une salle qui en a besoin pour son fonctionnement actuel ne la trouvera pas ici, et cet article ne prétend pas la remplacer.",
      ],
    },
    {
      id: "compta",
      title: "Ce que les exports contiennent",
      paragraphs: [
        "Les commandes du logiciel sont les envois : plats, montants, statuts, et le paiement Stripe quand il a eu lieu. Un export des commandes, sur un an au plus, reprend ces éléments. Il ne reprend pas un pourboire qui n'a pas été demandé. Chercher dans ce fichier la somme laissée en espèces ne donnera rien, parce qu'elle n'y est jamais entrée.",
        "Les frais de traitement Stripe, quand le client paie en ligne, portent sur le montant de la commande. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne. C'est une indication : le montant exact est celui de Stripe. Il n'y a pas une part de pourboire dans ce calcul, faute de pourboire dans le ticket.",
        "Annuler une commande déjà payée rembourse l'intégralité de ce ticket, pas une partie, et donc pas « le repas sans le pourboire » : il n'y avait pas de pourboire à distinguer. Le remboursement suit le montant payé.",
      ],
    },
    {
      id: "decider",
      title: "Décider en connaissance de cause",
      paragraphs: [
        "Activer le paiement en ligne est un choix de rythme : la cuisine ne voit la commande qu'une fois payée, et ce paiement est le total du menu, sans pourboire. Le laisser désactivé garde l'encaissement en salle, avec les habitudes de pourboire que la salle a déjà, et avec l'attente de l'addition que cela implique. Les QR codes sont les mêmes dans les deux cas.",
        `L'essai de ${TRIAL_DAYS} jours permet de commander sans carte bancaire à l'inscription, et sans trancher tout de suite. ${PRICE} ensuite, sans engagement. Rien dans l'abonnement n'active le pourboire, parce que la fonction n'est pas là, ni en option payante ni en option gratuite.`,
        "Les salles qui comparent des outils ont intérêt à poser la question explicitement : le téléphone propose-t-il un pourboire, qui le reçoit, et la commande peut-elle partir sans paiement en ligne ? Les réponses de ce produit sont non, le restaurant via Stripe pour le montant de la commande, et oui. D'autres outils répondent autrement. Leurs conditions leur appartiennent.",
      ],
      links: [
        { href: "/alternative-sunday", label: "Comparer à partir de questions précises" },
        { href: "/tarif", label: `Le tarif, ${PRICE}, sans ligne de pourboire` },
        { href: "/blog/choisir-solution-commande-a-table", label: "Choisir une solution de commande à table" },
        { href: "/commande-a-table-nantes", label: "Un service du soir, pourboire en dehors du logiciel" },
      ],
    },
  ],
});
