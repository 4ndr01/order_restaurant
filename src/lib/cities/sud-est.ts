import { BRAND_NAME, PRICE, TRIAL_DAYS, defineCity } from "./types";

/** Toulon, Aix-en-Provence, Grenoble, Dijon, Clermont-Ferrand. */
export const SUD_EST = [
  defineCity({
    slug: "toulon",
    name: "Toulon",
    region: "Provence-Alpes-Côte d'Azur",
    metaTitle: "Commande à table à Toulon",
    description: `Commande à table à Toulon : port, Mourillon, terrasses et carte du jour. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
    h1: "La commande à table à Toulon",
    blurb: "Le port et le Mourillon : terrasses, carte de saison, service coupé sans retirer les codes.",
    intro: `À Toulon, les restaurants du port et ceux du Mourillon ne servent pas la même clientèle au même moment. L'un vit avec le passage, l'autre davantage avec la table qui reste. La terrasse ouvre et ferme selon le temps. ${BRAND_NAME} garde les QR codes en place et fait suivre la carte du jour. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "port",
        title: "Le port et le Mourillon ne sont pas la même salle",
        paragraphs: [
          "Deux adresses sont deux comptes. Une brasserie face au port et un service au Mourillon ont chacun leur menu, leurs tables, leur écran. Le tarif est le même des deux côtés. Il n'y a pas d'abonnement commun à la rade.",
          "Dans une même adresse, nommez les emplacements : Port, Terrasse, Salle, Comptoir. Le client et la cuisine lisent ce nom. Le QR code ne change pas si la terrasse est renommée quand les tables rentrent.",
          "Supprimer une table retire son identification. L'ancien code ouvre encore le menu, et le client choisit une table dans la liste. Mieux vaut retirer le carton en même temps.",
        ],
      },
      {
        id: "saison",
        title: "La carte change, les codes restent",
        paragraphs: [
          "Un poisson terminé, une pizza retirée du soir, un dessert en rupture : la ligne disparaît au prochain scan. Les codes posés au port restent. Le prix corrigé est celui que le client voit, sans réimpression.",
          "La description est limitée à 200 caractères. Il n'y a pas de traduction automatique pour un visiteur de passage. Il lit ce que vous avez écrit, plus les allergènes cochés parmi les 14 à déclaration obligatoire.",
          "Les photos sont facultatives. Un plat sans case d'allergène n'en affiche pas. Le restaurant reste responsable des textes et des prix.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Une carte qui suit le service" }],
      },
      {
        id: "temps",
        title: "Fermer dehors sans fermer la semaine",
        paragraphs: [
          "Les horaires suivent l'heure de Paris. Un déjeuner et un dîner sont deux créneaux, un troisième reste libre. Un créneau peut passer minuit. Un jour vide est fermé.",
          "Si le vent ou la pluie vide la terrasse plus tôt, couper les commandes de tout le restaurant est le geste radical. Si la salle continue, les codes de la terrasse peuvent simplement quitter la vue des clients, ou ces tables cessent d'être servies. La rupture, elle, concerne un plat.",
          "Hors créneau, la carte reste lisible. L'écran cuisine se recharge toutes les 5 secondes pendant le service, et le son attend un toucher.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Garder les codes d'une saison à l'autre" }],
      },
      {
        id: "tarif",
        title: "Le même prix au port et à Marseille",
        paragraphs: [
          `L'essai de ${TRIAL_DAYS} jours commence dans le navigateur. Six tables et un menu d'exemple sont à remplacer. Aucune carte bancaire n'est demandée. Ensuite, ${PRICE}, sans engagement.`,
          `Le paiement des clients est facultatif. ${BRAND_NAME} n'ajoute pas de commission et laisse le pourboire fermé tant qu'il n'est pas activé. Une page de paiement abandonnée expire au bout de 30 minutes.`,
          "Le logiciel ne prend pas les réservations ni les livraisons. Marseille et Nice décrivent le même outil pour d'autres bords de mer.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-marseille", label: "La commande à table à Marseille" },
          { href: "/commande-a-table-nice", label: "La commande à table à Nice" },
        ],
      },
    ],
    faq: [
      {
        q: "Le Mourillon et le port peuvent-ils partager les QR codes ?",
        a: "Non, si ce sont deux adresses. Chaque restaurant a ses codes. Les tables d'une même salle partagent la même carte.",
      },
      {
        q: "Faut-il réimprimer quand la carte d'été remplace celle d'hiver ?",
        a: "Non. Le code ouvre la carte du moment. On réimprime si l'adresse publique change, ou si une table déjà posée est supprimée.",
      },
      {
        q: "Peut-on commander sans payer sur le téléphone ?",
        a: "Oui. Sans paiement en ligne, la commande part en cuisine et le client règle en salle. Activer Stripe plus tard ne change pas les codes.",
      },
      {
        q: "Y a-t-il un tarif pour le Var ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Personne n'est envoyé à Toulon.`,
      },
    ],
  }),
  defineCity({
    slug: "aix-en-provence",
    name: "Aix-en-Provence",
    region: "Provence-Alpes-Côte d'Azur",
    metaTitle: "Commande à table à Aix-en-Provence",
    description: `Commande à table à Aix-en-Provence : cours Mirabeau, vieil Aix, déjeuner long et terrasses. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Aix-en-Provence",
    blurb: "Le cours Mirabeau au déjeuner, les rues du vieil Aix le soir, une carte lisible entre les deux.",
    intro: `À Aix-en-Provence, le cours Mirabeau étire des déjeuners en terrasse, et les rues du vieil Aix un service du soir plus serré entre les tables. Le marché, place Richelme, rythme encore un autre midi. ${BRAND_NAME} ne réserve pas ces tables. Il prend la commande une fois le client assis, et l'affiche en cuisine. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    sections: [
      {
        id: "mirabeau",
        title: "Une terrasse longue, des envois qui ne partent pas tous ensemble",
        paragraphs: [
          "Sur le cours, une table reprend souvent un café ou un dessert bien après le plat. Cet envoi est une nouvelle commande, avec son total et le nom de l'emplacement. La cuisine les voit se suivre. Si le paiement en ligne est activé, cette addition se partage par articles ou en parts égales.",
          "Nommez les tables pour qu'on sache laquelle est sous les platanes et laquelle est en salle : Cours 4, Salle, Fond. Le QR code posé sur la table évite la confusion quand les rangées se ressemblent.",
          "Le libellé peut changer sans nouveau code. La suppression de la table, non. Il n'y a pas de maximum d'emplacements.",
        ],
        links: [{ href: "/commande-a-table-qr-code", label: "Plusieurs commandes sur la même table" }],
      },
      {
        id: "vieil-aix",
        title: "Le vieil Aix n'est pas une seconde carte du cours",
        paragraphs: [
          "Si ce sont deux adresses, ce sont deux restaurants dans le logiciel. Le menu du cours Mirabeau n'est pas celui d'une rue du vieil Aix. Chacun a ses horaires, jusqu'à trois créneaux par jour, à l'heure de Paris.",
          "Hors créneau, la carte reste lisible. Un client peut donc la consulter avant le dîner sans envoyer trop tôt. Un message indique l'heure de réouverture.",
          "Couper les commandes en fin d'après-midi, quand la terrasse se vide avant l'horaire, se fait sans réécrire la semaine. La pluie se traite de la même façon : les codes restent, le service décide s'il prend encore.",
        ],
      },
      {
        id: "marche",
        title: "Après le marché, le plat qui n'est plus là",
        paragraphs: [
          "Le plat du midi passé en rupture disparaît au prochain scan. Les tables du cours et celles de la salle, sur le même compte, voient la même carte. Une autre adresse ne la voit pas.",
          "200 caractères pour la description. Les allergènes parmi les 14 à déclaration obligatoire se cochent à la main. Une photo est facultative. Le restaurant reste responsable de l'ensemble.",
          "L'écran cuisine doit rester ouvert. Il se recharge toutes les 5 secondes. Le son s'active d'un toucher. Un code équipe n'ouvre que cet écran, pas l'abonnement.",
        ],
        links: [{ href: "/blog/menu-digital-allergenes", label: "Ce que le menu digital affiche" }],
      },
      {
        id: "tarif",
        title: "Pas de tarif du cours Mirabeau",
        paragraphs: [
          `L'abonnement est de ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription, que la salle donne sur le cours ou sur une rue étroite. Rien n'est prélevé pendant l'essai, tant que vous ne souscrivez pas.`,
          `Le paiement en ligne est facultatif. ${BRAND_NAME} n'ajoute pas de commission au ticket et ne détient pas les sommes. Le pourboire en ligne reste fermé tant que le restaurant ne l'active pas.`,
          "Marseille et Nîmes utilisent le même logiciel. Il ne gère pas les réservations ni les livraisons. Personne n'est envoyé à Aix poser les codes.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE}` },
          { href: "/commande-a-table-marseille", label: "La commande à table à Marseille" },
          { href: "/paiement-a-table", label: "Payer à table ou en salle" },
        ],
      },
    ],
    faq: [
      {
        q: "Le cours Mirabeau et une rue du vieil Aix partagent-ils un compte ?",
        a: "Non, si ce sont deux adresses. Un compte est un restaurant. La terrasse et la salle d'une même adresse partagent la carte.",
      },
      {
        q: "Peut-on laisser lire la carte entre le déjeuner et le dîner ?",
        a: "Oui. Hors créneau, le menu s'affiche et aucune commande ne part. Les horaires suivent l'heure de Paris.",
      },
      {
        q: "Un dessert commandé plus tard rejoint-il la première addition ?",
        a: "Non. C'est une commande nouvelle, avec son total. Le logiciel ne rallonge pas une note ouverte.",
      },
      {
        q: "Faut-il habiter Aix-en-Provence ?",
        a: `Non. ${TRIAL_DAYS} jours d'essai, puis ${PRICE} si vous souscrivez. Sans carte à l'inscription.`,
      },
    ],
  }),
  defineCity({
    slug: "grenoble",
    name: "Grenoble",
    region: "Auvergne-Rhône-Alpes",
    metaTitle: "Commande à table à Grenoble",
    description: `Commande à table à Grenoble : place Grenette, fondue ou plat, chacun sa commande. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Grenoble",
    blurb: "Place Grenette, salles de Berriat, et des tables où chacun envoie sa commande.",
    intro: `À Grenoble, la place Grenette aligne des brasseries de centre, et Berriat ou le quartier Saint-Laurent d'autres salles, souvent plus petites. L'hiver, une table peut rester longtemps sur un plat à partager. ${BRAND_NAME} ne force pas le découpage : chacun envoie sa commande, ou une personne envoie l'ensemble. Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    sections: [
      {
        id: "table",
        title: "Une fondue, une raclette : une commande, ou plusieurs",
        paragraphs: [
          "Le logiciel ignore la recette. Il enregistre l'envoi : les lignes, les quantités, le total, le nom de la table. Si une personne règle pour le groupe, elle compose cet envoi. Si chacun prend un plat distinct, chacun scanne le même code et envoie le sien.",
          "Il n'y a pas de troisième cas qui partagerait une addition déjà ouverte sur une autre caisse. Le pourboire ne s'ajoute au total que si le restaurant l'a activé. Le montant demandé est celui de la commande.",
          "Un envoi suivant, un dessert ou un café, part à part. La cuisine le voit avec le même nom d'emplacement, après le précédent.",
        ],
        links: [{ href: "/blog/choisir-solution-commande-a-table", label: "Ce qu'une solution de commande à table fait, et ne fait pas" }],
      },
      {
        id: "quartiers",
        title: "Grenette et Berriat : deux rythmes",
        paragraphs: [
          "Le logiciel ne connaît pas le quartier. Il connaît les créneaux, jusqu'à trois par jour, à l'heure de Paris. Un déjeuner de la place et un dîner plus long tiennent sur la même salle. Une adresse à Berriat et une autre place Grenette sont deux comptes.",
          "Nommez les tables : Mezzanine, Banquette, Terrasse, Salle. Le code survit au changement de libellé quand la terrasse ferme pour le froid. Il ne survit pas à la suppression.",
          "Hors créneau, la carte reste lisible. Couper les commandes parce que la cuisine s'arrête se fait sans modifier la semaine.",
        ],
      },
      {
        id: "carte",
        title: "La carte de la saison, sans réimpression",
        paragraphs: [
          "Vous ajoutez et retirez les plats. Une ligne en rupture disparaît au prochain scan. La description tient en 200 caractères. Les allergènes parmi les 14 à déclaration obligatoire se cochent plat par plat.",
          "Rien n'est prérempli avec une carte de montagne. Le menu d'exemple de l'inscription est à remplacer avant d'imprimer les codes de la place.",
          "L'écran se recharge toutes les 5 secondes. Un toucher active le son. Un code équipe ouvre les commandes sans ouvrir les paiements.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Changer la carte sans changer les codes" }],
      },
      {
        id: "tarif",
        title: "Lyon est le même abonnement",
        paragraphs: [
          `${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Le paiement des clients reste facultatif. ${BRAND_NAME} n'ajoute pas de commission. Si Stripe est activé, la cuisine ne voit la commande qu'une fois le paiement confirmé, et une page abandonnée expire au bout de 30 minutes.`,
          "Le logiciel ne gère pas les réservations ni les livraisons. Il ne dessine pas la salle au-delà des tables nommées.",
          "Lyon et Clermont-Ferrand décrivent le même produit pour d'autres services. Personne n'est envoyé à Grenoble.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-lyon", label: "La commande à table à Lyon" },
          { href: "/commande-a-table-clermont-ferrand", label: "La commande à table à Clermont-Ferrand" },
        ],
      },
    ],
    faq: [
      {
        q: "Le logiciel partage-t-il l'addition d'une fondue ?",
        a: "Non. Une commande a un seul total. Une personne peut tout envoyer, ou chacun envoie sa commande depuis le QR code de la table.",
      },
      {
        q: "Peut-on fermer la terrasse de la place Grenette sans réimprimer ?",
        a: "Oui. Les codes restent valables. Renommer la table ne les change pas. Couper toutes les commandes est un bouton à part, si la salle entière s'arrête.",
      },
      {
        q: "Berriat et le centre sont-ils un seul restaurant dans le logiciel ?",
        a: "Seulement si c'est une seule adresse, un seul compte. Deux adresses sont deux abonnements.",
      },
      {
        q: "Faut-il habiter Grenoble ?",
        a: `Non. L'essai de ${TRIAL_DAYS} jours se fait dans le navigateur, puis ${PRICE} si vous souscrivez.`,
      },
    ],
  }),
  defineCity({
    slug: "dijon",
    name: "Dijon",
    region: "Bourgogne-Franche-Comté",
    metaTitle: "Commande à table à Dijon",
    description: `Commande à table à Dijon : halles, rue Musette, verres et plats qui s'ajoutent. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Dijon",
    blurb: "Les halles au déjeuner, la rue Musette le soir, des verres qui partent l'un après l'autre.",
    intro: `À Dijon, le déjeuner près des halles et le soir de la rue Musette ou des rues autour de la place de la Libération n'ont pas la même cadence. Un verre peut suivre un plat longtemps après. ${BRAND_NAME} traite ce second envoi comme une commande à part, affichée en cuisine avec le nom de la table. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans déplacement.`,
    sections: [
      {
        id: "verres",
        title: "Le verre suivant n'allonge pas une note ouverte",
        paragraphs: [
          "Vous créez les vins au verre comme les autres lignes de la carte, avec leur prix. Le client les joint au plat ou en reprend un plus tard. Le logiciel ne fusionne pas les deux départs. Chacun a son total et son numéro.",
          "Si le paiement en ligne est activé, l'addition se partage par articles ou en parts égales, ni de pourboire dans le parcours. Si une personne offre la tournée, elle l'envoie. Sinon, chacun utilise le QR code de la table.",
          "Sans paiement en ligne, l'envoi part et le règlement se fait en salle. Avec Stripe, la cuisine attend la confirmation, sur le compte du restaurant.",
        ],
        links: [{ href: "/blog/modes-de-paiement-restaurant", label: "Payer en salle ou en ligne" }],
      },
      {
        id: "halles",
        title: "Les halles le midi, la rue le soir",
        paragraphs: [
          "Jusqu'à trois créneaux par jour, à l'heure de Paris. Un service du midi près des halles et un dîner rue Musette tiennent ensemble si c'est la même adresse. Deux adresses sont deux comptes, même à quelques rues.",
          "Hors créneau, la carte reste consultable. Un jour sans créneau est fermé. Un créneau peut passer minuit pour une salle qui ferme tard, sans ouvrir un autre jour pour la première heure de la nuit.",
          "Le plat du jour terminé passe en rupture. Le prochain scan ne le montre plus. Les codes des tables ne bougent pas.",
        ],
      },
      {
        id: "carte",
        title: "La carte bourguignonne est celle que vous écrivez",
        paragraphs: [
          "Rien n'est imposé : ni formule, ni liste de plats. La description tient en 200 caractères. Les allergènes se cochent parmi les 14 à déclaration obligatoire, et s'affichent avant l'envoi. Un plat sans case n'en montre pas.",
          "Le client peut ajouter une précision, 300 caractères au plus. Les options, une cuisson ou un supplément, sont celles de votre carte. La cuisine les voit sur l'écran, rechargé toutes les 5 secondes.",
          "Le menu d'exemple créé à l'inscription est à remplacer avant d'imprimer. Les photos sont facultatives.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Écrire la carte et les allergènes" }],
      },
      {
        id: "tarif",
        title: "Le tarif ne change pas entre les halles et la rue",
        paragraphs: [
          `${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. ${BRAND_NAME} n'ajoute pas de commission au ticket. Les frais de traitement, si le paiement en ligne est activé, sont ceux de Stripe. Une page abandonnée expire au bout de 30 minutes.`,
          "L'équipe suit les commandes avec un code, sans voir l'abonnement. Le son s'active d'un toucher en début de service. L'écran doit rester ouvert.",
          "Lyon et Reims sont le même produit. Le logiciel ne prend pas les réservations. Personne n'est envoyé à Dijon.",
        ],
        links: [
          { href: "/tarif", label: `Le tarif : ${PRICE} après ${TRIAL_DAYS} jours` },
          { href: "/commande-a-table-lyon", label: "La commande à table à Lyon" },
          { href: "/commande-a-table-reims", label: "La commande à table à Reims" },
        ],
      },
    ],
    faq: [
      {
        q: "Un second verre s'ajoute-t-il à la commande du plat ?",
        a: "Non. C'est un nouvel envoi, avec son propre total et le nom de la table. Les deux apparaissent l'un après l'autre en cuisine.",
      },
      {
        q: "Les halles et la rue Musette peuvent-elles avoir la même carte ?",
        a: "Oui si c'est un seul restaurant. Non si ce sont deux adresses : chacune a son compte et son abonnement.",
      },
      {
        q: "Peut-on retirer le plat du jour en cours de service ?",
        a: "Oui, en le passant en rupture. Il disparaît au prochain scan. Les QR codes restent.",
      },
      {
        q: "Faut-il habiter Dijon ?",
        a: `Non. ${TRIAL_DAYS} jours d'essai dans le navigateur, puis ${PRICE} si vous souscrivez. Sans carte à l'inscription.`,
      },
    ],
  }),
  defineCity({
    slug: "clermont-ferrand",
    name: "Clermont-Ferrand",
    region: "Auvergne-Rhône-Alpes",
    metaTitle: "Commande à table à Clermont-Ferrand",
    description: `Commande à table à Clermont-Ferrand : place de Jaude, Montferrand, plat du jour et petite salle. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    h1: "La commande à table à Clermont-Ferrand",
    blurb: "Brasseries de Jaude au déjeuner, petites salles de Montferrand, plat du jour en rupture.",
    intro: `À Clermont-Ferrand, la place de Jaude concentre des brasseries de midi, et Montferrand des salles plus petites dans les rues du bourg. Le plat du jour, truffade ou autre, s'arrête souvent avant la fin du créneau. ${BRAND_NAME} le retire de la carte au prochain scan, sans réimprimer les tables. ${PRICE} après ${TRIAL_DAYS} jours d'essai.`,
    sections: [
      {
        id: "jaude",
        title: "Le déjeuner de Jaude, avec l'écran qui reste ouvert",
        paragraphs: [
          "Le client envoie depuis le QR code. La cuisine reçoit le détail sur un écran qui se recharge toutes les 5 secondes. Il doit rester allumé : ce n'est pas une notification à consulter plus tard. Un toucher en début de service active le son.",
          "Les statuts avancent en cuisine et se lisent sur le téléphone du client. Cela ne raccourcit pas la cuisson. Cela évite un aller-retour pour noter, puis un autre pour annoncer que le plat peut partir.",
          "Un code équipe ouvre cet écran sans le mot de passe du responsable. La carte et l'abonnement restent sur le compte qui a créé le restaurant.",
        ],
        links: [{ href: "/blog/reduire-attente-restaurant", label: "L'attente en salle, sans promesses chiffrées" }],
      },
      {
        id: "montferrand",
        title: "Montferrand : une petite salle, des noms de tables",
        paragraphs: [
          "Dans une salle courte, Table 1 et Table 2 se confondent si la cuisine ne les appelle pas ainsi. Donnez les noms déjà utilisés : Voûte, Terrasse, Fond, Comptoir. Le QR code présélectionne cet emplacement.",
          "Jaude et Montferrand, si ce sont deux adresses, sont deux comptes. La carte de la place n'est pas celle du bourg. Le tarif de chacun est le même.",
          "Il n'y a pas de nombre maximum de tables, et les six tables d'exemple se renomment ou se retirent. Le code survit au changement de libellé, pas à la suppression.",
        ],
        links: [{ href: "/guide/qr-code-tables", label: "Nommer les tables avant d'imprimer" }],
      },
      {
        id: "plat",
        title: "La truffade ou le plat du jour, puis plus rien",
        paragraphs: [
          "Ce sont des lignes de votre carte, pas des fonctions du logiciel. Quand il n'y en a plus, passez la ligne en rupture. Le prochain client ne la voit plus. Le reste du menu reste. Les codes de Jaude restent collés.",
          "La description tient en 200 caractères. Les allergènes se cochent parmi les 14 à déclaration obligatoire. Rien n'est coché d'avance, même sur le menu d'exemple une fois que vous l'avez repris : les cases sont les vôtres.",
          "Les horaires suivent l'heure de Paris. Un mardi seulement le midi, un samedi avec le soir : jusqu'à trois créneaux par jour. Hors créneau, la carte se lit et la commande est refusée.",
        ],
        links: [{ href: "/menu-qr-code-restaurant", label: "Le plat du jour sur le menu QR code" }],
      },
      {
        id: "tarif",
        title: "Encaisser en salle, l'abonnement à part",
        paragraphs: [
          `Sans paiement en ligne, le client commande et règle au comptoir ou à table. C'est le fonctionnement d'ouverture. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription.`,
          `${BRAND_NAME} n'ajoute pas de commission si vous activez Stripe plus tard, et laisse le pourboire fermé tant qu'il n'est pas activé. Les codes ne changent pas ce jour-là. Une page de paiement abandonnée expire au bout de 30 minutes.`,
          "Lyon et Limoges décrivent le même logiciel. Il ne prend pas les réservations. Personne n'est envoyé à Clermont-Ferrand.",
        ],
        links: [
          { href: "/paiement-a-table", label: "Le paiement à table" },
          { href: "/commande-a-table-lyon", label: "La commande à table à Lyon" },
          { href: "/tarif", label: `Le tarif : ${PRICE}` },
        ],
      },
    ],
    faq: [
      {
        q: "Jaude et Montferrand tiennent-ils sur le même compte ?",
        a: "Oui si c'est un seul restaurant. Non si ce sont deux adresses : chacune a sa carte, ses QR codes et son abonnement.",
      },
      {
        q: "Le plat du jour peut-il disparaître sans toucher aux autres plats ?",
        a: "Oui. La rupture concerne la ligne choisie. Le prochain scan ne l'affiche plus. Les codes déjà posés ne changent pas.",
      },
      {
        q: "L'écran cuisine peut-il rester sur un téléphone dans la poche ?",
        a: "Non. La page doit rester affichée. Elle se recharge toutes les 5 secondes. Le son ne part qu'après un toucher sur cet appareil.",
      },
      {
        q: "Faut-il habiter Clermont-Ferrand ?",
        a: `Non. ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription. Le compte se crée dans le navigateur.`,
      },
    ],
  }),
];
