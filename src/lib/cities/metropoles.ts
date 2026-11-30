import { BRAND_NAME, PRICE, TRIAL_DAYS, defineCity } from "./types";

/** Paris, Lyon, Marseille, Toulouse, Nice. */
export const METROPOLES = [
  defineCity({
    slug: "paris",
    name: "Paris",
    region: "Île-de-France",
    metaTitle: "Commande à table à Paris",
    description: `Commande à table à Paris : déjeuner du Sentier, soir au Marais ou à Oberkampf. Le client scanne, la cuisine suit. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Paris",
    blurb:
      "Un déjeuner qui enchaîne les tables, puis un soir plus long dans les rues de restaurants.",
    intro: `À Paris, la même enseigne ne vit pas le midi comme le soir. Autour du Sentier ou des Halles, les tables se succèdent sur un créneau court. Dans le Marais, à Oberkampf ou le long du canal Saint-Martin, un groupe reste souvent plus longtemps. ${BRAND_NAME} fait passer la commande du téléphone du client à la cuisine, sans application à installer et sans personne envoyée sur place. L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    sections: [
      {
        id: "quartiers",
        title: "Nommer la salle, pas l'arrondissement",
        paragraphs: [
          "Le logiciel ne connaît ni la rue ni le quartier. Il connaît les emplacements que vous créez. Une banquette du Marais, une table haute d'Oberkampf, une terrasse du canal ou un comptoir du côté de Bastille portent le nom que la salle utilise déjà. Ce nom s'affiche en haut du menu du client et sur la commande reçue en cuisine.",
          "Le QR code identifie l'emplacement, pas le libellé. Sortir les tables sur le trottoir et renommer « Salle 4 » en « Terrasse 4 » ne fait pas réimprimer le code déjà posé. Supprimer une table retire cette identification : l'ancien code ouvre encore le menu, et le client choisit une table dans la liste, ou « À emporter / au comptoir ».",
          "Deux adresses ne tiennent pas sur un seul compte. Une brasserie près de République et une autre salle dans le 11e sont deux inscriptions, deux cartes, deux séries de codes. Dans une même salle, en revanche, il n'y a pas de nombre maximum de tables.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Poser un QR code sur chaque table" }],
      },
      {
        id: "midi-soir",
        title: "Un créneau court le midi, un service qui peut passer minuit",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Chaque jour accepte jusqu'à trois créneaux : un déjeuner, un dîner, et un troisième si la salle sert en continu. Un lundi laissé vide est fermé, même si le samedi est long. Un créneau dont la fin est avant le début passe minuit. Une salle d'Oberkampf qui ferme après minuit n'a pas à créer un second jour pour les premières heures de la nuit.",
          "Hors créneau, la carte reste lisible. Les boutons pour commander ne s'affichent pas, et un message indique quand les envois reprendront. Un bouton séparé coupe les commandes tout de suite, sans toucher aux horaires : le coup de feu du midi est terminé, ou la cuisine ne prend plus.",
          "La carte se met à jour sans réimpression. Le plat du jour, une fois passé en rupture, disparaît au prochain scan. Le prix modifié est celui que le client voit. La description est limitée à 200 caractères. Les allergènes cochés, parmi les 14 à déclaration obligatoire, sont montrés avant l'envoi. Le restaurant reste responsable de cette liste, comme de ses prix.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Tenir le menu QR code à jour" }],
      },
      {
        id: "groupes",
        title: "Plusieurs envois sur la même table, pas une note à découper",
        paragraphs: [
          "Une table de quatre n'envoie pas toujours tout d'un coup. Chaque envoi est une commande : ses plats, son total, son numéro. Un dessert ou une tournée plus tard arrive comme une commande suivante, avec le nom de l'emplacement. La cuisine les voit l'une après l'autre.",
          "Si le paiement en ligne est activé, l'addition de la table se partage par articles ou en parts égales. Chacun paie la commande qu'il envoie, si le paiement en ligne est activé. Une note déjà ouverte sur une autre caisse n'est ni lue ni répartie par ce logiciel.",
          `Le paiement en ligne reste facultatif. Sans lui, le client envoie et règle en salle. Avec lui, la cuisine ne voit la commande qu'une fois que Stripe l'a confirmée, sur le compte du restaurant. ${BRAND_NAME} n'ajoute pas de commission à ce montant. Le parcours laisse le pourboire fermé tant qu'il n'est pas activé : le total demandé est celui de la commande.`,
        ],
        links: [
          { href: "/paiement-a-table", label: "Le paiement à table" },
          { href: "/blog/pourboire-paiement-a-table", label: "Pourboire et paiement à table" },
        ],
      },
      {
        id: "tarif",
        title: "Le même abonnement qu'à Lyon ou à Lille",
        paragraphs: [
          `Habiter Paris ne change pas le tarif, et il n'est pas nécessaire d'y habiter pour ouvrir un compte. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription et sans déplacement. Le logiciel ne prend pas les réservations, ne fait pas la livraison, et ne dessine pas un plan de salle au-delà des tables nommées.`,
          "L'écran des commandes se recharge toutes les 5 secondes tant qu'il reste ouvert, sur une tablette ou un ordinateur qui ne se met pas en veille. Le son s'active d'un toucher en début de service. L'équipe s'y connecte avec un code, sans voir la carte, les paiements ni l'abonnement.",
          "Les pages de Lyon et de Lille décrivent le même produit pour des salles dont le rythme n'est pas celui d'un service parisien. L'inscription, l'essai et l'abonnement sont ceux de n'importe quel restaurant en France.",
        ],
        links: [
          { href: "/commande-a-table-lyon", label: "La commande à table à Lyon" },
          { href: "/commande-a-table-lille", label: "La commande à table à Lille" },
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
        ],
      },
    ],
    faq: [
      {
        q: "Faut-il une adresse à Paris pour créer le compte ?",
        a: `Non. L'inscription se fait dans le navigateur, pour un restaurant en France. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte bancaire. Cette page décrit un service parisien, pas un forfait de quartier.`,
      },
      {
        q: "Un service qui ferme après minuit tient-il dans les horaires ?",
        a: "Oui. Les horaires suivent l'heure de Paris. Un créneau dont la fin est avant le début passe minuit : 19h à 2h couvre aussi le début de la nuit suivante. Hors créneau, la carte reste lisible et aucune commande ne part.",
      },
      {
        q: "Peut-on réunir deux adresses, par exemple le Marais et le canal, sur un seul compte ?",
        a: "Non. Chaque inscription ouvre un restaurant : son menu, ses tables, son écran cuisine, son compte Stripe s'il est activé. Une seconde adresse est un second compte.",
      },
      {
        q: "Le client doit-il télécharger une application dans le métro avant d'arriver ?",
        a: "Non. L'appareil photo du téléphone ouvre le menu dans le navigateur. Il n'y a pas de compte client. Le wifi de la salle n'est pas obligatoire.",
      },
    ],
  }),
  defineCity({
    slug: "lyon",
    name: "Lyon",
    region: "Auvergne-Rhône-Alpes",
    metaTitle: "Commande à table à Lyon",
    description: `Commande à table à Lyon : bouchon du Vieux-Lyon, déjeuner de la Presqu'île, soir à la Croix-Rousse. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte.`,
    h1: "La commande à table à Lyon",
    blurb:
      "Petites salles des bouchons, déjeuner de la Presqu'île, service du soir sur les pentes.",
    intro: `À Lyon, la commande ne se pose pas de la même façon dans un bouchon du Vieux-Lyon et dans une brasserie de la Presqu'île au moment du déjeuner. Le bouchon est souvent une petite salle, avec des plats qui s'enchaînent. Le midi, autour de Bellecour ou de la Part-Dieu, les tables tournent plus vite. ${BRAND_NAME} prend la commande sur le téléphone du client et l'affiche en cuisine. L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai. Personne n'est envoyé poser les codes.`,
    sections: [
      {
        id: "bouchon",
        title: "Un bouchon : peu de tables, des envois qui se suivent",
        paragraphs: [
          "Dans une petite salle du Vieux-Lyon ou des pentes de la Croix-Rousse, le personnel n'a pas toujours une personne libre pour reprendre une commande à chaque plat. Le client envoie depuis le QR code de sa table. Un plat suivant, un fromage ou un dessert, part comme une nouvelle commande, avec le même nom d'emplacement. La cuisine, ou le passe, les voit arriver dans l'ordre.",
          "Le logiciel ne propose pas un menu imposé ni une formule figée. La carte est celle que vous saisissez : entrées, plats, fromages, desserts, vins au verre, dans les catégories que vous créez. À l'inscription, quatre catégories d'exemple sont déjà là, à remplacer avant d'imprimer.",
          "Il n'y a pas de note à découper entre convives. Chacun envoie la commande qu'il règle, si le paiement en ligne est activé. Une tablée qui partage des plats en salle les répartit comme elle le fait déjà : le logiciel ne coupe pas un total en plusieurs paiements.",
        ],
        links: [
          { href: "/commande-a-table-qr-code", label: "Le parcours de commande à table" },
          { href: "/blog/commande-a-table-qr-code", label: "Le guide de la commande par QR code" },
        ],
      },
      {
        id: "presquile",
        title: "Le déjeuner de la Presqu'île, puis le soir ailleurs",
        paragraphs: [
          "Un service de la Presqu'île ou du quartier de la Part-Dieu vit souvent sur un créneau de midi serré. Chaque jour a jusqu'à trois créneaux, à l'heure de Paris, donc à l'heure de Lyon. Le mardi peut n'ouvrir que le midi, et le vendredi garder un dîner long. Un jour sans créneau est fermé.",
          "Hors créneau, le client lit encore la carte. Rien n'est envoyé en cuisine. Couper à la main reste possible en plein service, par exemple quand le dernier plat du jour est passé en rupture et que la salle ne prend plus. Le plat en rupture disparaît au prochain scan. Les codes déjà posés ne changent pas.",
          "La description d'un plat tient en 200 caractères. C'est assez pour préciser une quenelle, une cuisson ou un accompagnement, pas pour recopier une page. Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'envoi. Rien ne se coche tout seul.",
        ],
      },
      {
        id: "deux-salles",
        title: "Vieux-Lyon et Croix-Rousse : deux salles, deux comptes",
        paragraphs: [
          "Une salle dans le Vieux-Lyon et une autre sur le plateau de la Croix-Rousse ne partagent pas un compte. Chacune a son menu, ses tables, son écran, son slug public du type /r/ce-restaurant. Le tarif ne change pas selon le quartier.",
          "Dans une même adresse, nommez les tables comme la salle les appelle : Mezzanine, Banquette, Terrasse, Table du fond. Le code reste valable si le libellé change. Il cesse d'identifier la table si vous la supprimez.",
          `L'essai de ${TRIAL_DAYS} jours commence à la création du restaurant. Le compte n'est pas vide : un menu d'exemple et six tables sont déjà là. Aucune carte bancaire n'est demandée. Ensuite, ${PRICE}, sans engagement. La résiliation se fait dans le portail Stripe, depuis la page Abonnement.`,
        ],
        links: [
          { href: "/tarif", label: `Lire le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-grenoble", label: "La commande à table à Grenoble" },
        ],
      },
      {
        id: "paiement",
        title: "Régler en salle, ou sur le compte Stripe du restaurant",
        paragraphs: [
          "Sans paiement en ligne, le bouton envoie la commande tout de suite, au statut « Reçue ». Le client règle au comptoir ou à table, comme la salle l'a décidé. Les codes ne changent pas le jour où Stripe est activé.",
          `Avec le paiement en ligne, le bouton dit « Payer ». La cuisine ne reçoit la commande qu'une fois le paiement confirmé. L'argent va sur le compte Stripe du restaurant. ${BRAND_NAME} ne le détient pas et n'ajoute pas de commission. Une page de paiement abandonnée expire au bout de 30 minutes et n'entre pas dans le service.`,
          "Le son de l'écran cuisine s'active d'un toucher en début de service. Le navigateur ne carillonne pas avant ce geste. L'équipe qui n'a pas le mot de passe du responsable se connecte avec un code, limité à cet écran.",
        ],
        links: [{ href: "/paiement-a-table", label: "Comprendre le paiement à table" }],
      },
    ],
    faq: [
      {
        q: "Le logiciel impose-t-il une carte de bouchon ?",
        a: "Non. La carte est celle que le restaurant saisit. Les catégories, les plats, les prix et les allergènes viennent de l'espace du restaurant. Le menu d'exemple créé à l'inscription est à remplacer.",
      },
      {
        q: "Une tablée peut-elle partager l'addition en plusieurs cartes bancaires ?",
        a: "Oui, si le paiement en ligne est activé : chacun paie ses articles ou une part égale du reste. Chacun peut aussi envoyer sa propre commande depuis le même QR code. Une note déjà ouverte sur une autre caisse n'est pas lue.",
      },
      {
        q: "Le déjeuner de la Part-Dieu et le dîner peuvent-ils avoir des horaires différents ?",
        a: "Oui. Jusqu'à trois créneaux par jour, à l'heure de Paris. Un jour laissé vide est fermé. Hors créneau, la carte reste lisible et la commande est refusée.",
      },
      {
        q: "Faut-il habiter Lyon pour s'inscrire ?",
        a: `Non. Le compte se crée dans le navigateur. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement en Auvergne-Rhône-Alpes.`,
      },
    ],
  }),
  defineCity({
    slug: "marseille",
    name: "Marseille",
    region: "Provence-Alpes-Côte d'Azur",
    metaTitle: "Commande à table à Marseille",
    description: `Commande à table à Marseille : terrasses du Vieux-Port, Cours Julien le soir, carte qui change sans réimprimer. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Marseille",
    blurb: "Terrasses du port, salles du Cours Julien, et un service coupé quand la terrasse ferme.",
    intro: `À Marseille, beaucoup de services se jouent dehors : les terrasses du Vieux-Port, les tables du Panier, le soir du Cours Julien. Le vent ou une averse suffit à rentrer la terrasse sans que la salle ferme. ${BRAND_NAME} laisse le client commander depuis la table qui est encore servie, et couper les envois quand la cuisine s'arrête. L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans personne envoyée sur place.`,
    sections: [
      {
        id: "terrasse",
        title: "Rentrer la terrasse sans retirer les codes",
        paragraphs: [
          "Nommez les emplacements comme la salle les distingue déjà : Port 2, Panier, Salle, Comptoir. Quand la terrasse ne sert plus, deux gestes suffisent, et ils ne se ressemblent pas. Passer les tables dehors en rupture n'est pas le bon outil : la rupture retire un plat, pas un emplacement. Couper les commandes, ou retirer le créneau, empêche les envois. Les codes restent collés pour le service suivant.",
          "Renommer une table ne change pas son QR code. « Terrasse 3 » peut redevenir « Salle 3 » quand les chaises rentrent. Le client qui scanne voit le nouveau libellé. Supprimer la table, en revanche, fait perdre l'identification : l'ancien code ouvre le menu, et le client doit choisir une table.",
          "Un client sans code sous les yeux, par exemple s'il a suivi un lien, choisit sa table dans le panier ou « À emporter / au comptoir ». Le code posé sur la table évite cette étape, ce qui compte quand la terrasse est pleine et que personne n'a le temps de demander le numéro.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Tester les codes avant de les imprimer" }],
      },
      {
        id: "carte",
        title: "Pizza, poisson, plat du jour : la carte du service, pas une image figée",
        paragraphs: [
          "Le code n'ouvre pas un PDF. Il ouvre les plats, les prix et les allergènes tenus dans l'espace du restaurant. Une pizza retirée de la carte du soir, ou un poisson passé en rupture en fin de marché, disparaît au prochain scan. Les tables du Vieux-Port et celles du Cours Julien, si ce sont deux adresses, ont chacune leur carte : deux comptes, deux menus.",
          "La description tient en 200 caractères. Elle sert à préciser une cuisson, un partage ou un piquant, pas à raconter l'histoire du quartier. Les photos sont facultatives. Les 14 allergènes à déclaration obligatoire se cochent plat par plat. Un plat sans case cochée n'affiche pas d'allergène.",
          "Le restaurant reste responsable des prix, des textes et de cette liste, comme sur une ardoise. Le logiciel ne devine pas la composition d'un plat.",
        ],
        links: [
          { href: "/menu-qr-code-restaurant", label: "Le menu QR code du restaurant" },
          { href: "/blog/menu-digital-allergenes", label: "Menu digital et allergènes" },
        ],
      },
      {
        id: "attente",
        title: "Moins d'allers-retours quand la terrasse est loin du passe",
        paragraphs: [
          "Sur une terrasse étirée le long du port, le temps pour aller prendre une commande et revenir au passe n'est pas le temps de cuisson. Le QR code déplace la prise de commande sur le téléphone du client. La cuisine reçoit le détail sur un écran qui doit rester ouvert. Ce n'est pas une notification sur un téléphone dans une poche.",
          "L'écran se recharge toutes les 5 secondes. En début de service, un toucher active le son. La cuisine avance le statut : en préparation, prête, servie. Le client voit les mêmes mots sur sa page. Cela ne raccourcit pas la cuisson. Cela évite d'attendre qu'une personne passe pour noter, puis pour dire que le plat est prêt à être apporté.",
          "Couper les commandes en fin de service se fait sans modifier les horaires du lendemain. Utile quand le dernier feu est éteint avant l'heure prévue, ou quand la terrasse ferme alors que la salle continue : dans ce second cas, mieux vaut laisser les commandes ouvertes et ne plus servir les tables rentrées, en retirant leurs codes de la vue des clients ou en les nommant clairement.",
        ],
        links: [{ href: "/blog/reduire-attente-restaurant", label: "Réduire l'attente au restaurant" }],
      },
      {
        id: "prix",
        title: "Même tarif sur le port et à Aix",
        paragraphs: [
          `Le quartier ne change pas l'abonnement. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Le paiement des clients est une autre question, et il reste facultatif. Sans Stripe, la commande part tout de suite et le règlement se fait en salle. Avec Stripe, elle n'arrive en cuisine qu'une fois payée, sur le compte du restaurant.`,
          `${BRAND_NAME} n'ajoute pas de commission au ticket et laisse le pourboire fermé tant qu'il n'est pas activé dans le parcours. Les frais de carte, si le paiement en ligne est activé, sont ceux de Stripe. L'écran Paiements indique environ 1,5 % + 0,25 € pour une carte européenne : le montant exact est celui de Stripe.`,
          "Aix-en-Provence et Toulon utilisent le même logiciel. Leurs pages décrivent d'autres salles : le cours Mirabeau n'a pas le rythme d'une terrasse du Vieux-Port.",
        ],
        links: [
          { href: "/commande-a-table-aix-en-provence", label: "La commande à table à Aix-en-Provence" },
          { href: "/commande-a-table-toulon", label: "La commande à table à Toulon" },
          { href: "/tarif", label: `Le tarif, ${PRICE}` },
        ],
      },
    ],
    faq: [
      {
        q: "Peut-on fermer seulement la terrasse du Vieux-Port ?",
        a: "Le bouton qui coupe les commandes concerne le restaurant entier. Pour une terrasse rentrée alors que la salle continue, les codes de la terrasse restent ceux de ces tables : retirez-les de la vue, ou cessez de servir ces emplacements. La rupture, elle, retire un plat, pas une zone.",
      },
      {
        q: "Le mistral ou la pluie obligent-ils à réimprimer ?",
        a: "Non. Les QR codes ne dépendent pas de la météo. On réimprime si l'adresse publique du site change, ou si une table déjà posée en salle est supprimée.",
      },
      {
        q: "Une pizzeria et un service de poisson à une autre adresse partagent-ils la carte ?",
        a: "Non. Chaque adresse est un compte, avec sa propre carte. Deux salles au même endroit, en revanche, partagent le menu de ce compte.",
      },
      {
        q: "Le paiement en ligne est-il obligatoire pour que la commande parte ?",
        a: "Non. Tant qu'il n'est pas activé, le client envoie et règle en salle. La cuisine reçoit la commande tout de suite. Activer Stripe plus tard ne change pas les codes.",
      },
    ],
  }),
  defineCity({
    slug: "toulouse",
    name: "Toulouse",
    region: "Occitanie",
    metaTitle: "Commande à table à Toulouse",
    description: `Commande à table à Toulouse : Capitole, Carmes, Saint-Cyprien. Tournées successives et paiement facultatif. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Toulouse",
    blurb: "Terrasses du Capitole et des Carmes, service du soir à Saint-Cyprien, tournées qui s'ajoutent.",
    intro: `À Toulouse, la terrasse du Capitole, les tables des Carmes et les salles de Saint-Cyprien, de l'autre côté de la Garonne, n'ont pas le même soir. Une brasserie enchaîne les groupes. Un plus petit service laisse les verres s'ajouter au fil de la table. ${BRAND_NAME} enregistre chaque envoi comme une commande, affichée en cuisine avec le nom de la table. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "tournees",
        title: "Une tournée, puis une autre, sur la place ou dans la salle",
        paragraphs: [
          "Le logiciel ne garde pas une note ouverte qui gonfle pendant des heures. Chaque envoi a ses boissons, ses plats, son total, son numéro. La table peut en envoyer plusieurs dans la soirée. La cuisine ou le bar les voit arriver l'un après l'autre.",
          "Cela sert une terrasse où l'on reprend un verre sans rappeler quelqu'un à la table, et une salle où le dessert part longtemps après le plat. Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales. Chacun règle la commande qu'il envoie, si le paiement en ligne est activé.",
          "Un client qui n'a pas de code sous les yeux choisit une table dans le panier, ou « À emporter / au comptoir ». Le code posé sur la table, ou sur le présentoir de la terrasse, évite de demander le numéro quand le bruit couvre la salle.",
        ],
        links: [{ href: "/commande-a-table-bar-cafe", label: "QR code au comptoir d'un bar ou d'un café" }],
      },
      {
        id: "gauche-droite",
        title: "Capitole et Saint-Cyprien ne sont pas le même compte",
        paragraphs: [
          "Le logiciel ne rattache pas deux adresses. Une brasserie face au Capitole et un service à Saint-Cyprien sont deux inscriptions. Chacune a sa carte, ses horaires, ses codes. Le menu est le même pour toutes les tables d'une même salle, y compris pour le lien public qui n'a pas de table présélectionnée.",
          "Les horaires sont ceux de l'horloge de Paris. Toulouse est dans ce fuseau. Un déjeuner plus court en semaine et un dîner plus long le jeudi tiennent sur des créneaux différents, jusqu'à trois par jour. Un créneau qui enjambe minuit couvre le début de la nuit suivante.",
          "Hors créneau, la carte des Carmes reste lisible pour qui prépare le lendemain. Aucune commande ne part. Un bouton coupe aussi les envois en plein service, sans réécrire les horaires.",
        ],
      },
      {
        id: "plat",
        title: "Le plat qui manque en cours de service",
        paragraphs: [
          "Un cassoulet, une salade ou le plat du jour ne sont pas un quota du logiciel : ce sont des lignes de votre carte. Quand il n'y en a plus, passez la ligne en rupture. Le prochain scan ne la montre plus. Remettre le plat le fait réapparaître. Les QR codes du Capitole ne bougent pas.",
          "Le prix corrigé suit la même règle. La description, 200 caractères au plus, et les allergènes cochés parmi les 14 à déclaration obligatoire, sont ceux du scan suivant. L'exactitude reste celle du restaurant.",
          "L'écran cuisine doit rester affiché. Il se recharge toutes les 5 secondes. Le son s'active d'un toucher. Un code équipe ouvre seulement cet écran : la carte, les paiements et l'abonnement restent sur le compte du responsable.",
        ],
        links: [{ href: "/blog/modes-de-paiement-restaurant", label: "Les modes de paiement au restaurant" }],
      },
      {
        id: "tarif",
        title: "Ni commission sur le ticket, ni forfait toulousain",
        paragraphs: [
          `${BRAND_NAME} n'ajoute pas de frais au montant payé par le client. L'abonnement, ${PRICE}, est une facture à part, après ${TRIAL_DAYS} jours d'essai sans carte. Si le paiement en ligne est activé, Stripe prélève ses frais de traitement, à la charge du restaurant.`,
          "Annuler une commande déjà payée rembourse l'intégralité du montant, pas une partie. Une page de paiement laissée en plan expire au bout de 30 minutes et n'arrive jamais en cuisine.",
          "Bordeaux et Montpellier sont le même produit, pour d'autres salles. Le compte se crée dans le navigateur, pour un restaurant en France.",
        ],
        links: [
          { href: "/commande-a-table-bordeaux", label: "La commande à table à Bordeaux" },
          { href: "/commande-a-table-montpellier", label: "La commande à table à Montpellier" },
          { href: "/paiement-a-table", label: "Paiement à table, sans commission ajoutée" },
        ],
      },
    ],
    faq: [
      {
        q: "Les verres commandés plus tard forment-ils une seule note ?",
        a: "Chaque envoi est une commande, avec son total, et la table peut en envoyer plusieurs. Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales.",
      },
      {
        q: "Saint-Cyprien et le centre peuvent-ils partager les QR codes ?",
        a: "Seulement s'il s'agit de la même salle, sur le même compte. Deux adresses sont deux restaurants dans le logiciel, même si la ville est la même.",
      },
      {
        q: "Peut-on laisser la carte visible entre le déjeuner et le dîner ?",
        a: "Oui. Hors créneau, le menu se lit et les commandes sont refusées, avec l'heure de réouverture. Les horaires suivent l'heure de Paris.",
      },
      {
        q: "Y a-t-il un tarif pour la Haute-Garonne ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, comme pour un restaurant ailleurs en France. Personne ne se déplace à Toulouse pour poser les codes.`,
      },
    ],
  }),
  defineCity({
    slug: "nice",
    name: "Nice",
    region: "Provence-Alpes-Côte d'Azur",
    metaTitle: "Commande à table à Nice",
    description: `Commande à table à Nice : Vieux-Nice, Cours Saleya, petites tables et terrasses. Carte à jour au prochain scan. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Nice",
    blurb: "Ruelles du Vieux-Nice, marché du Cours Saleya, petites tables et carte courte.",
    intro: `À Nice, une table du Vieux-Nice n'a souvent pas la place d'une brasserie du boulevard. Le midi, les restaurants autour du Cours Saleya vivent avec le marché. Le soir, les ruelles gardent des services plus longs, parfois dehors. ${BRAND_NAME} fait commander depuis le téléphone, sans application, et affiche la commande en cuisine. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    sections: [
      {
        id: "petites-tables",
        title: "Des tables proches, des noms qui doivent rester clairs",
        paragraphs: [
          "Dans une salle étroite, « Table 2 » et « Table 3 » se confondent vite si le nom n'est pas celui que la cuisine crie déjà. Nommez les emplacements avec les mots de la salle : Fenêtre, Terrasse, Fond, Comptoir. Ce libellé est repris sur l'écran et sur le téléphone du client.",
          "Le QR code suit la table, pas le mot. Changer le libellé au moment où vous avancez une table dans la ruelle ne demande pas un nouveau code. Il n'y a pas de nombre maximum d'emplacements, même si la salle en compte peu.",
          "Le client qui ouvre le menu sans QR code de table choisit son emplacement dans le panier. Dans une ruelle où les tables se touchent, le code posé sur la table évite qu'une commande parte sur le mauvais nom.",
        ],
      },
      {
        id: "carte-courte",
        title: "Socca, plats, verre : une carte tenue par la salle",
        paragraphs: [
          "Le logiciel n'a pas de carte niçoise toute faite. Vous créez les catégories : un encas, les plats, les desserts, les boissons. Une ligne passée en rupture, en fin de marché ou en fin de service, disparaît au prochain scan. Les codes du Cours Saleya restent en place.",
          "La description est limitée à 200 caractères. Elle peut préciser un plat que le visiteur ne connaît pas, puisque le logiciel n'ajoute pas de traduction. Un plat sans texte reste un nom et un prix. Les allergènes cochés parmi les 14 à déclaration obligatoire s'affichent avant l'ajout au panier.",
          "Les photos sont facultatives. Une carte courte, mise à jour le jour même, reste lisible sur un téléphone tenu à une petite table. Le restaurant est responsable des prix et des textes.",
        ],
        links: [
          { href: "/menu-qr-code-restaurant", label: "Mettre à jour le menu sans réimprimer" },
          { href: "/blog/menu-digital-allergenes", label: "Allergènes sur un menu digital" },
        ],
      },
      {
        id: "dehors",
        title: "Servir dehors, puis rentrer sans réécrire la journée",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Un déjeuner autour du marché et un dîner plus tard tiennent en deux créneaux. Un troisième reste disponible. Un jour vide est fermé. Hors créneau, la carte se consulte et aucune commande ne part.",
          "Couper les commandes à la main sert quand la pluie vide la terrasse plus tôt que l'horaire, ou quand la cuisine s'arrête. Rouvrir se fait du même écran. Ce n'est pas une modification des horaires du lendemain.",
          "L'écran des commandes se recharge toutes les 5 secondes. Il doit rester allumé. Le son part après un toucher en début de service. Un code équipe limite l'accès à cet écran quand le responsable n'est pas au passe.",
        ],
      },
      {
        id: "paiement",
        title: "Le règlement ne dépend pas de la saison",
        paragraphs: [
          `Il n'y a pas de tarif d'été ni de tarif du Vieux-Nice. ${PRICE} après ${TRIAL_DAYS} jours d'essai. Le paiement des clients, lui, est facultatif. Beaucoup de salles continuent d'encaisser au comptoir : dans ce cas, le bouton envoie la commande tout de suite.`,
          `Si Stripe est activé, le client paie avant que la cuisine ne voie la commande, sur le compte du restaurant. ${BRAND_NAME} n'ajoute pas de commission et ne détient pas les sommes. Le pourboire en ligne reste fermé tant que le restaurant ne l'active pas.`,
          "Le logiciel ne gère pas les réservations ni les livraisons. Une commande est un envoi, une fois le client assis ou au comptoir. Toulon et Marseille décrivent le même outil pour d'autres bords de mer.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Payer à table, ou en salle" },
          { href: "/commande-a-table-toulon", label: "La commande à table à Toulon" },
          { href: "/commande-a-table-marseille", label: "La commande à table à Marseille" },
        ],
      },
    ],
    faq: [
      {
        q: "Le menu est-il traduit pour les visiteurs ?",
        a: "Non. Il n'y a pas de traduction automatique. Le client lit le nom, la description d'au plus 200 caractères, le prix et les allergènes cochés.",
      },
      {
        q: "Une petite salle du Vieux-Nice a-t-elle un minimum de tables ?",
        a: "Non. Vous créez les emplacements dont vous avez besoin, et vous pouvez en retirer. Six tables d'exemple sont là à l'inscription, à renommer ou à supprimer.",
      },
      {
        q: "Peut-on couper les commandes si la terrasse se vide avant l'heure ?",
        a: "Oui. Un bouton coupe les envois sans modifier les horaires. La carte peut rester lisible selon que vous êtes encore dans un créneau ou non : hors créneau, elle l'est toujours, sans bouton pour commander.",
      },
      {
        q: "Le tarif change-t-il sur la Côte d'Azur ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Personne n'est envoyé à Nice pour installer le service.`,
      },
    ],
  }),
];
