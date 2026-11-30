import { BRAND_NAME, PRICE, TRIAL_DAYS, defineCity } from "./types";

/** Bordeaux, Limoges, Montpellier, Nîmes, Perpignan. */
export const SUD_OUEST = [
  defineCity({
    slug: "bordeaux",
    name: "Bordeaux",
    region: "Nouvelle-Aquitaine",
    metaTitle: "Commande à table à Bordeaux",
    description: `Commande à table à Bordeaux : Chartrons, Saint-Pierre, bars à vin et assiettes qui s'ajoutent. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Bordeaux",
    blurb: "Bars à vin des Chartrons et de Saint-Pierre, assiettes successives, terrasses des quais.",
    intro: `À Bordeaux, un bar à vin des Chartrons et une brasserie de Saint-Pierre n'enchaînent pas les commandes de la même façon. L'assiette arrive, puis une autre, puis un verre. Les quais ajoutent la terrasse dès qu'il fait beau. ${BRAND_NAME} enregistre chaque envoi à part et l'affiche en cuisine avec le nom de la table. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "verres",
        title: "Le verre et l'assiette : des envois, pas une note qui gonfle",
        paragraphs: [
          "Le logiciel ne tient pas une ardoise ouverte pendant toute la soirée. Ce que le client envoie a un total, un numéro, le nom de l'emplacement. Une assiette ou un verre plus tard part comme une commande suivante. Le bar ou la cuisine les voit dans l'ordre.",
          "Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales. La personne qui règle pour la table envoie l'ensemble. Sinon, chacun envoie le sien depuis le même QR code. Le pourboire en ligne reste fermé tant que le restaurant ne l'active pas : le montant est celui de la commande.",
          "Sans paiement en ligne, l'envoi part tout de suite et le règlement se fait au comptoir ou à table. Avec Stripe, la cuisine ne voit la commande qu'une fois le paiement confirmé, sur le compte du restaurant.",
        ],
        links: [
          { href: "/commande-a-table-bar-cafe", label: "QR code pour un bar" },
          { href: "/blog/modes-de-paiement-restaurant", label: "Modes de paiement au restaurant" },
        ],
      },
      {
        id: "quartiers",
        title: "Chartrons, Saint-Pierre, quais : des adresses distinctes",
        paragraphs: [
          "Deux adresses ne partagent pas un compte. Un service aux Chartrons et un autre à Saint-Pierre sont deux cartes, deux séries de codes, deux écrans. Le tarif est le même. Dans une même salle, la terrasse des quais et la salle portent des noms d'emplacements, pas deux abonnements.",
          "Le QR code identifie la table. « Quai 2 » peut devenir « Salle 2 » sans réimpression. Supprimer l'emplacement retire l'identification. Il n'y a pas de nombre maximum de tables.",
          "Le client sans code choisit sa table ou « À emporter / au comptoir ». Le code sur la table évite cette étape quand la terrasse est pleine.",
        ],
      },
      {
        id: "horaires",
        title: "Un déjeuner de semaine, un soir qui peut passer minuit",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Bordeaux est dans ce fuseau. Jusqu'à trois créneaux par jour. Un mardi peut n'ouvrir que le midi, un jeudi garder un dîner long. Un créneau dont la fin est avant le début couvre le début de la nuit suivante.",
          "Hors créneau, la carte reste lisible. Rien ne part en cuisine. Couper les commandes à la main sert quand le dernier service s'arrête plus tôt, sans réécrire la semaine.",
          "Une ligne en rupture, le plat ou le verre terminé, disparaît au prochain scan. Les codes des Chartrons ne bougent pas. La description tient en 200 caractères.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Retirer un plat sans réimprimer" }],
      },
      {
        id: "tarif",
        title: "Ni commission sur le verre, ni forfait bordelais",
        paragraphs: [
          `${BRAND_NAME} n'ajoute pas de frais au montant payé. L'abonnement, ${PRICE}, est une facture à part, après ${TRIAL_DAYS} jours d'essai sans carte. Les frais de carte, si le paiement en ligne est activé, sont ceux de Stripe. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne : ce n'est pas un barème du logiciel.`,
          "Une page de paiement abandonnée expire au bout de 30 minutes. Annuler une commande déjà payée rembourse l'intégralité. L'écran cuisine se recharge toutes les 5 secondes et doit rester ouvert.",
          "Le logiciel ne prend pas les réservations ni les livraisons. Toulouse et Limoges décrivent le même outil. L'équipe suit les commandes avec un code, sans voir l'abonnement.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-toulouse", label: "La commande à table à Toulouse" },
          { href: "/commande-a-table-limoges", label: "La commande à table à Limoges" },
        ],
      },
    ],
    faq: [
      {
        q: "Un bar à vin peut-il enchaîner les verres sans ouvrir une note unique ?",
        a: "Oui. Chaque envoi est une commande. Le suivant arrive à part, avec le nom de la table. Chaque envoi suivant reste une commande à part. Si le paiement en ligne est activé, l'addition de la table se partage.",
      },
      {
        q: "Les quais et une cave à une autre adresse partagent-ils les QR codes ?",
        a: "Non. Deux adresses sont deux comptes. La terrasse et la salle d'une même adresse partagent la carte de ce compte.",
      },
      {
        q: "Peut-on fermer après minuit un jeudi et rester fermé le lundi soir ?",
        a: "Oui. Chaque jour a ses créneaux. Un créneau qui enjambe minuit est prévu. Un jour ou un soir sans créneau ne prend pas de commande.",
      },
      {
        q: "Faut-il habiter Bordeaux ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Personne n'est envoyé poser les codes.`,
      },
    ],
  }),
  defineCity({
    slug: "limoges",
    name: "Limoges",
    region: "Nouvelle-Aquitaine",
    metaTitle: "Commande à table à Limoges",
    description: `Commande à table à Limoges : rue de la Boucherie, halles, service du midi avec une petite équipe. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Limoges",
    blurb: "La rue de la Boucherie, le déjeuner des halles, une petite équipe au passe.",
    intro: `À Limoges, la rue de la Boucherie et les abords des halles concentrent des bistrots où le midi compte autant que le soir. L'équipe est souvent courte : la personne qui sert est aussi celle qui suit les plats. ${BRAND_NAME} fait arriver la commande en cuisine sans un passage de plus pour la noter. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "midi",
        title: "Le midi, quand on ne peut pas quitter le passe",
        paragraphs: [
          "Le client scanne le code de sa table et envoie. L'écran, sur une tablette ou un ordinateur qui ne se met pas en veille, se recharge toutes les 5 secondes. En début de service, un toucher active le son. Le navigateur ne carillonne pas avant ce geste.",
          "La cuisine fait avancer la commande : en préparation, prête, servie, ou annulée. Le client voit les mêmes mots. Cela ne cuit pas plus vite. Cela évite d'attendre qu'on vienne écrire la commande, puis qu'on revienne dire qu'elle est prête à apporter.",
          "Un code équipe ouvre cet écran sans le mot de passe du responsable. Utile quand une personne suit le passe et qu'une autre est en salle, rue de la Boucherie.",
        ],
        links: [{ href: "/blog/reduire-attente-restaurant", label: "Réduire l'attente pour commander" }],
      },
      {
        id: "boucherie",
        title: "Nommer la salle comme on la nomme déjà",
        paragraphs: [
          "Cave, Salle, Terrasse, Comptoir : le nom que vous donnez est celui de la commande. Le QR code reste le même si le libellé change. Il y a six tables d'exemple à l'inscription, à renommer. Vous en ajoutez d'autres. Il n'y a pas de maximum.",
          "Une seconde adresse, par exemple près de la place de la Motte et une autre aux halles, est un second compte. Deux cartes, deux séries de codes. Le tarif de chacune est le tarif du logiciel, pas un tarif du quartier.",
          "Le client sans QR code choisit sa table dans le panier. Le code posé évite cette étape.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Imprimer un code par table" }],
      },
      {
        id: "plat",
        title: "Le plat du jour qui s'arrête avant la fin du service",
        paragraphs: [
          "Passez-le en rupture. Le prochain scan ne le montre plus, ni en salle ni sur la terrasse de la même adresse. Le reste de la carte et tous les codes restent. Remettre le plat le fait réapparaître.",
          "La description est limitée à 200 caractères. Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'ajout au panier. Rien ne se coche seul. Vous restez responsable de la liste et des prix.",
          "Les horaires suivent l'heure de Paris. Le mardi peut n'avoir que le midi, le vendredi un soir en plus. Jusqu'à trois créneaux. Hors créneau, la carte se lit et la commande est refusée.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Carte, rupture, allergènes" }],
      },
      {
        id: "tarif",
        title: "Le règlement en salle reste possible",
        paragraphs: [
          `Beaucoup de services du midi encaissent au comptoir. Sans paiement en ligne, c'est le fonctionnement de départ : la commande part, le client règle en salle. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription, couvre déjà ce service.`,
          `Stripe se branche plus tard si vous le décidez, sans réimprimer. ${BRAND_NAME} n'ajoute pas de commission et laisse le pourboire fermé tant qu'il n'est pas activé. Une page abandonnée expire au bout de 30 minutes.`,
          "Bordeaux et Clermont-Ferrand sont le même produit. Le logiciel ne prend pas les réservations. Une commande est un envoi, une fois le client assis ou au comptoir.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Encaisser en salle ou en ligne" },
          { href: "/commande-a-table-bordeaux", label: "La commande à table à Bordeaux" },
          { href: "/tarif", label: `Le tarif : ${PRICE}` },
        ],
      },
    ],
    faq: [
      {
        q: "Une petite salle de la rue de la Boucherie a-t-elle les mêmes fonctions ?",
        a: `Oui. Il n'y a pas de formule selon la taille. ${PRICE} après ${TRIAL_DAYS} jours d'essai : la carte, les QR codes, l'écran cuisine et les horaires sont dans le même abonnement.`,
      },
      {
        q: "Peut-on couper seulement le plat du jour ?",
        a: "Oui, en le passant en rupture. Les autres plats restent. Couper toutes les commandes est un autre bouton, pour la fin de service.",
      },
      {
        q: "Le personnel peut-il suivre l'écran sans accès à Stripe ?",
        a: "Oui. Le code équipe n'ouvre que les commandes. Les paiements et l'abonnement restent sur le compte du responsable.",
      },
      {
        q: "Faut-il venir à Limoges pour l'installation ?",
        a: "Non. Tout se prépare dans le navigateur. Personne n'est envoyé sur place.",
      },
    ],
  }),
  defineCity({
    slug: "montpellier",
    name: "Montpellier",
    region: "Occitanie",
    metaTitle: "Commande à table à Montpellier",
    description: `Commande à table à Montpellier : Écusson, Comédie, terrasses et service du soir. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte.`,
    h1: "La commande à table à Montpellier",
    blurb: "Terrasses de l'Écusson, déjeuner de la Comédie, soir plus long dans les rues du centre.",
    intro: `À Montpellier, l'Écusson vit beaucoup dehors, et la Comédie enchaîne un déjeuner qui n'a pas le calme du soir dans les rues autour. ${BRAND_NAME} fait commander depuis la table, sans application, et laisse couper les envois quand la terrasse rentre. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans personne envoyée sur place.`,
    sections: [
      {
        id: "ecusson",
        title: "La terrasse de l'Écusson, puis la salle",
        paragraphs: [
          "Nommez les tables comme la salle les distingue : Place, Ruelle, Salle, Comptoir. Quand les chaises rentrent, renommer n'oblige pas à réimprimer. Le QR code identifie l'emplacement. Le supprimer, lui, retire cette identification.",
          "Couper toutes les commandes sert si la cuisine s'arrête. Ce n'est pas le geste pour une seule zone : la rupture retire un plat, pas une terrasse. Les codes peuvent rester collés pour le service suivant.",
          "Sur une place bruyante, le code déjà sur la table évite de faire choisir un numéro dans une liste. Sans code, le client choisit quand même, ou « À emporter / au comptoir ».",
        ],
      },
      {
        id: "soir",
        title: "Un soir qui s'étire, un midi plus court",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Jusqu'à trois créneaux par jour. Le déjeuner de la Comédie et le dîner de l'Écusson tiennent ensemble s'il s'agit de la même salle. Un créneau qui passe minuit couvre le début de la nuit suivante.",
          "Deux adresses restent deux comptes. Une salle place de la Comédie et une autre dans l'Écusson ne partagent ni la carte ni les codes, même si la ville est la même.",
          "Hors créneau, la carte se consulte. Un message dit quand les commandes reprendront. Un jour laissé vide est fermé.",
        ],
        links: [{ href: "/commande-a-table-qr-code", label: "Le parcours, de la table à la cuisine" }],
      },
      {
        id: "carte",
        title: "La carte du jour, lisible sur le téléphone",
        paragraphs: [
          "Le code ouvre les plats du moment, pas une image. Un plat en rupture disparaît au prochain scan. Un prix corrigé aussi. La description tient en 200 caractères. Les photos sont facultatives.",
          "Les 14 allergènes à déclaration obligatoire se cochent plat par plat. Le client les voit avant d'envoyer. Vous restez responsable de cette liste. Le logiciel ne devine pas une recette.",
          "L'écran cuisine se recharge toutes les 5 secondes. Il doit rester ouvert. Le son part après un toucher. Un code équipe limite l'accès à cet écran.",
        ],
        links: [{ href: "/blog/menu-digital-allergenes", label: "Allergènes sur le menu" }],
      },
      {
        id: "tarif",
        title: "Le même abonnement qu'à Nîmes ou à Toulouse",
        paragraphs: [
          `Il n'y a pas de tarif de l'Écusson. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Le paiement des clients est facultatif. ${BRAND_NAME} n'ajoute pas de commission et laisse le pourboire fermé tant qu'il n'est pas activé.`,
          "Si Stripe est activé, l'argent va sur le compte du restaurant. Une page abandonnée expire au bout de 30 minutes et n'est pas servie. Annuler une commande payée rembourse l'intégralité.",
          "Le logiciel ne gère pas les réservations ni les livraisons. Nîmes et Toulouse décrivent d'autres salles, avec la même offre.",
        ],
        links: [
          { href: "/tarif", label: `Lire le tarif : ${PRICE}` },
          { href: "/commande-a-table-nimes", label: "La commande à table à Nîmes" },
          { href: "/commande-a-table-toulouse", label: "La commande à table à Toulouse" },
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on laisser les codes en place quand la terrasse de l'Écusson rentre ?",
        a: "Oui. Ranger les tables ne change pas les codes. Réimprimez seulement si vous supprimez une table déjà posée, ou si l'adresse publique du site change.",
      },
      {
        q: "Le midi de la Comédie et le soir peuvent-ils avoir des horaires différents ?",
        a: "Oui. Jusqu'à trois créneaux par jour, à l'heure de Paris. Ils concernent un même restaurant. Une autre adresse est un autre compte.",
      },
      {
        q: "Le paiement sur le téléphone est-il obligatoire ?",
        a: "Non. Sans Stripe, le client envoie et règle en salle. La cuisine reçoit la commande tout de suite.",
      },
      {
        q: "Faut-il habiter Montpellier ?",
        a: `Non. ${TRIAL_DAYS} jours d'essai, puis ${PRICE} si vous souscrivez. Sans déplacement.`,
      },
    ],
  }),
  defineCity({
    slug: "nimes",
    name: "Nîmes",
    region: "Occitanie",
    metaTitle: "Commande à table à Nîmes",
    description: `Commande à table à Nîmes : Écusson, halles, terrasses. Le plat terminé disparaît au prochain scan. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Nîmes",
    blurb: "L'Écusson et les halles : un plat du jour qui s'arrête, des terrasses qui restent servies.",
    intro: `À Nîmes, les halles et les rues de l'Écusson nourrissent des services de midi, puis des terrasses qui restent ouvertes plus longtemps. Le plat du jour, une brandade ou une grillade, peut manquer avant la fin du créneau. ${BRAND_NAME} le retire de la carte sans réimprimer les tables. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    sections: [
      {
        id: "halles",
        title: "Le plat qui s'arrête, la salle qui continue",
        paragraphs: [
          "Passez la ligne en rupture. Le client qui scanne ensuite, aux halles ou dans la salle de la même adresse, ne la voit plus. Les autres plats restent. Les QR codes ne changent pas. Remettre le plat le fait revenir au scan suivant.",
          "Ce n'est pas une fermeture du restaurant. Pour arrêter tous les envois, un bouton coupe les commandes sans modifier les horaires du lendemain. La carte peut encore se lire selon le créneau.",
          "La description, 200 caractères au plus, précise le plat du jour sans tenir une page. Le prix affiché est celui que vous avez saisi. Vous en êtes responsable.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Mettre un plat en rupture" }],
      },
      {
        id: "ecusson",
        title: "L'Écusson : des tables nommées, pas un plan des arènes",
        paragraphs: [
          "Le logiciel ne connaît pas les arènes ni la place. Il connaît Terrasse, Salle, Comptoir, le nom que vous donnez. Ce nom suit la commande jusqu'à la cuisine.",
          "Le QR code reste valide si vous changez le libellé en sortant les tables. Il ne l'est plus comme identification si la table est supprimée. Il n'y a pas de quota de tables.",
          "Deux adresses, l'une aux halles et l'autre dans l'Écusson, sont deux comptes. Chacune a sa carte. Le tarif est le même.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Un code par emplacement" }],
      },
      {
        id: "horaires",
        title: "Midi aux halles, soir dans les rues",
        paragraphs: [
          "Jusqu'à trois créneaux par jour, à l'heure de Paris. Un déjeuner et un dîner suffisent à séparer les services d'une même salle. Un jour vide est fermé. Un créneau qui enjambe minuit est possible.",
          "Hors créneau, la carte de l'Écusson reste consultable. Aucune commande ne part. Cela sert à montrer le menu du soir avant l'heure, sans prendre un envoi trop tôt.",
          "L'écran se recharge toutes les 5 secondes. Le son s'active d'un toucher. Un code équipe n'ouvre que les commandes.",
        ],
      },
      {
        id: "paiement",
        title: "Encaisser comme la salle l'a décidé",
        paragraphs: [
          `Le paiement en ligne n'est pas une condition pour ouvrir. Sans lui, le client commande et règle en salle. ${PRICE} après ${TRIAL_DAYS} jours d'essai couvre ce fonctionnement.`,
          `${BRAND_NAME} n'ajoute pas de commission si Stripe est activé, et laisse le pourboire fermé tant qu'il n'est pas activé. L'argent va sur le compte du restaurant. Une page abandonnée expire au bout de 30 minutes.`,
          "Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi. Montpellier et Aix-en-Provence sont le même logiciel, pour d'autres centres.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Le paiement, facultatif" },
          { href: "/commande-a-table-montpellier", label: "La commande à table à Montpellier" },
          { href: "/commande-a-table-aix-en-provence", label: "La commande à table à Aix-en-Provence" },
        ],
      },
    ],
    faq: [
      {
        q: "Un jour de forte affluence change-t-il le logiciel ?",
        a: "Non. Il n'y a pas de mode événement. Les mêmes codes, les mêmes créneaux et la même carte s'appliquent. Vous pouvez couper les commandes plus tôt, ou passer des plats en rupture.",
      },
      {
        q: "La brandade ou le plat du jour peut-il disparaître sans réimpression ?",
        a: "Oui. La rupture retire la ligne au prochain scan. Les QR codes déjà posés restent ceux des tables.",
      },
      {
        q: "Peut-on avoir des horaires différents le dimanche ?",
        a: "Oui. Chaque jour a ses créneaux, jusqu'à trois, ou aucun s'il est fermé. L'heure est celle de Paris.",
      },
      {
        q: "Y a-t-il un tarif pour le Gard ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Personne ne se déplace à Nîmes.`,
      },
    ],
  }),
  defineCity({
    slug: "perpignan",
    name: "Perpignan",
    region: "Occitanie",
    metaTitle: "Commande à table à Perpignan",
    description: `Commande à table à Perpignan : Castillet, centre, grillades et service du soir. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte.`,
    h1: "La commande à table à Perpignan",
    blurb: "Autour du Castillet, des grillades et un service du soir qui s'étire.",
    intro: `À Perpignan, les tables autour du Castillet et dans les rues du centre vivent souvent tard, avec des grillades et des cartes qui changent selon ce qui reste. ${BRAND_NAME} fait partir la commande du téléphone, et retire de la carte ce qui est terminé, sans réimprimer. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "soir",
        title: "Un soir long, sans second jour pour minuit",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Un créneau dont la fin est avant le début passe minuit : un service ouvert à 19h et fermé à 1h couvre le début de la nuit suivante. Il n'y a pas à créer un lendemain fictif pour ces heures.",
          "Jusqu'à trois créneaux par jour. Le midi peut être plus court, ou absent un jour de fermeture. Hors créneau, la carte reste lisible et les commandes sont refusées, avec l'heure de réouverture.",
          "Couper à la main reste possible si le feu s'arrête avant l'heure. L'écran des commandes se recharge toutes les 5 secondes tant qu'il est ouvert.",
        ],
      },
      {
        id: "grill",
        title: "La grillade qui manque, le reste de la carte qui reste",
        paragraphs: [
          "Vous composez la carte : grillades, accompagnements, desserts, boissons. Une pièce terminée passe en rupture. Le prochain scan, place du Castillet ou en salle, ne la montre plus. Les codes restent sur les tables.",
          "La description tient en 200 caractères. Elle précise une cuisson possible ou un accompagnement, en plus des options que vous avez créées. Une précision du client, jusqu'à 300 caractères, arrive sur l'écran.",
          "Les allergènes se cochent parmi les 14 à déclaration obligatoire. Un plat sans case n'en affiche pas. Le restaurant reste responsable de cette information.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Tenir la carte du soir" }],
      },
      {
        id: "tables",
        title: "Des terrasses proches, des noms qui ne se mélangent pas",
        paragraphs: [
          "Castillet, Ruelle, Salle, Comptoir : le nom évite qu'une commande parte au mauvais endroit quand les tables sont proches. Le QR code posé sur la table présélectionne cet emplacement.",
          "Changer le libellé ne change pas le code. Supprimer la table, si. Deux adresses dans le centre sont deux comptes, deux cartes.",
          "Il n'y a pas de réservation dans le logiciel. Le client commande une fois assis. Les places se gèrent comme la salle les gère déjà.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Tester chaque code" }],
      },
      {
        id: "tarif",
        title: "Le paiement en salle reste le point de départ",
        paragraphs: [
          `Sans Stripe, le bouton envoie la commande et le client règle en salle, au comptoir ou à table. L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Il ne dépend pas de la saison.`,
          `${BRAND_NAME} n'ajoute pas de commission. Si le paiement en ligne est activé, le pourboire reste fermé tant que le restaurant ne l'ouvre pas. L'argent va sur le compte Stripe du restaurant. Une page abandonnée expire au bout de 30 minutes.`,
          "Montpellier et Toulouse sont le même produit. Un code équipe ouvre l'écran cuisine sans ouvrir l'abonnement. Le son s'active d'un toucher en début de service.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Commander sans payer sur le téléphone" },
          { href: "/commande-a-table-montpellier", label: "La commande à table à Montpellier" },
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
        ],
      },
    ],
    faq: [
      {
        q: "Un service qui finit après minuit est-il prévu ?",
        a: "Oui. Un créneau dont l'heure de fin est avant l'heure de début enjambe minuit. Les horaires suivent l'heure de Paris. Hors créneau, la carte reste lisible.",
      },
      {
        q: "Peut-on retirer une grillade en cours de soirée ?",
        a: "Oui, en rupture. Elle disparaît au prochain scan. Les autres lignes et les QR codes ne bougent pas.",
      },
      {
        q: "Le logiciel prend-il les réservations du samedi ?",
        a: "Non. Il n'y a pas de carnet. Le client commande une fois à table, en scannant le code.",
      },
      {
        q: "Faut-il habiter Perpignan pour s'inscrire ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte bancaire et sans déplacement.`,
      },
    ],
  }),
];
