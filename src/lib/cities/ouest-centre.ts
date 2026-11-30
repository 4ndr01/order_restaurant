import { BRAND_NAME, PRICE, TRIAL_DAYS, defineCity } from "./types";

/** Rouen, Caen, Tours, Orléans, Angers. */
export const OUEST_CENTRE = [
  defineCity({
    slug: "rouen",
    name: "Rouen",
    region: "Normandie",
    metaTitle: "Commande à table à Rouen",
    description: `Commande à table à Rouen : Vieux-Marché, rues du centre, terrasse coupée par la pluie. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte.`,
    h1: "La commande à table à Rouen",
    blurb: "Tables du Vieux-Marché, brasseries du centre, terrasse rentrée quand il pleut.",
    intro: `À Rouen, le Vieux-Marché et les rues autour du Gros-Horloge concentrent des brasseries et des plus petites salles. La pluie décide souvent de la terrasse, pas de la carte. ${BRAND_NAME} laisse le client commander depuis la table encore servie, et la cuisine recevoir le détail sans qu'on réimprime les codes. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement en Normandie.`,
    sections: [
      {
        id: "pluie",
        title: "Rentrer la terrasse du Vieux-Marché",
        paragraphs: [
          "Les codes ne dépendent pas du temps. Une table nommée Terrasse peut être renommée Salle quand les chaises rentrent : le QR code déjà posé reste valide, parce qu'il identifie l'emplacement et non le mot. Supprimer la table serait autre chose : l'ancien code ouvrirait le menu sans reconnaître l'emplacement.",
          "Couper les commandes de tout le restaurant se fait sans modifier les horaires, par exemple si la cuisine s'arrête alors que l'averse vide aussi la salle. La rupture retire un plat, pas la terrasse. Ce sont deux gestes différents.",
          "Le client qui n'a pas de code choisit une table dans le panier ou « À emporter / au comptoir ». Le code sur la table évite la question quand le service est déjà chargé.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Poser et tester les QR codes" }],
      },
      {
        id: "carte",
        title: "Cidre, plat, dessert : la carte que vous saisissez",
        paragraphs: [
          "Le logiciel n'impose pas une carte normande. Vous créez les catégories, les prix, les descriptions. Une ligne terminée passe en rupture et disparaît au prochain scan, sur le Vieux-Marché comme dans la salle. Les codes restent.",
          "La description est limitée à 200 caractères. Elle peut préciser un plat, une cuisson, un accompagnement. Les allergènes se cochent parmi les 14 à déclaration obligatoire. Rien n'est coché tout seul. Le restaurant reste responsable de l'exactitude.",
          "Deux adresses, l'une au Vieux-Marché et l'autre rive gauche, sont deux comptes. Chacune a sa carte et ses horaires. Le tarif ne change pas d'une rive à l'autre.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "La carte, sans PDF figé" }],
      },
      {
        id: "horaires",
        title: "Midi, soir, et la carte entre les deux",
        paragraphs: [
          "Les horaires suivent l'heure de Paris, celle de Rouen. Jusqu'à trois créneaux par jour. Un déjeuner et un dîner tiennent ensemble. Un jour vide est fermé. Un créneau qui enjambe minuit couvre le début de la nuit suivante.",
          "Hors créneau, le client lit la carte. Un message indique quand les commandes reprendront. Rien n'est envoyé en cuisine. Cela laisse le menu visible pour le service suivant sans prendre une commande trop tôt.",
          "L'écran des commandes se recharge toutes les 5 secondes et doit rester ouvert. Le son s'active d'un toucher. Un code équipe ouvre cet écran sans ouvrir la carte, les paiements ni l'abonnement.",
        ],
      },
      {
        id: "paiement",
        title: "Régler au comptoir, ou avant que la cuisine ne voie la commande",
        paragraphs: [
          "Sans paiement en ligne, l'envoi part tout de suite et le client règle en salle. Avec Stripe, le bouton dit « Payer » et la cuisine ne reçoit la commande qu'une fois le paiement confirmé, sur le compte du restaurant.",
          `${BRAND_NAME} n'ajoute pas de commission et laisse le pourboire fermé tant qu'il n'est pas activé. Une page de paiement laissée en plan expire au bout de 30 minutes. Annuler une commande déjà payée rembourse l'intégralité du montant.`,
          `L'essai de ${TRIAL_DAYS} jours commence à l'inscription, sans carte bancaire. Ensuite, ${PRICE}. Caen et Paris sont le même produit. Le logiciel ne prend pas les réservations ni les livraisons.`,
        ],
        links: [
          { href: "/paiement-a-table", label: "Le paiement à table" },
          { href: "/commande-a-table-caen", label: "La commande à table à Caen" },
          { href: "/commande-a-table-paris", label: "La commande à table à Paris" },
        ],
      },
    ],
    faq: [
      {
        q: "La pluie oblige-t-elle à changer les QR codes du Vieux-Marché ?",
        a: "Non. Renommer une table ne change pas son code. On réimprime si l'adresse publique du site change, ou si une table déjà posée est supprimée.",
      },
      {
        q: "Peut-on encaisser seulement au comptoir ?",
        a: "Oui. Tant que le paiement en ligne n'est pas activé, le client envoie sa commande et règle en salle. Les codes restent les mêmes si Stripe est branché plus tard.",
      },
      {
        q: "Le mardi et le samedi peuvent-ils différer ?",
        a: "Oui. Chaque jour a jusqu'à trois créneaux, à l'heure de Paris. Un jour sans créneau est fermé.",
      },
      {
        q: "Y a-t-il un tarif pour la Seine-Maritime ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Personne ne se déplace à Rouen.`,
      },
    ],
  }),
  defineCity({
    slug: "caen",
    name: "Caen",
    region: "Normandie",
    metaTitle: "Commande à table à Caen",
    description: `Commande à table à Caen : Vaugueux, centre et port. Petite salle, carte à jour, paiement facultatif. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Caen",
    blurb: "Le Vaugueux et ses restaurants, le centre au midi, le port quand la table est dehors.",
    intro: `À Caen, le quartier du Vaugueux concentre des restaurants dans des rues étroites, à deux pas du château et du port. Le midi du centre n'a pas le même pas que le soir dans ces rues. ${BRAND_NAME} prend la commande sur le téléphone du client, pour une équipe qui ne peut pas quitter le passe à chaque table. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    sections: [
      {
        id: "vaugueux",
        title: "Des salles proches, chacune avec son compte",
        paragraphs: [
          "Le Vaugueux aligne plusieurs adresses. Le logiciel n'en réunit aucune. Votre inscription est votre restaurant : votre carte, vos tables, votre écran. L'adresse d'à côté, si elle utilise le même outil, a la sienne. Le tarif de chacune est le tarif annoncé, pas un forfait de rue.",
          "Dans votre salle, nommez les tables comme on les sert déjà : Fenêtre, Cave, Terrasse, Fond. Le nom apparaît chez le client et en cuisine. Le QR code reste valable si le libellé change au moment où la table sort vers la rue.",
          "Il n'y a pas de nombre maximum de tables, et pas de minimum imposé au-delà des six tables d'exemple, que vous renommez ou retirez.",
        ],
      },
      {
        id: "midi",
        title: "Le midi, quand les mêmes personnes servent et envoient",
        paragraphs: [
          "Dans une petite équipe, la personne qui prend la commande est souvent celle qui suit les plats. Le QR code déplace la prise de commande sur le téléphone du client. L'écran cuisine doit rester ouvert : il se recharge toutes les 5 secondes. Ce n'est pas une notification dans une poche.",
          "Un toucher en début de service active le son. Ensuite, une commande nouvelle peut sonner. La cuisine avance le statut, et le client voit les mêmes mots. Un code équipe ouvre seulement cet écran, ce qui sert quand le responsable est au four.",
          "Les horaires suivent l'heure de Paris. Le mardi peut n'ouvrir que le midi, le samedi garder le soir. Jusqu'à trois créneaux par jour. Hors créneau, la carte reste lisible et la commande est refusée.",
        ],
        links: [{ href: "/blog/reduire-attente-restaurant", label: "L'attente pour commander, et ce qui ne change pas" }],
      },
      {
        id: "carte",
        title: "Tripes, poisson, plat du jour : des lignes de votre carte",
        paragraphs: [
          "Rien n'est prérempli avec une spécialité. Vous ajoutez les plats, leur prix, une description d'au plus 200 caractères. Le plat du jour terminé passe en rupture. Le prochain scan, dans le Vaugueux ou au comptoir, ne le montre plus.",
          "Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi. Un plat sans case n'affiche pas d'allergène. Vous restez responsable de cette information, comme sur une ardoise du port.",
          "Les options et la précision libre, jusqu'à 300 caractères, arrivent sur l'écran avec la commande. Un ticket prévu pour une imprimante de 80 mm peut sortir à la main, ou sur l'appareil où cette option est activée.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Allergènes, prix, ruptures" }],
      },
      {
        id: "paiement",
        title: "Le port, le comptoir, le téléphone",
        paragraphs: [
          "Le paiement en ligne est facultatif. Beaucoup de services du Vaugueux peuvent laisser le client commander et régler en salle. Les codes ne changent pas le jour où Stripe est activé.",
          `Si le paiement est activé, la cuisine ne voit la commande qu'une fois Stripe l'a confirmée. L'argent va sur le compte du restaurant. ${BRAND_NAME} ne le détient pas, n'ajoute pas de commission, et laisse le pourboire fermé tant qu'il n'est pas activé.`,
          `Après ${TRIAL_DAYS} jours d'essai, l'abonnement est de ${PRICE}. Rouen et Rennes décrivent le même outil. Personne n'est envoyé à Caen pour l'installation.`,
        ],
        links: [
          { href: "/paiement-a-table", label: "Payer en ligne ou en salle" },
          { href: "/commande-a-table-rouen", label: "La commande à table à Rouen" },
          { href: "/commande-a-table-rennes", label: "La commande à table à Rennes" },
        ],
      },
    ],
    faq: [
      {
        q: "Les restaurants du Vaugueux sont-ils regroupés dans un même espace ?",
        a: "Non. Chaque restaurant a son compte, sa carte et ses codes. La rue n'est pas un plan de salle.",
      },
      {
        q: "La personne en cuisine peut-elle suivre les commandes sans le mot de passe ?",
        a: "Oui. Un code équipe ouvre seulement l'écran des commandes. Changer ce code déconnecte les appareils qui l'utilisaient.",
      },
      {
        q: "Peut-on retirer le plat du jour sans réimprimer ?",
        a: "Oui. Passez-le en rupture. Le prochain scan ne l'affiche plus. Les QR codes déjà posés ne changent pas.",
      },
      {
        q: "Faut-il habiter Caen pour ouvrir un compte ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Le compte se crée dans le navigateur.`,
      },
    ],
  }),
  defineCity({
    slug: "tours",
    name: "Tours",
    region: "Centre-Val de Loire",
    metaTitle: "Commande à table à Tours",
    description: `Commande à table à Tours : place Plumereau, Halles, groupes qui s'ajoutent. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    h1: "La commande à table à Tours",
    blurb: "La place Plumereau et ses terrasses serrées, les Halles au déjeuner, des envois qui se suivent.",
    intro: `À Tours, la place Plumereau concentre des terrasses où les groupes se succèdent, et les Halles un déjeuner plus court. Une table reprend souvent un verre ou un dessert bien après le premier envoi. ${BRAND_NAME} traite chaque envoi comme une commande, avec le nom de la table, sans carnet de réservation. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    sections: [
      {
        id: "place",
        title: "Plumereau : des tables serrées, des noms nets",
        paragraphs: [
          "Sur une place où les terrasses se touchent, le nom de la table doit être celui que la salle comprend. Place 6, Ruelle, Salle, Comptoir : le client le voit en haut du menu, la cuisine le voit sur le ticket. Le QR code posé sur la table évite qu'une commande parte sur l'emplacement d'à côté.",
          "Le code identifie l'emplacement, pas le libellé. Avancer les tables au printemps et renommer ne fait pas réimprimer. Supprimer une table retire l'identification. Il n'y a pas de nombre maximum.",
          "Un client qui ouvre un lien sans code choisit sa table dans la liste, ou « À emporter / au comptoir ». En plein service sur la place, le code déjà là est le plus simple.",
        ],
      },
      {
        id: "suites",
        title: "Le premier envoi, puis le dessert, puis le verre",
        paragraphs: [
          "Le logiciel ne garde pas une note ouverte qui s'allonge pendant des heures. Le dessert envoyé plus tard est une nouvelle commande, avec son total et le même nom de table. La cuisine les voit arriver l'une après l'autre.",
          "Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales. Chacun paie ce qu'il envoie, si le paiement en ligne est activé. Une addition tenue sur une autre caisse n'est ni lue ni répartie.",
          "Le pourboire en ligne reste fermé tant que le restaurant ne l'active pas. Le total est celui de la commande. Un pourboire laissé sur la place, en espèces ou sur le terminal de la salle, reste en dehors.",
        ],
        links: [{ href: "/blog/pourboire-paiement-a-table", label: "Pourboire et paiement à table" }],
      },
      {
        id: "halles",
        title: "Le déjeuner des Halles, le soir de la place",
        paragraphs: [
          "Si c'est la même salle, les créneaux séparent les services : jusqu'à trois par jour, à l'heure de Paris. Tours est dans ce fuseau. Un jour vide est fermé. Un créneau qui passe minuit couvre le début de la nuit suivante, pour une terrasse qui ferme tard.",
          "Si les Halles et la place sont deux adresses, ce sont deux comptes. Chacun a sa carte. Le plat en rupture de l'un ne retire rien chez l'autre.",
          "Hors créneau, la carte reste lisible. Couper les commandes en plein service se fait sans réécrire les horaires. L'écran se recharge toutes les 5 secondes et doit rester ouvert.",
        ],
      },
      {
        id: "tarif",
        title: "Le tarif ne dépend pas de la place",
        paragraphs: [
          `L'essai de ${TRIAL_DAYS} jours commence à l'inscription, avec un menu d'exemple et six tables. Aucune carte bancaire n'est demandée. Ensuite, ${PRICE}, sans engagement. La résiliation se fait dans le portail Stripe.`,
          `Le paiement des clients est facultatif. ${BRAND_NAME} n'ajoute pas de commission. Si Stripe est activé, les frais de traitement sont ceux de Stripe, et une page abandonnée expire au bout de 30 minutes.`,
          "Orléans et Angers sont le même logiciel. La description d'un plat tient en 200 caractères, et les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-orleans", label: "La commande à table à Orléans" },
          { href: "/commande-a-table-angers", label: "La commande à table à Angers" },
        ],
      },
    ],
    faq: [
      {
        q: "Le logiciel gère-t-il la file d'attente de la place Plumereau ?",
        a: "Non. Il n'y a pas de réservation ni de file. Le client commande une fois assis, en scannant le code de sa table. Les places se gèrent comme la salle les gère déjà.",
      },
      {
        q: "Un groupe peut-il ajouter un dessert plus tard ?",
        a: "Oui. Cet envoi est une nouvelle commande, avec son total et le nom de la table. Il n'est pas fusionné avec le précédent.",
      },
      {
        q: "Deux terrasses à deux adresses partagent-elles les codes ?",
        a: "Non. Chaque adresse est un compte. Les tables d'une même salle partagent la même carte, pas celles d'une autre adresse.",
      },
      {
        q: "Faut-il être à Tours pour s'inscrire ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription et sans déplacement.`,
      },
    ],
  }),
  defineCity({
    slug: "orleans",
    name: "Orléans",
    region: "Centre-Val de Loire",
    metaTitle: "Commande à table à Orléans",
    description: `Commande à table à Orléans : rue de Bourgogne le soir, place du Martroi au déjeuner. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Orléans",
    blurb: "Le déjeuner de la place du Martroi, le soir de la rue de Bourgogne.",
    intro: `À Orléans, la place du Martroi et la rue de Bourgogne ne font pas le même service. Le midi, les tables du centre tournent sur un créneau. Le soir, la rue garde des tablées plus longues. ${BRAND_NAME} fait partir la commande du téléphone vers la cuisine, sans application à installer. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans personne envoyée sur place.`,
    sections: [
      {
        id: "rue",
        title: "La rue de Bourgogne, table après table",
        paragraphs: [
          "Nommez les emplacements avec les mots déjà utilisés en salle : Bourgogne 3, Cour, Salle, Comptoir. Ce nom est celui que le client et la cuisine lisent. Le QR code ne change pas si vous ajustez le libellé.",
          "Chaque envoi est une commande. Un verre repris plus tard n'allonge pas une note commune : c'est un nouvel envoi, avec son total. Si le paiement en ligne est activé, l'addition de la table se partage par articles ou en parts égales.",
          "Le client sans code choisit sa table ou le comptoir. Dans une rue animée, le code posé sur la table évite de crier un numéro.",
        ],
        links: [{ href: "/commande-a-table-qr-code", label: "Comment la commande arrive en cuisine" }],
      },
      {
        id: "martroi",
        title: "Le déjeuner du Martroi",
        paragraphs: [
          "Jusqu'à trois créneaux par jour, à l'heure de Paris. Un service du midi plus court et un dîner de la rue tiennent sur la même adresse. Un jour sans créneau est fermé. Deux adresses, la place et une autre rue, sont deux comptes.",
          "Hors créneau, la carte reste lisible. Les boutons pour commander ne s'affichent pas. Couper en fin de service, avant l'heure prévue, se fait à la main.",
          "Le plat du jour passé en rupture disparaît au prochain scan. Le prix modifié est celui du scan suivant. La description tient en 200 caractères. On ne réimprime pas pour cela.",
        ],
      },
      {
        id: "allergenes",
        title: "Ce que le client lit avant d'envoyer",
        paragraphs: [
          "Le nom, le prix, la description, la photo s'il y en a une, et les allergènes cochés. La liste proposée est celle des 14 à déclaration obligatoire. Une case non cochée n'affiche rien. Le restaurant reste responsable, comme pour une carte papier de la rue de Bourgogne.",
          "Le logiciel ne rédige pas les plats et ne traduit pas la carte. Un visiteur lit ce que la salle a écrit, dans la limite de 200 caractères.",
          "Une précision pour la cuisine, 300 caractères au plus, est reprise sur l'écran. Les options sont celles que vous avez créées.",
        ],
        links: [{ href: "/blog/menu-digital-allergenes", label: "Menu digital et allergènes" }],
      },
      {
        id: "tarif",
        title: "Inscription sans carte, paiement des clients en option",
        paragraphs: [
          `L'essai de ${TRIAL_DAYS} jours démarre à la création du restaurant. Rien n'est prélevé tant que vous ne souscrivez pas. Ensuite, ${PRICE}, sans engagement.`,
          `Sans Stripe, la commande part tout de suite et le règlement se fait en salle. Avec Stripe, elle n'arrive qu'une fois payée, sur le compte du restaurant. ${BRAND_NAME} n'ajoute pas de commission et ne détient pas les sommes.`,
          "Tours et Paris utilisent le même abonnement. L'écran cuisine se recharge toutes les 5 secondes. Le son attend un toucher. Un code équipe n'ouvre que l'écran des commandes.",
        ],
        links: [
          { href: "/tarif", label: `Lire le tarif : ${PRICE}` },
          { href: "/commande-a-table-tours", label: "La commande à table à Tours" },
          { href: "/paiement-a-table", label: "Le paiement à table" },
        ],
      },
    ],
    faq: [
      {
        q: "La place du Martroi et la rue de Bourgogne peuvent-elles partager un menu ?",
        a: "Oui si c'est la même adresse et le même compte. Non si ce sont deux restaurants : chacun a sa carte, ses tables et son abonnement.",
      },
      {
        q: "Peut-on montrer la carte le dimanche sans prendre de commande ?",
        a: "Oui. Laissez le jour sans créneau, ou hors des heures ouvertes. La carte reste lisible et aucune commande ne part.",
      },
      {
        q: "Un changement de prix le midi oblige-t-il à réimprimer ?",
        a: "Non. Le prochain scan affiche le nouveau prix. On réimprime si l'adresse publique change, ou si une table déjà posée est supprimée.",
      },
      {
        q: "Faut-il une adresse à Orléans pour l'essai ?",
        a: `Non. Le compte se crée dans le navigateur, pour un restaurant en France. ${TRIAL_DAYS} jours, puis ${PRICE} si vous souscrivez.`,
      },
    ],
  }),
  defineCity({
    slug: "angers",
    name: "Angers",
    region: "Pays de la Loire",
    metaTitle: "Commande à table à Angers",
    description: `Commande à table à Angers : place du Ralliement, La Doutre, vins au verre et service du midi. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Angers",
    blurb: "Le Ralliement au déjeuner, La Doutre le soir, une carte de vins au verre tenue par la salle.",
    intro: `À Angers, la place du Ralliement concentre un service de centre, souvent chargé le midi, et La Doutre d'autres salles, de l'autre côté de la Maine. Un verre peut repartir longtemps après le plat. ${BRAND_NAME} enregistre chaque envoi à part, et l'affiche en cuisine avec le nom de la table. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "ralliement",
        title: "Le midi du Ralliement, avec une petite équipe",
        paragraphs: [
          "Quand les mêmes personnes tiennent la salle et le passe, le tour des tables pour noter prend le temps qui manque au service. Le client envoie depuis le QR code. L'écran, laissé ouvert, se recharge toutes les 5 secondes. Un toucher active le son. Ce n'est pas une alerte sur un téléphone dans une poche.",
          "Un code équipe ouvre seulement les commandes. La carte, les paiements et l'abonnement restent au responsable. Remplacer le code déconnecte les appareils qui s'en servaient.",
          "Les horaires suivent l'heure de Paris. Un déjeuner et un dîner sont deux créneaux, et un troisième reste disponible. Un jour vide est fermé. Hors créneau, la carte du Ralliement reste lisible.",
        ],
        links: [{ href: "/blog/reduire-attente-restaurant", label: "Ce que la commande à table change à l'attente" }],
      },
      {
        id: "doutre",
        title: "La Doutre n'est pas une table de plus",
        paragraphs: [
          "Une salle place du Ralliement et une salle en Doutre sont deux adresses, donc deux comptes, si ce sont deux restaurants. Chacun a son menu, ses codes, son écran. Le tarif est le même des deux côtés de la Maine.",
          "Dans une même salle, la terrasse et la salle partagent la carte. Nommez-les pour que la cuisine sache où aller. Le QR code survit au changement de nom. Il ne survit pas à la suppression de la table.",
          "Le lien public, sans table présélectionnée, ouvre la même carte. Le client choisit alors son emplacement, ou le comptoir.",
        ],
      },
      {
        id: "verre",
        title: "Le verre suivant est une nouvelle commande",
        paragraphs: [
          "Vous créez les vins au verre comme les autres lignes, avec leur prix. Le client peut les joindre au plat, ou en reprendre un plus tard. Le second envoi a son propre total. Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales.",
          "Le pourboire ne s'ajoute que s'il est activé. Il n'y a pas de commission de plateforme sur le montant. Si le paiement en ligne est activé, Stripe demande le total de cet envoi, sur le compte du restaurant.",
          "Sans paiement en ligne, le bouton envoie et le client règle en salle. Une page de paiement abandonnée, quand Stripe est actif, expire au bout de 30 minutes et n'entre pas en cuisine.",
        ],
        links: [{ href: "/paiement-a-table", label: "Paiement à table, sans commission ajoutée" }],
      },
      {
        id: "carte",
        title: "La carte angevine est la vôtre",
        paragraphs: [
          `Rien n'est imposé. Catégories, plats, prix, photos facultatives. La description tient en 200 caractères. Les allergènes se cochent parmi les 14 à déclaration obligatoire. Le menu d'exemple de l'inscription est à remplacer avant d'imprimer.`,
          `L'essai de ${TRIAL_DAYS} jours ne demande pas de carte bancaire. Ensuite, ${PRICE}. ${BRAND_NAME} ne gère pas les réservations ni les livraisons.`,
          "Nantes et Tours décrivent le même produit pour d'autres salles. Personne n'est envoyé à Angers poser les codes.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-nantes", label: "La commande à table à Nantes" },
          { href: "/commande-a-table-tours", label: "La commande à table à Tours" },
        ],
      },
    ],
    faq: [
      {
        q: "La Doutre et le Ralliement tiennent-ils sur un seul abonnement ?",
        a: `Seulement si c'est un seul restaurant, une seule adresse dans le logiciel. Deux adresses sont deux comptes, chacun à ${PRICE} après son essai de ${TRIAL_DAYS} jours.`,
      },
      {
        q: "Un second verre s'ajoute-t-il à la première note ?",
        a: "Non. C'est une nouvelle commande, avec son total et le nom de la table. Le logiciel ne tient pas une addition ouverte à rallonger.",
      },
      {
        q: "L'équipe du midi peut-elle voir les commandes sans gérer l'abonnement ?",
        a: "Oui. Le code équipe ouvre l'écran des commandes, pas la carte, les paiements ni la page Abonnement.",
      },
      {
        q: "Faut-il habiter Angers ?",
        a: "Non. L'inscription se fait dans le navigateur, pour un restaurant en France. Personne ne se déplace.",
      },
    ],
  }),
];
