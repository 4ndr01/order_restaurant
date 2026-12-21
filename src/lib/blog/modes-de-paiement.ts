import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const modesDePaiement = definePost({
  slug: "modes-de-paiement-restaurant",
  title: "Modes de paiement au restaurant",
  description:
    "Espèces, carte en salle ou paiement au moment de la commande : ce que chaque mode change pour la cuisine, et ce que le logiciel encaisse vraiment.",
  intro: `Un client peut régler son repas de plusieurs façons, parfois dans la même salle et le même soir. Les espèces et la carte au comptoir n'ont pas disparu parce qu'un téléphone sait payer. Le terminal apporté à la table non plus. Le paiement au moment de la commande, sur le téléphone, est une possibilité de plus, pas un remplacement obligatoire. Cet article décrit ces modes tels qu'une salle peut les combiner avec ${BRAND_NAME}. Il ne dresse pas un palmarès, et il ne donne pas de part de marché : ces chiffres changent, et nous n'en publions pas.`,
  sections: [
    {
      id: "salle",
      title: "Régler en salle, après ou pendant le repas",
      paragraphs: [
        "Le plus ancien des modes tient encore : le client mange, puis il règle au comptoir ou à la table, en espèces ou par carte, sur l'outil que la salle utilise déjà. Rien, dans une commande passée par QR code, n'oblige à abandonner cela. Tant que le paiement en ligne n'est pas activé, le bouton du menu dit d'envoyer la commande. Elle part en cuisine au statut « Reçue ». Le règlement se fait ensuite comme le restaurant l'a décidé, en dehors du logiciel.",
        "Ce fonctionnement sert une brasserie qui veut seulement éviter de noter à la main, et un café qui encaisse au zinc. Le personnel garde la main sur l'argent. Le logiciel ne voit pas le paiement, ne le rapproche pas d'une caisse, et ne produit pas un ticket de carte bancaire. Il a transmis la commande. Le reste est celui de la salle.",
        `Les codes collés sur les tables ne changent pas le jour où l'on décide d'activer Stripe. On peut donc ouvrir le service en encaissant uniquement en salle, pendant l'essai de ${TRIAL_DAYS} jours ou après, puis brancher le paiement en ligne sans réimprimer. L'inverse est vrai aussi : rien n'oblige à l'activer.`,
      ],
      links: [
        { href: "/paiement-a-table", label: "Le paiement à table, facultatif" },
        { href: "/commande-a-table-qr-code", label: "La commande, avant la question du règlement" },
      ],
    },
    {
      id: "telephone",
      title: "Payer au moment d'envoyer la commande",
      paragraphs: [
        "Quand le paiement en ligne est activé, le bouton change de rôle. Il dit « Payer ». Le client est envoyé sur une page Stripe, et la cuisine ne reçoit la commande qu'une fois le paiement confirmé. Tant que cette confirmation n'est pas là, le plat n'est pas à préparer. Une page de paiement laissée en plan expire au bout de 30 minutes : elle n'entre pas dans les commandes du jour, et elle n'est pas servie. Tant qu'elle n'a pas expiré, la page de la commande permet de rouvrir le paiement.",
        "Le montant de départ est celui des plats, en euros. Si le paiement en ligne est activé, le client peut tout payer, choisir ses articles, ou prendre une part égale du reste. Si le restaurant a ouvert le pourboire, le client ajoute 0 %, 5 %, 10 %, 15 % ou un montant libre : il est encaissé avec le paiement et inscrit à part. Aucune commission de plateforme n'est ajoutée.",
        "Cela change le moment où la salle est payée. Elle n'attend plus la fin du repas pour cette commande-là. En échange, un client qui hésite, qui pose le téléphone, ou dont la carte est refusée, n'a pas lancé la cuisine. La salle doit le savoir avant d'activer l'option : ce n'est pas le même rythme qu'un envoi immédiat suivi d'un règlement au comptoir.",
      ],
      links: [{ href: "/paiement-a-table", label: "paiement à table" }],
    },
    {
      id: "destinataire",
      title: "Qui reçoit l'argent",
      paragraphs: [
        `${BRAND_NAME} ne détient pas les sommes payées par les clients. Quand le paiement en ligne est activé, l'argent va sur le compte Stripe du restaurant, puis vers le compte bancaire que le restaurant a indiqué à Stripe. Le délai de versement est celui de Stripe, pas un délai fixé ici. Le logiciel n'est pas la caisse qui conserve la recette de la soirée.`,
        "Annuler une commande déjà payée rembourse l'intégralité du montant, pas une partie. Il n'y a pas de remboursement au plat près dans ce parcours. Si la salle a besoin de rectifier une note déjà encaissée autrement, par exemple un plat retiré après coup sur une addition de caisse, ce logiciel ne lit pas cette addition et ne la corrige pas.",
        "L'abonnement, lui, est une facture séparée. Il se règle via Stripe Billing sur le compte de la plateforme, pas en prélevant une part de chaque ticket. On le souscrit depuis la page Abonnement, et on le résilie dans le portail Stripe. Rien n'est prélevé tout seul à la fin de l'essai.",
      ],
      links: [{ href: "/tarif", label: `L'abonnement : ${PRICE} après ${TRIAL_DAYS} jours` }],
    },
    {
      id: "frais",
      title: "Frais de carte et abonnement, deux lignes distinctes",
      paragraphs: [
        "Deux coûts ne doivent pas être mélangés. L'abonnement est le prix du logiciel. Les frais de traitement d'une carte, quand le client paie en ligne, sont ceux de Stripe, à la charge du restaurant. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne. Ce chiffre est une indication affichée dans le produit, pas un barème que nous éditons : le montant réel est celui que Stripe applique.",
        `Il n'y a pas de commission de ${BRAND_NAME} ajoutée au ticket, à Paris comme à Rennes ou dans une ville qui n'a pas de page. Le prix annoncé est ${PRICE}, après ${TRIAL_DAYS} jours d'essai ouverts à l'inscription, sans carte bancaire demandée pour créer le compte.`,
        "Les espèces, le terminal de la salle et les autres moyens que le restaurant accepte déjà à son comptoir ne passent pas par cet écran. Le logiciel ne les compte pas, ne les ventile pas, et ne dit pas s'ils sont adaptés à votre caisse. Il s'arrête à la commande, et au paiement Stripe quand vous l'avez branché.",
      ],
    },
    {
      id: "limites",
      title: "Ce que ces modes ne couvrent pas",
      paragraphs: [
        "Chacun peut envoyer sa propre commande depuis le QR code de la table, avec son propre total. Une tournée plus tard est une nouvelle commande. Si le paiement en ligne est activé, l'addition de la table se partage aussi : par articles, ou en parts égales du reste. La cuisine reçoit les commandes quand le total est réglé. Une note déjà ouverte sur une autre caisse n'est ni lue ni répartie.",
        "Le pourboire en ligne est un réglage, pas un mode imposé. Il est désactivé tant que le restaurant ne l'ouvre pas. Un pourboire en espèces, une cagnotte, ou le pourboire saisi sur le terminal de la salle quand on encaisse en salle, continuent en dehors du logiciel.",
        "Les titres-restaurant, les cartes cadeaux et les avoirs de la salle ne sont pas des boutons du parcours. Si le restaurant les accepte, c'est à son comptoir, sur ses propres outils. Le menu en ligne ne les encaisse pas à leur place.",
      ],
      links: [
        { href: "/blog/pourboire-paiement-a-table", label: "Pourboire et paiement à table" },
        { href: "/alternative-sunday", label: "Les questions à poser à un outil de paiement" },
      ],
    },
    {
      id: "choisir",
      title: "Commencer par le mode que la salle connaît",
      paragraphs: [
        "Le bon premier pas est souvent celui qui ne change pas l'encaissement. La carte, les tables, les QR codes et l'écran cuisine fonctionnent sans Stripe. Le client commande, la cuisine prépare, le règlement reste au comptoir. On regarde si ce rythme convient, pendant l'essai, avant d'ajouter un paiement qui retarde l'arrivée en cuisine jusqu'à la confirmation.",
        "Ensuite, la question est simple : voulez-vous que cette commande soit payée avant d'être vue par la cuisine, ou après, en salle ? Les deux réponses sont dans le produit. Elles ne se mélangent pas sur un même bouton. Une salle qui hésite peut lire le détail du paiement, puis décider depuis l'écran Paiements, sans refaire les codes.",
        "La démo permet de suivre une commande sans créer de compte. L'inscription, elle, ouvre un restaurant vide de vos plats mais déjà pourvu d'un menu d'exemple et de six tables. Aucune de ces étapes ne choisit un mode de paiement à votre place.",
      ],
      links: [
        { href: "/demo", label: "Essayer la démo" },
        { href: "/signup", label: `Ouvrir un essai de ${TRIAL_DAYS} jours` },
        { href: "/villes", label: "Le même fonctionnement, ville par ville" },
      ],
    },
  ],
});
