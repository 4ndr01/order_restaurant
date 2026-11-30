import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const choisir = definePost({
  slug: "choisir-solution-commande-a-table",
  title: "Choisir une solution de commande à table",
  description:
    "Les questions à poser avant de choisir : qui encaisse, la commande existe-t-elle sans paiement, que voit la cuisine. Ce que ce logiciel répond.",
  intro: `Deux outils peuvent parler de QR code et de paiement à table sans rendre le même service. L'un prend la commande et l'affiche en cuisine. L'autre encaisse une addition déjà saisie ailleurs. Un troisième impose le paiement pour que quoi que ce soit parte. Choisir consiste à écrire ce que la salle fait aujourd'hui, puis à poser les mêmes questions partout. Cet article donne ces questions, et les réponses de ${BRAND_NAME}. Il ne donne pas le tarif ni la liste des fonctions des autres outils : ces éléments leur appartiennent et changent.`,
  sections: [
    {
      id: "besoin",
      title: "Écrire le besoin avant le nom du produit",
      paragraphs: [
        "La première question n'est pas « quel QR code ». C'est : que voulez-vous que le client fasse, une fois assis ? Lire une carte, composer une commande, payer, ou les trois ? Une salle qui veut seulement remplacer les cartes papier n'a pas le même besoin qu'une salle qui veut que la cuisine reçoive le détail sans passage du personnel. Une salle qui veut encaisser plus tôt n'a pas le même besoin qu'une salle qui tient à son terminal.",
        "Notez aussi ce que vous ne voulez pas perdre. Le règlement au comptoir. Le pourboire tel qu'il se fait aujourd'hui. La réservation, si vous en avez une, ailleurs. La caisse déjà en place. Un outil qui ignore ces points, ou qui les remplace sans le dire, se découvre trop tard, au premier samedi.",
        "Le nombre de tables, le fait d'avoir une terrasse, une seconde adresse, un service qui passe minuit : ce sont des contraintes réelles. Elles se vérifient dans le produit, pas dans une promesse générale. Ici, il n'y a pas de quota de tables. Deux adresses sont deux comptes. Un créneau peut passer minuit, à l'heure de Paris.",
      ],
    },
    {
      id: "questions",
      title: "Les questions à poser à chaque outil",
      paragraphs: [
        "Posez-les par écrit, et exigez une réponse sur le produit, pas sur la catégorie. Qui reçoit l'argent du client, et qui le reverse ? Une commission s'ajoute-t-elle au ticket, en plus d'un abonnement ? Le paiement en ligne est-il obligatoire pour que la commande parte en cuisine ? La cuisine voit-elle un écran, ou seulement un paiement déjà encaissé ? Le menu est-il une page tenue par le restaurant, ou un fichier à remplacer à chaque changement ?",
        "Ajoutez les questions de salle. Le client installe-t-il quelque chose ? Peut-on couper les commandes en fin de service sans retirer les codes ? Que se passe-t-il si le client abandonne la page de paiement ? L'addition se partage-t-elle ? Un pourboire est-il proposé ? Les allergènes sont-ils saisis par le restaurant, et qui est responsable de leur exactitude ?",
        "Les réponses courtes suffisent. Une réponse qui renvoie vers un commercial sans dire qui encaisse n'est pas une réponse. Vous pourrez comparer les outils entre eux seulement quand chaque ligne a un oui, un non, ou un prix.",
      ],
      list: [
        "Le navigateur suffit-il, sans application ?",
        "La commande existe-t-elle sans paiement en ligne ?",
        "L'argent transite-t-il par l'éditeur du logiciel ?",
        "Une commission s'ajoute-t-elle au ticket ?",
        "La page de paiement abandonnée part-elle en cuisine ?",
        "Peut-on couper les commandes sans réimprimer ?",
      ],
      links: [{ href: "/alternative-sunday", label: "Ces questions, face à un autre outil" }],
    },
    {
      id: "reponses",
      title: "Ce que ce logiciel répond",
      paragraphs: [
        `Le client n'installe rien. Le QR code ouvre la carte dans le navigateur, avec le nom de la table. Sans paiement en ligne, il envoie et la cuisine reçoit tout de suite. Avec le paiement en ligne, il paie d'abord, sur le compte Stripe du restaurant, et la cuisine ne voit la commande qu'ensuite. ${BRAND_NAME} ne détient pas ces sommes et n'ajoute pas de commission au ticket. L'abonnement est une facture à part : ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
        "Une page de paiement abandonnée expire au bout de 30 minutes et n'est pas servie. On coupe les commandes sans retirer les codes, et sans modifier les horaires. Un plat en rupture disparaît au prochain scan. Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales, et le pourboire se propose seulement si le restaurant l'a ouvert. Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi. Le restaurant reste responsable de cette liste, comme de ses prix.",
        "L'écran cuisine se recharge toutes les 5 secondes et doit rester ouvert. Le son s'active d'un toucher. L'équipe y accède par un code, sans voir la carte, les paiements ni l'abonnement. Les horaires suivent l'heure de Paris, jusqu'à trois créneaux par jour. Hors créneau, la carte reste lisible.",
      ],
      links: [
        { href: "/commande-a-table-qr-code", label: "Le détail de la commande à table" },
        { href: "/paiement-a-table", label: "Le détail du paiement" },
      ],
    },
    {
      id: "pas",
      title: "Ce qu'il ne faut pas lui demander",
      paragraphs: [
        "Il ne gère pas les réservations, les livraisons, ni un plan de salle. Il ne lit pas une note ouverte sur une autre caisse. Il ne traduit pas la carte. Il n'envoie personne poser les codes ni former la salle sur place. Le partage d'addition et le pourboire existent seulement avec le paiement en ligne, et le pourboire reste fermé tant que le restaurant ne l'active pas. Si les réservations sont le cœur du besoin, ce produit ne les couvre pas.",
        "Il ne donne pas non plus de chiffre sur « le temps gagné » ou « le ticket moyen ». Ces mesures dépendent de la salle. Un article peut expliquer quels délais le parcours peut toucher, l'attente pour noter et l'attente de l'addition, sans les convertir en pourcentage. Méfiez-vous d'un outil qui annonce un gain précis sans montrer sur quelles données.",
        "Deux restaurants, même dans la même rue, sont deux comptes. Il n'y a pas de tableau qui piloterait plusieurs adresses. Le tarif se répète pour chacune. C'est un point à connaître avant d'imaginer un seul abonnement pour un petit groupe.",
      ],
      links: [{ href: "/blog/reduire-attente-restaurant", label: "Ce que l'attente veut dire ici" }],
    },
    {
      id: "verifier",
      title: "Vérifier avec la démo et avec l'essai",
      paragraphs: [
        "Une démo montre le parcours sans créer de compte : la carte, l'envoi, l'écran. Elle ne montre pas votre Stripe, ni vos plats. Elle suffit à voir si la cuisine reçoit bien une commande composée par le client, et si les mots du statut sont ceux que vous accepteriez en service.",
        `L'essai de ${TRIAL_DAYS} jours ouvre un vrai restaurant dans le logiciel, avec un menu d'exemple et six tables à remplacer. Aucune carte bancaire n'est demandée. Rien n'est prélevé tant que vous ne souscrivez pas vous-même. C'est le moment de poser vos codes, de faire commander quelqu'un de l'équipe, et de décider si le paiement en ligne vous sert. La résiliation, plus tard, se fait dans le portail Stripe.`,
        "Pendant l'essai, relisez les questions du début. Si une réponse ne tient pas une fois les plats saisis, elle ne tiendra pas un samedi. Mieux vaut s'arrêter là que de découvrir la limite devant des clients.",
      ],
      links: [
        { href: "/demo", label: "Ouvrir la démo" },
        { href: "/signup", label: `Créer l'essai de ${TRIAL_DAYS} jours` },
      ],
    },
    {
      id: "prix",
      title: "Lire le prix entier, pas seulement le mois",
      paragraphs: [
        `Le prix annoncé est ${PRICE}. Il inclut la carte, les photos, les allergènes, les options, les QR codes sans quota de tables, l'écran cuisine, les tickets, les horaires, l'accès équipe, le suivi du client et l'export des commandes. Il n'y a pas d'option payante pour débloquer l'écran ou les codes. Les frais de carte, si vous activez Stripe, sont en plus, à la charge du restaurant, selon Stripe. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne : le montant exact n'est pas le nôtre.`,
        "Demandez la même addition aux autres outils : abonnement, commission éventuelle sur le ticket, frais de paiement, engagement, ce qui est coupé si l'on ne paie pas le palier supérieur. Un mois bon marché avec une commission sur chaque addition n'est pas le même contrat qu'un mois fixe sans commission. Nous ne calculons pas cette comparaison à votre place, parce que les tarifs des autres ne sont pas les nôtres.",
        "Le fonctionnement est le même à Rennes, à Paris, à Marseille et dans une ville qui n'a pas de page. La page d'une ville décrit un rythme de salle. Elle ne change pas le contrat. Le blog détaille le paiement, le pourboire, les allergènes et l'attente, pour que le choix se fasse sur des faits de produit.",
      ],
      links: [
        { href: "/tarif", label: `Lire le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
        { href: "/villes", label: "Toutes les villes" },
        { href: "/blog/modes-de-paiement-restaurant", label: "Modes de paiement au restaurant" },
        { href: "/blog/pourboire-paiement-a-table", label: "Pourboire et paiement à table" },
        { href: "/blog/menu-digital-allergenes", label: "Menu digital et allergènes" },
      ],
    },
  ],
});
