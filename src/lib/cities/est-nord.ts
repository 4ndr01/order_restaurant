import { BRAND_NAME, PRICE, TRIAL_DAYS, defineCity } from "./types";

/** Strasbourg, Lille, Reims, Metz, Nancy. */
export const EST_NORD = [
  defineCity({
    slug: "strasbourg",
    name: "Strasbourg",
    region: "Grand Est",
    metaTitle: "Commande à table à Strasbourg",
    description: `Commande à table à Strasbourg : winstub, tarte flambée, Petite France et Krutenau. Chacun envoie sa commande. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Strasbourg",
    blurb: "Winstubs et tartes flambées, service de la Petite France ou de la Krutenau.",
    intro: `À Strasbourg, un winstub de la Petite France et une salle de la Krutenau ne servent pas au même rythme. La tarte flambée arrive souvent au centre de la table, puis un plat, puis un autre. ${BRAND_NAME} laisse chaque personne envoyer sa commande depuis le QR code. Si le paiement en ligne est activé, l'addition de la table se partage aussi, par articles ou en parts égales. La cuisine voit le nom de l'emplacement. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "partage",
        title: "Une tarte au centre, des commandes séparées",
        paragraphs: [
          "Le logiciel ne sait pas qu'un plat est prévu pour plusieurs. Il enregistre ce que chaque envoi contient, avec un seul total. Si la salle a l'habitude qu'une personne règle pour le groupe, cette personne envoie l'ensemble. Si chacun commande le sien, chacun envoie le sien, depuis le même code de table. Il n'y a pas de troisième voie qui partagerait une addition déjà ouverte ailleurs.",
          "Une commande suivante, un dessert ou un nouveau tour de verres, part comme un nouvel envoi. Le nom de la table, celui que vous avez choisi, est repris à chaque fois. La cuisine n'a pas à deviner de quelle salle de la Petite France vient le ticket.",
          "Le pourboire en ligne s'ajoute au paiement seulement si le restaurant l'a activé. Le total demandé est celui de la commande. Un pourboire laissé en salle, en espèces ou sur le terminal du comptoir, reste en dehors du logiciel.",
        ],
        links: [{ href: "/blog/pourboire-paiement-a-table", label: "Le pourboire, en dehors du parcours" }],
      },
      {
        id: "horaires",
        title: "Un vendredi qui passe minuit, un lundi plus court",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Strasbourg est dans ce fuseau. Jusqu'à trois créneaux par jour : un déjeuner autour de la Grande Île, un dîner, et un troisième si la salle sert en continu. Un créneau dont la fin est avant le début couvre le début de la nuit suivante. Une salle de la Krutenau qui ferme tard le vendredi n'a pas à ouvrir un samedi fantôme pour les deux premières heures.",
          "Un jour sans créneau est fermé. Hors créneau, la carte reste lisible, ce qui sert aussi à qui regarde le menu avant de se déplacer. Les boutons pour commander ne s'affichent pas.",
          "Couper à la main reste possible : fin de service décidée plus tôt, ou cuisine qui ne prend plus de tartes. L'écran se recharge toutes les 5 secondes tant qu'il est ouvert. Le son s'active d'un toucher.",
        ],
      },
      {
        id: "carte",
        title: "La carte du winstub, tenue dans le navigateur",
        paragraphs: [
          "Rien n'est prérempli avec une carte alsacienne. Vous nommez les catégories et les plats, vous fixez les prix, vous cochez les allergènes. Une boisson ou un plat terminé passe en rupture et disparaît au prochain scan, sans retirer les codes des tables.",
          "La description est limitée à 200 caractères. Les 14 allergènes à déclaration obligatoire se cochent un plat à la fois. Un plat sans case n'affiche pas d'allergène. Le restaurant reste responsable de l'exactitude, comme sur l'ardoise.",
          "Deux adresses, l'une dans la Petite France et l'autre à la Krutenau ou au Neudorf, sont deux comptes. Le tarif ne change pas. Chacune a son menu et ses QR codes.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "La carte en ligne du restaurant" }],
      },
      {
        id: "essai",
        title: "S'inscrire sans attendre une visite",
        paragraphs: [
          `L'essai de ${TRIAL_DAYS} jours commence à la création du restaurant. Six tables et un menu d'exemple sont déjà là, à remplacer. Aucune carte bancaire n'est demandée. Rien n'est prélevé tant que vous ne souscrivez pas. Ensuite, ${PRICE}, sans engagement.`,
          `Le paiement des clients est facultatif. Sans lui, la commande part au statut « Reçue » et le règlement se fait en salle. Avec Stripe, la cuisine ne voit la commande qu'une fois le paiement confirmé. ${BRAND_NAME} n'ajoute pas de commission et ne conserve pas l'argent.`,
          "Nancy et Metz décrivent le même logiciel pour d'autres salles du Grand Est. Personne n'est envoyé poser les codes.",
        ],
        links: [
          { href: "/commande-a-table-nancy", label: "La commande à table à Nancy" },
          { href: "/commande-a-table-metz", label: "La commande à table à Metz" },
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
        ],
      },
    ],
    faq: [
      {
        q: "Le logiciel sait-il partager une tarte flambée entre les convives ?",
        a: "Non. Il enregistre des commandes, chacune avec un total. La personne qui invite peut tout envoyer d'un coup. Sinon, chacun envoie la sienne depuis le QR code de la table.",
      },
      {
        q: "Un service qui dépasse minuit est-il prévu ?",
        a: "Oui, si le créneau a une heure de fin antérieure à l'heure de début. 18h à 1h couvre aussi le début de la nuit suivante. Les horaires sont ceux de Paris.",
      },
      {
        q: "Peut-on avoir la Petite France et une autre adresse sur le même menu ?",
        a: "Non. Deux adresses sont deux restaurants dans le logiciel. Toutes les tables d'une même salle, elles, partagent la même carte.",
      },
      {
        q: "Faut-il être sur place à Strasbourg pour ouvrir l'essai ?",
        a: `Non. Le compte se crée dans le navigateur. ${TRIAL_DAYS} jours d'essai, puis ${PRICE} si vous souscrivez. Sans carte à l'inscription.`,
      },
    ],
  }),
  defineCity({
    slug: "lille",
    name: "Lille",
    region: "Hauts-de-France",
    metaTitle: "Commande à table à Lille",
    description: `Commande à table à Lille : Vieux-Lille le soir, Wazemmes, estaminet et brasserie. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    h1: "La commande à table à Lille",
    blurb: "Estaminets du Vieux-Lille, brasseries, et un déjeuner qui n'a pas le rythme du soir.",
    intro: `À Lille, le soir du Vieux-Lille et le déjeuner près de Gambetta ou d'Euralille ne demandent pas la même présence en salle. Un estaminet enchaîne les plats à partager et les verres. Une brasserie du midi enchaîne les tables. ${BRAND_NAME} fait partir la commande du téléphone du client vers un écran qui reste ouvert en cuisine. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    sections: [
      {
        id: "estaminet",
        title: "L'estaminet : des plats qui s'ajoutent, pas une note découpée",
        paragraphs: [
          "Welsh, pot, dessert, verre : la table n'envoie pas forcément tout au premier passage. Chaque envoi est une commande, avec son total et le nom de l'emplacement. La cuisine les voit se suivre. Si le paiement en ligne est activé, l'addition de la table se partage par articles ou en parts égales. Une note ouverte sur une autre caisse n'est pas lue.",
          "Si une seule personne règle pour la table, elle compose l'envoi. Si chacun prend le sien, chacun scanne le même code. Le pourboire n'est proposé dans le paiement en ligne que si le restaurant l'a activé. Le montant est celui des plats envoyés.",
          "Le nom de la table est celui de la salle : Zinc, Banquette, Étage, Terrasse. Le QR code ne change pas quand le libellé change. Il cesse d'identifier la table si vous la supprimez.",
        ],
        links: [{ href: "/commande-a-table-bar-cafe", label: "Un QR code au comptoir" }],
      },
      {
        id: "midi",
        title: "Wazemmes, Gambetta, Euralille : des midis qui ne se ressemblent pas",
        paragraphs: [
          "Le logiciel ne distingue pas ces quartiers. Il distingue les créneaux que vous ouvrez, jusqu'à trois par jour, à l'heure de Paris. Un dimanche de marché et un mardi de bureau peuvent donc avoir des horaires différents, y compris un jour laissé fermé.",
          "Deux adresses restent deux comptes. Une salle à Wazemmes et une autre dans le Vieux-Lille ne partagent ni la carte ni les codes. Le tarif, lui, est le même.",
          "Hors créneau, le client peut lire le menu. Utile pour une brasserie qui veut que la carte du lendemain soit visible le soir, sans prendre de commande. Un message indique quand les envois reprendront.",
        ],
      },
      {
        id: "rupture",
        title: "Retirer le plat terminé sans réimprimer le Vieux-Lille",
        paragraphs: [
          "Passez la ligne en rupture. Le prochain scan ne l'affiche plus, que le client soit à l'étage ou en terrasse. Remettre le plat le fait revenir. Un prix modifié suit la même règle, tout de suite, sans nouveau carton.",
          "La description tient en 200 caractères. Les allergènes se cochent parmi les 14 à déclaration obligatoire, plat par plat. Rien n'est coché à votre place. Le restaurant reste responsable de cette information.",
          "L'écran cuisine se recharge toutes les 5 secondes. Ce n'est pas une alerte sur un téléphone rangé. En début de service, un toucher active le son. L'équipe suit les commandes avec un code, sans le mot de passe du responsable.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Prix, rupture, allergènes" }],
      },
      {
        id: "argent",
        title: "Encaisser en salle ou sur votre compte Stripe",
        paragraphs: [
          `Le paiement en ligne n'est pas obligatoire pour ouvrir le service. Sans lui, le client envoie et règle au comptoir ou à table. Avec lui, la commande n'arrive en cuisine qu'après confirmation de Stripe, sur le compte du restaurant. ${BRAND_NAME} n'ajoute pas de commission.`,
          `L'abonnement est une facture à part : ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Les frais de traitement, si Stripe est activé, sont ceux de Stripe. L'indication à l'écran Paiements, environ 1,5 % + 0,25 € pour une carte européenne, n'est pas un barème du logiciel.`,
          "Reims et Paris utilisent la même offre. Le compte se crée dans le navigateur. Personne n'est envoyé à Lille.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Le paiement à table" },
          { href: "/commande-a-table-reims", label: "La commande à table à Reims" },
          { href: "/commande-a-table-paris", label: "La commande à table à Paris" },
        ],
      },
    ],
    faq: [
      {
        q: "Un estaminet peut-il fonctionner sans paiement en ligne ?",
        a: "Oui. Le client commande depuis le QR code et règle en salle. La cuisine reçoit la commande tout de suite, au statut « Reçue ». Le paiement Stripe se branche plus tard, sans réimprimer.",
      },
      {
        q: "Le dimanche peut-il avoir des horaires à part ?",
        a: "Oui. Chaque jour a ses propres créneaux, jusqu'à trois. Un jour vide est fermé. Les horaires suivent l'heure de Paris.",
      },
      {
        q: "Peut-on partager l'addition d'une table du Vieux-Lille ?",
        a: "Pas dans le logiciel. Chaque commande a un seul total. Plusieurs personnes peuvent envoyer chacune la leur depuis le même code.",
      },
      {
        q: "Y a-t-il un forfait pour les Hauts-de-France ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, pour un restaurant en France. Sans déplacement et sans carte à l'inscription.`,
      },
    ],
  }),
  defineCity({
    slug: "reims",
    name: "Reims",
    region: "Grand Est",
    metaTitle: "Commande à table à Reims",
    description: `Commande à table à Reims : terrasses de la place d'Erlon, déjeuner des Halles du Boulingrin. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Reims",
    blurb: "Terrasses de la place d'Erlon, brasseries, et le déjeuner autour du Boulingrin.",
    intro: `À Reims, la place d'Erlon aligne des terrasses qui vivent tard, et le quartier du Boulingrin un autre rythme, souvent celui du déjeuner près des halles. ${BRAND_NAME} ne réserve pas la table et n'envoie personne poser les codes. Le client scanne, commande dans le navigateur, et la cuisine suit sur un écran. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    sections: [
      {
        id: "erlon",
        title: "La terrasse de la place, puis la salle quand il pleut",
        paragraphs: [
          "Nommez les emplacements pour que la cuisine sache où apporter : Erlon 4, Salle, Banquette, Comptoir. Quand la pluie vide la terrasse, les codes peuvent rester : ce sont les mêmes tables, ou des tables que vous cessez de servir. Renommer n'oblige pas à réimprimer. Supprimer une table retire son identification.",
          "Couper toutes les commandes du restaurant se fait d'un bouton, sans changer les horaires du lendemain. La rupture, elle, retire un plat de la carte, pas une zone de la place.",
          "Un client sans QR code choisit sa table dans la liste, ou le comptoir. Sur une terrasse bruyante, le code déjà sur la table évite cette question.",
        ],
      },
      {
        id: "verre",
        title: "Le verre et le plat : deux lignes, ou deux envois",
        paragraphs: [
          "Une carte rémoise met souvent le verre à côté du plat. Dans le logiciel, ce sont des lignes que vous créez, avec leur prix. Le client peut les mettre dans le même envoi, ou reprendre un verre plus tard : le second départ est une nouvelle commande, avec son propre total.",
          "Il n'y a pas de commission ajoutée à ce total. Il n'y a pas non plus de pourboire dans le parcours. Si le paiement en ligne est activé, Stripe demande le montant de la commande, sur le compte du restaurant.",
          "Sans paiement en ligne, le bouton envoie et le client règle en salle. Les deux fonctionnements utilisent les mêmes QR codes.",
        ],
        links: [{ href: "/blog/modes-de-paiement-restaurant", label: "Modes de paiement au restaurant" }],
      },
      {
        id: "boulingrin",
        title: "Le midi des halles et le soir de la place",
        paragraphs: [
          "Jusqu'à trois créneaux par jour, à l'heure de Paris. Un déjeuner court près du Boulingrin et un dîner plus long place d'Erlon tiennent sur la même journée si c'est la même salle. Deux adresses, en revanche, sont deux comptes, deux cartes, deux séries de codes.",
          "Hors créneau, la carte reste consultable. Rien ne part en cuisine. Un message indique l'heure de réouverture, par exemple le lendemain. Un jour laissé sans créneau est fermé.",
          "La description d'un plat est limitée à 200 caractères. Les allergènes cochés parmi les 14 à déclaration obligatoire apparaissent avant l'envoi. Le plat du jour terminé passe en rupture et disparaît au scan suivant.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Le plat du jour, sans réimprimer" }],
      },
      {
        id: "compte",
        title: "Un compte, un restaurant, le tarif annoncé",
        paragraphs: [
          `L'essai de ${TRIAL_DAYS} jours démarre à l'inscription. Le menu d'exemple et six tables sont à remplacer par la carte et les noms de la salle. Aucune carte n'est demandée. Ensuite, ${PRICE}, résiliable dans le portail Stripe.`,
          "L'écran des commandes doit rester ouvert. Il se recharge toutes les 5 secondes. Le son attend un toucher en début de service. Un code équipe n'ouvre que cet écran.",
          `${BRAND_NAME} ne gère pas les réservations ni les livraisons. Nancy et Paris sont le même produit, pour d'autres services. Personne ne se déplace à Reims.`,
        ],
        links: [
          { href: "/tarif", label: `Lire le tarif : ${PRICE}` },
          { href: "/commande-a-table-nancy", label: "La commande à table à Nancy" },
          { href: "/commande-a-table-paris", label: "La commande à table à Paris" },
        ],
      },
    ],
    faq: [
      {
        q: "Le logiciel vend-il ou réserve-t-il des visites liées au champagne ?",
        a: "Non. Il prend la commande une fois le client à table ou au comptoir, sur la carte du restaurant. Il n'y a pas de réservation, ni de billetterie.",
      },
      {
        q: "Peut-on encaisser les terrasses de la place d'Erlon en salle seulement ?",
        a: "Oui. Sans paiement en ligne, la commande part en cuisine et le règlement se fait comme la salle l'a décidé. Activer Stripe plus tard ne change pas les codes.",
      },
      {
        q: "Deux adresses à Reims partagent-elles l'abonnement ?",
        a: `Non. Chaque adresse est un compte, avec son abonnement. Le prix de chacun est ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
      },
      {
        q: "La pluie oblige-t-elle à réimprimer les tables de la terrasse ?",
        a: "Non. On réimprime si l'adresse publique change, ou si une table déjà en salle est supprimée. Ranger la terrasse ne change pas les codes qui restent posés.",
      },
    ],
  }),
  defineCity({
    slug: "metz",
    name: "Metz",
    region: "Grand Est",
    metaTitle: "Commande à table à Metz",
    description: `Commande à table à Metz : arcades de la place Saint-Louis, Outre-Seille, déjeuner du centre. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Metz",
    blurb: "Tables sous les arcades de Saint-Louis, salles de l'Outre-Seille, service du midi.",
    intro: `À Metz, les arcades de la place Saint-Louis couvrent des tables qui ne sont ni tout à fait dedans, ni tout à fait une terrasse ouverte. L'Outre-Seille, à deux pas, a d'autres salles, souvent plus petites. ${BRAND_NAME} ne distingue pas l'architecture : il distingue les emplacements que vous nommez, et il affiche leur commande en cuisine. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans personne envoyée sur place.`,
    sections: [
      {
        id: "arcades",
        title: "Sous les arcades, un nom de table suffit",
        paragraphs: [
          "Appelez les emplacements comme le service les appelle : Arcade 2, Place, Salle, Comptoir. Le client voit ce nom en haut du menu. La cuisine le voit sur la commande. Le QR code identifie l'emplacement même si, l'hiver, vous précisez le libellé.",
          "Changer « Arcade 2 » en « Salle 2 » ne fait pas réimprimer. Le code déjà posé sous l'arcade reste le bon. Supprimer l'emplacement retire cette identification : l'ancien code ouvre le menu, et le client choisit une table dans la liste.",
          "Il n'y a pas de plan de la place. Le logiciel ne sait pas qu'une table est couverte. Il sait le nom, et si les commandes sont ouvertes.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Créer un code par table" }],
      },
      {
        id: "deux-rythmes",
        title: "Le midi du centre, le soir de l'Outre-Seille",
        paragraphs: [
          "Si les deux sont la même adresse, les créneaux suffisent : jusqu'à trois par jour, à l'heure de Paris. Un déjeuner plus court et un dîner plus long tiennent ensemble. Si ce sont deux adresses, ce sont deux comptes. Une salle place Saint-Louis et une autre dans l'Outre-Seille ne partagent pas la carte.",
          "Hors créneau, le menu reste lisible. Les commandes ne partent pas. Couper en cours de service, parce que la cuisine s'arrête, se fait sans réécrire la semaine.",
          "Un jour fermé est un jour sans créneau. Le samedi peut donc ouvrir le soir alors que le lundi ne sert que le midi.",
        ],
      },
      {
        id: "carte",
        title: "La carte que la salle écrit, pas une carte lorraine imposée",
        paragraphs: [
          "Vous créez les catégories et les plats. Une quiche, un plat du jour ou une boisson terminée passe en rupture et disparaît au prochain scan. Les codes sous les arcades ne bougent pas.",
          "200 caractères au plus pour la description. Les allergènes se cochent parmi les 14 à déclaration obligatoire. Un plat sans case n'en affiche pas. Le restaurant reste responsable des prix et de cette liste.",
          "Le client peut ajouter une précision pour la cuisine, jusqu'à 300 caractères, reprise sur l'écran. Les options, cuisson ou supplément, sont celles que vous avez définies.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Composer la carte en ligne" }],
      },
      {
        id: "essai",
        title: "L'essai commence dans le navigateur",
        paragraphs: [
          `À l'inscription, ${TRIAL_DAYS} jours commencent. Rien n'est prélevé tout seul. Le menu d'exemple et six tables montrent le rendu. Ensuite, ${PRICE} si vous souscrivez, sans engagement.`,
          `Le paiement en ligne est facultatif. ${BRAND_NAME} n'ajoute pas de commission au ticket et laisse le pourboire fermé tant qu'il n'est pas activé. Une page de paiement abandonnée expire au bout de 30 minutes.`,
          "L'écran cuisine se recharge toutes les 5 secondes. Il doit rester ouvert. Un code équipe n'ouvre que lui. Nancy et Strasbourg sont le même logiciel, pour d'autres salles.",
        ],
        links: [
          { href: "/commande-a-table-nancy", label: "La commande à table à Nancy" },
          { href: "/commande-a-table-strasbourg", label: "La commande à table à Strasbourg" },
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
        ],
      },
    ],
    faq: [
      {
        q: "Les tables sous les arcades comptent-elles comme une terrasse à part ?",
        a: "Pas dans le logiciel. Ce sont des emplacements, avec le nom que vous leur donnez. Il n'y a pas de zone « terrasse » distincte du reste de la salle.",
      },
      {
        q: "Peut-on fermer le lundi et ouvrir le samedi soir ?",
        a: "Oui. Chaque jour a ses créneaux. Un jour vide est fermé. Les horaires suivent l'heure de Paris.",
      },
      {
        q: "Le client peut-il préciser une cuisson ?",
        a: "Oui, si vous avez créé cette option, et par une précision libre jusqu'à 300 caractères. La cuisine la voit sur l'écran.",
      },
      {
        q: "Faut-il habiter Metz pour s'inscrire ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription et sans déplacement.`,
      },
    ],
  }),
  defineCity({
    slug: "nancy",
    name: "Nancy",
    region: "Grand Est",
    metaTitle: "Commande à table à Nancy",
    description: `Commande à table à Nancy : rue des Maréchaux, place Stanislas, une adresse par compte. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Nancy",
    blurb: "La rue des Maréchaux et les brasseries de la place Stanislas : une salle, un compte.",
    intro: `À Nancy, la rue des Maréchaux aligne des restaurants porte à porte, et la place Stanislas d'autres salles, plus ouvertes sur la place. Chaque adresse a sa carte et son service. ${BRAND_NAME} ouvre un compte par restaurant : le voisin de palier n'est pas une table de plus, c'est un autre établissement. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans personne envoyée sur place.`,
    sections: [
      {
        id: "rue",
        title: "Une rue de restaurants, des comptes séparés",
        paragraphs: [
          "Le logiciel ne regroupe pas les enseignes d'une rue. L'inscription crée un restaurant : son menu, ses tables, ses QR codes, son écran cuisine, son compte Stripe s'il est activé. Le restaurant d'à côté, même à quelques mètres sur la rue des Maréchaux, a sa propre inscription s'il veut le même outil.",
          "Dans votre salle, toutes les tables tiennent ensemble. Il n'y a pas de nombre maximum. Le menu est le même pour le code de la banquette et pour le lien public, celui qui n'a pas de table présélectionnée.",
          "Le slug, l'adresse du type /r/ce-restaurant, est celui de ce compte. Il ne décrit pas la rue. Ce sont vos plats et vos noms de tables qui distinguent la salle.",
        ],
      },
      {
        id: "place",
        title: "La place Stanislas, le soir et le midi",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Un déjeuner de brasserie et un dîner plus long tiennent en deux créneaux, et un troisième reste libre. Un créneau qui passe minuit couvre le début de la nuit suivante, pour une salle qui ferme tard sans ouvrir un autre jour.",
          "Hors créneau, la carte de la place reste lisible. Les commandes sont refusées, avec l'heure de réouverture. Couper plus tôt, un soir calme, se fait à la main sans modifier la semaine.",
          "Nommez les tables comme on les sert : Place, Salle, Mezzanine, Terrasse. Le code survit au changement de libellé. Il ne survit pas à la suppression de la table.",
        ],
        links: [{ href: "/commande-a-table-qr-code", label: "De la table à l'écran cuisine" }],
      },
      {
        id: "carte",
        title: "La carte du jour, pas celle du voisin",
        paragraphs: [
          "Chaque compte a sa carte. Le plat en rupture disparaît au prochain scan de vos tables seulement. Le prix que vous corrigez est celui que vos clients voient. La description est limitée à 200 caractères.",
          "Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi. Rien ne se coche depuis la carte d'un autre restaurant. Vous restez responsable de cette liste, comme de vos prix.",
          "Un menu d'exemple est créé à l'inscription, avec des allergènes d'illustration. Remplacez-le avant d'imprimer les codes de la rue ou de la place.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Remplacer le menu d'exemple" }],
      },
      {
        id: "prix",
        title: "Le même prix pour chaque adresse",
        paragraphs: [
          `Chaque restaurant paie son abonnement : ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Il n'y a pas de remise de rue ni de forfait de ville. La résiliation se fait dans le portail Stripe, depuis la page Abonnement de ce compte.`,
          `Le paiement des clients reste facultatif, et il n'ajoute pas une commission ${BRAND_NAME}. L'argent d'un paiement en ligne va sur le compte Stripe du restaurant. Une page abandonnée expire au bout de 30 minutes.`,
          "Metz et Strasbourg décrivent le même fonctionnement pour d'autres salles. L'écran cuisine se recharge toutes les 5 secondes et doit rester ouvert. Un code équipe n'ouvre que cet écran.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif, pour un restaurant : ${PRICE}` },
          { href: "/commande-a-table-metz", label: "La commande à table à Metz" },
          { href: "/commande-a-table-strasbourg", label: "La commande à table à Strasbourg" },
        ],
      },
    ],
    faq: [
      {
        q: "Les restaurants de la rue des Maréchaux peuvent-ils partager un compte ?",
        a: "Non. Un compte est un restaurant. Chaque adresse a sa carte, ses tables et, si le paiement en ligne est activé, son compte Stripe.",
      },
      {
        q: "Le lien public et le QR code de la table montrent-ils la même carte ?",
        a: "Oui, pour un même compte. Le QR code présélectionne la table. Le lien public demande au client de la choisir, ou de prendre « À emporter / au comptoir ».",
      },
      {
        q: "Peut-on fermer après minuit place Stanislas ?",
        a: "Oui, avec un créneau dont l'heure de fin est avant l'heure de début. Les horaires suivent l'heure de Paris. Hors créneau, la carte reste lisible.",
      },
      {
        q: "Faut-il une visite à Nancy pour démarrer ?",
        a: `Non. L'essai de ${TRIAL_DAYS} jours se crée dans le navigateur, puis ${PRICE} si vous souscrivez. Sans carte à l'inscription.`,
      },
    ],
  }),
];
