import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const commandeQrCode = definePost({
  slug: "commande-a-table-qr-code",
  title: "Commande à table par QR code : le guide",
  description:
    "Guide pour ouvrir la commande à table : carte, QR code par emplacement, écran cuisine, horaires et paiement facultatif. Sans application à installer.",
  intro: `La commande à table par QR code tient en une phrase : le client scanne le code de sa table, lit la carte dans son navigateur, envoie, et la cuisine voit la commande sur un écran laissé ouvert. Il n'y a pas d'application à télécharger, ni de compte client. Ce guide reprend le parcours dans l'ordre où une salle le prépare, avec ce que ${BRAND_NAME} fait et ce qu'il ne fait pas. Le tarif, ${PRICE} après ${TRIAL_DAYS} jours d'essai, est le même partout en France.`,
  sections: [
    {
      id: "ouvrir",
      title: "Ce que le code ouvre",
      paragraphs: [
        "Le QR code n'est pas un fichier figé collé sur la table. Il ouvre la carte du moment : les catégories, les plats, les prix, les descriptions, les photos s'il y en a, et les allergènes cochés. Le nom de la table est déjà choisi. Le client ajoute des quantités, des options si vous en avez créé, une précision pour la cuisine, puis il envoie.",
        "L'appareil photo du téléphone suffit. Le wifi de la salle n'est pas obligatoire : le client peut utiliser son propre réseau. Rien ne s'installe chez lui, et rien ne s'installe sur une caisse. Le compte du restaurant, le menu et les codes se préparent dans le navigateur.",
        "Un client qui arrive par un lien sans code de table, par exemple un lien que vous auriez donné, choisit sa table dans le panier, ou « À emporter / au comptoir ». Le code posé sur la table évite cette étape. C'est pour cela qu'il y a un code par emplacement, et non un seul code pour toute la salle.",
      ],
      links: [
        { href: "/commande-a-table-qr-code", label: "La page produit de la commande à table" },
        { href: "/guide/qr-code-tables", label: "Poser un QR code sur chaque table" },
      ],
    },
    {
      id: "carte",
      title: "Préparer la carte avant d'imprimer",
      paragraphs: [
        "À l'inscription, le compte n'est pas vide. Quatre catégories d'exemple sont là : Entrées, Plats, Desserts et Boissons, avec quelques plats et des allergènes d'illustration. Elles montrent le rendu. On les renomme, on en ajoute, on en retire, et on remplace les plats avant de mettre un code sous les yeux d'un client.",
        "Chaque plat a un nom, un prix, une description d'au plus 200 caractères, et éventuellement une photo. Les allergènes se cochent parmi les 14 à déclaration obligatoire. Rien ne se coche tout seul. Un plat passé en rupture disparaît de la carte publique jusqu'à ce que vous le remettiez. Le prochain scan voit le changement. On ne réimprime pas pour un prix ou une rupture.",
        "Le restaurant reste responsable des prix, des textes et de la liste d'allergènes, comme sur une ardoise. Le logiciel affiche ce qui a été saisi. Il ne relit pas une recette et il ne traduit pas la carte.",
      ],
      links: [{ href: "/menu-qr-code-restaurant", label: "Tenir le menu QR code" }],
    },
    {
      id: "tables",
      title: "Nommer les tables, tester les codes",
      paragraphs: [
        "Six tables d'exemple sont créées, numérotées de Table 1 à Table 6. Renommez-les avec les mots de la salle : Banquette, Terrasse 2, Comptoir, Mezzanine. Ce nom s'affiche en haut du menu du client et sur la commande que la cuisine reçoit. Il n'y a pas de nombre maximum. Il n'y a pas de plan de salle au-delà de ces noms.",
        "Le QR code identifie la table, pas le libellé. Passer « Table 4 » en « Terrasse 2 » au printemps ne demande pas de réimprimer le code déjà posé. Supprimer une table retire cette identification : l'ancien code ouvre encore le menu, et le client doit choisir une table dans la liste. Mieux vaut retirer le carton en même temps.",
        "Avant le premier service, chaque code se teste sur un téléphone, pas seulement sur l'écran qui a servi à le créer. On vérifie que le bon nom de table apparaît. On réimprime si l'adresse publique du site change, ou si une table déjà en salle a été supprimée. Le guide détaille comment mettre en place un QR restaurant : créer le menu, générer un code par table, tester, imprimer et placer.",
      ],
      links: [
        { href: "/guide/qr-code-tables", label: "Comment mettre en place un QR restaurant" },
      ],
    },
    {
      id: "cuisine",
      title: "Pendant le service, un écran ouvert",
      paragraphs: [
        "Sans paiement en ligne, la commande arrive tout de suite, au statut « Reçue ». L'écran cuisine, sur une tablette ou un ordinateur qui ne se met pas en veille, se recharge toutes les 5 secondes. Ce n'est pas une alerte sur un téléphone rangé dans une poche : la page doit rester affichée. En début de service, un toucher active le son. Le navigateur refuse le carillon tant que ce geste n'a pas eu lieu.",
        "La cuisine fait avancer la commande : en préparation, prête, servie, ou annulée. Le client voit les mêmes mots sur sa page de suivi, rechargée au même rythme. La précision écrite dans le panier, jusqu'à 300 caractères, est reprise sur l'écran. Un ticket prévu pour une imprimante de 80 mm peut sortir à la main, ou automatiquement sur l'appareil où cette option est activée.",
        "L'équipe peut se connecter avec un code, sans le mot de passe du responsable. Cet accès n'ouvre que l'écran cuisine. La carte, les paiements, l'abonnement et le tableau de bord restent sur le compte qui a créé le restaurant. Remplacer le code déconnecte les appareils qui l'utilisaient.",
      ],
    },
    {
      id: "horaires",
      title: "Ouvrir et fermer sans retirer les codes",
      paragraphs: [
        "Les horaires suivent l'heure de Paris, changements d'heure compris. Chaque jour accepte jusqu'à trois créneaux. Un déjeuner et un dîner tiennent sur la même journée. Un jour laissé vide est fermé. Un créneau dont la fin est avant le début passe minuit : 18h à 2h couvre aussi le début de la nuit suivante.",
        "Hors créneau, le client peut encore lire la carte. Un message indique que le restaurant est fermé et à quelle heure les commandes reprendront. Rien n'est envoyé en cuisine. Un bouton séparé coupe les commandes tout de suite, sans modifier les horaires : fin de service anticipée, ou cuisine qui ne prend plus. Rouvrir se fait du même écran.",
        "La carte et les horaires sont deux réglages. Un plat en rupture ne ferme pas la salle. Une salle fermée ne retire pas les plats. Les codes restent en place dans les deux cas.",
      ],
    },
    {
      id: "paiement",
      title: "Le paiement, seulement si vous l'activez",
      paragraphs: [
        `La commande à table fonctionne sans encaissement en ligne. C'est même le point de départ. L'essai de ${TRIAL_DAYS} jours commence à la création du restaurant, sans carte bancaire. Rien n'est prélevé tant que vous ne souscrivez pas. Ensuite, l'abonnement est de ${PRICE}, sans engagement : la résiliation se fait dans le portail Stripe, depuis la page Abonnement.`,
        `Si le paiement en ligne est activé, le client paie avant que la cuisine ne voie la commande, sur le compte Stripe du restaurant. L'addition de la table se partage par articles ou en parts égales. Le pourboire, s'il est activé dans les réglages, s'ajoute à ce paiement. ${BRAND_NAME} n'ajoute pas de commission et ne détient pas les sommes. Une page de paiement abandonnée expire au bout de 30 minutes.`,
        "Le logiciel ne gère pas les réservations, les livraisons, ni le plan de salle. Une commande est un envoi, avec un total. Le client peut en envoyer une autre plus tard, depuis la même table. Ce guide vaut pour une salle de Rennes, de Lyon ou d'une ville qui n'a pas encore de page : le produit ne change pas selon l'adresse.",
      ],
      links: [
        { href: "/paiement-a-table", label: "Activer ou non le paiement à table" },
        { href: "/tarif", label: `Le détail du tarif, ${PRICE}` },
        { href: "/demo", label: "Voir le parcours dans la démo" },
        { href: "/villes", label: "Les pages villes" },
      ],
    },
  ],
});
