import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const allergenes = definePost({
  slug: "menu-digital-allergenes",
  title: "Menu digital et allergènes",
  description:
    "Ce qu'un menu QR code peut afficher sur les allergènes, ce qu'il ne vérifie pas, et pourquoi le restaurant reste responsable de l'information donnée.",
  intro: `Un menu sur téléphone peut montrer les allergènes d'un plat avant que le client ne commande. C'est utile, et ce n'est pas une garantie juridique automatique. Les textes qui encadrent l'information du consommateur existent. Leur application à un plat servi à table dépend de la situation, et elle reste à la charge du restaurant. Cet article explique ce que ${BRAND_NAME} affiche, ce qu'il ne fait pas, et les points sur lesquels il faut rester prudent. Ce n'est pas un conseil juridique. Pour la règle applicable à votre carte, les textes en vigueur et la DGCCRF priment sur cette page.`,
  sections: [
    {
      id: "inco",
      title: "Le règlement INCO et les 14 allergènes",
      paragraphs: [
        "Le règlement européen (UE) n° 1169/2011, souvent appelé INCO, liste en annexe II quatorze substances ou produits qui provoquent des allergies ou des intolérances et qui doivent être portés à la connaissance du consommateur. Ce sont ceux que le logiciel propose de cocher : gluten, crustacés, œufs, poissons, arachides, soja, lait, fruits à coque, céleri, moutarde, sésame, sulfites, lupin et mollusques. La liste du produit suit cette annexe. Elle n'en ajoute pas, et elle n'en retire pas.",
        "Pour un aliment préemballé, l'information est en principe sur l'étiquette. Un plat préparé et servi au restaurant n'est pas dans ce cas : c'est une denrée non préemballée. Le règlement renvoie alors aux États membres pour les moyens de cette information. En France, des textes précisent comment elle est donnée. Ils ont pu être complétés ou éclairés depuis leur publication. Les citer de mémoire comme s'ils suffisaient à trancher un cas particulier serait imprudent. Le bon réflexe est de vérifier le texte actuel auprès des sources officielles, notamment la direction générale de la concurrence, de la consommation et de la répression des fraudes.",
        "Cet article ne dit donc pas « cochez ces cases et vous êtes en règle ». Il dit : le menu peut afficher, plat par plat, les allergènes que vous déclarez, parmi ces quatorze. La déclaration, son exactitude et le moyen de la tenir à jour vous appartiennent.",
      ],
    },
    {
      id: "ecran",
      title: "Ce que le client voit sur le menu",
      paragraphs: [
        "Dans la carte, chaque plat a ses cases. Celles que vous cochez sont listées à côté du plat, avant que le client ne l'ajoute au panier, et donc avant l'envoi. Un plat sans case cochée n'affiche pas d'allergène. Le logiciel ne remplit rien tout seul, ni à partir du nom du plat, ni à partir d'une photo, ni à partir d'un menu d'exemple une fois que vous l'avez repris. Le menu créé à l'inscription contient des allergènes d'illustration : il est fait pour être remplacé, pas pour être servi tel quel.",
        "La description, limitée à 200 caractères, peut préciser autre chose que la case : une garniture, une sauce, un mode de préparation. Elle ne se substitue pas aux cases. Si l'information importante n'est que dans la description, elle dépend de ce que le client lit. Les cases, elles, sont le chemin prévu pour les quatorze de l'annexe.",
        "Le client voit la liste au moment où il compose sa commande. S'il revient plus tard, il voit la liste du moment, pas une image imprimée la semaine précédente. Un plat modifié, ou retiré parce qu'il est en rupture, est celui du prochain scan. Cela vaut pour le prix comme pour les allergènes.",
      ],
      links: [{ href: "/menu-qr-code-restaurant", label: "Le menu QR code, prix et allergènes" }],
    },
    {
      id: "pas-ca",
      title: "Ce que les cases ne disent pas",
      paragraphs: [
        "Une case cochée signifie que le restaurant déclare la présence de cet allergène dans le plat. Elle ne décrit pas les traces, le contact en cuisine, une huile partagée, un plan de travail ou une friteuse commune. Le produit n'a pas de champ « peut contenir ». Si vous voulez signaler un risque de contact, la description peut le porter, dans la limite de 200 caractères, ou la salle le dit de vive voix. Ni l'un ni l'autre n'est rédigé par le logiciel.",
        "Le logiciel n'analyse pas les fiches techniques des fournisseurs, ne lit pas les étiquettes, et ne met pas à jour les cases quand une recette change. Si la sauce n'est plus la même, les cases restent celles du dernier enregistrement jusqu'à ce que quelqu'un les modifie. Une carte papier a le même défaut si on ne la réimprime pas. La différence, ici, est qu'un changement saisi est visible au scan suivant, sans nouveau carton sur les tables.",
        "Les quantités, les options et la précision du client ne recalculent pas les allergènes. Une option « sauce en plus » n'ajoute pas une case toute seule. Si cette sauce contient un allergène qui n'est pas déjà indiqué sur le plat, c'est à la carte de le dire, dans la description de l'option ou du plat, selon ce que vous avez prévu. Le contrôle reste manuel.",
      ],
    },
    {
      id: "salle",
      title: "Le menu ne remplace pas la salle",
      paragraphs: [
        "Un client allergique pose souvent une question que la liste ne tranche pas : la garniture du jour, le bouillon, le pain servi à part, le dessert dont la recette a changé le matin. Le personnel doit pouvoir répondre. Le QR code ne tient pas le rôle de la personne en salle, et il ne doit pas être présenté comme tel. Afficher une liste fausse serait pire que de ne rien afficher : le client peut s'y fier.",
        "C'est pour cela que les conditions d'utilisation rappellent que le restaurant est responsable de l'information donnée sur ses plats, au même titre que de ses prix. Le logiciel est l'affichage. Il n'est pas l'auteur de la recette. En cas de doute au moment de commander, la page de commande indique aussi que les allergènes sont ceux déclarés par le restaurant.",
        "Garder la carte à jour suppose un geste simple et régulier : quand la recette change, les cases changent avant le service, pas après la première question d'un client. Le plat en rupture, lui, évite de vendre une préparation dont vous ne pouvez plus garantir la composition du jour, parce qu'elle n'est plus servie.",
      ],
      links: [{ href: "/cgu", label: "La responsabilité sur les contenus, dans les conditions" }],
    },
    {
      id: "prudent",
      title: "Rester prudent sur ce qu'on affirme",
      paragraphs: [
        "Trois formulations sont à éviter sur une carte, qu'elle soit papier ou numérique. « Sans allergène », si les cases sont vides : une case vide veut dire que rien n'a été coché, pas qu'une analyse a eu lieu. « Convient à tel régime », si vous n'avez pas vérifié l'ensemble du plat, garniture comprise. « Traçabilité garantie par le logiciel », qui serait faux : aucune traçabilité de lot n'est faite ici.",
        "À l'inverse, une liste courte et tenue, limitée aux quatorze substances, datée par le fait qu'elle est celle du scan, est un support clair. Elle se relit avant le service comme on relit une ardoise. Elle se corrige sans réimprimer les tables. Elle ne dispense pas de former les personnes qui répondent aux questions.",
        "Si un texte officiel contredit une phrase de cet article, c'est le texte officiel qui s'applique. La réglementation de l'information du consommateur n'est pas figée dans une page de blog. Nous décrivons le fonctionnement du menu au moment où cette page est écrite, pas l'état futur des décrets.",
      ],
    },
    {
      id: "pratique",
      title: "Mettre les cases avant d'imprimer les codes",
      paragraphs: [
        `Le menu d'exemple et les six tables existent dès l'inscription, pour que le compte ne soit pas vide. Les allergènes d'illustration ne sont pas les vôtres. Remplacez les plats, relisez les cases, puis seulement imprimez. L'essai de ${TRIAL_DAYS} jours ne demande pas de carte bancaire. Ensuite, l'abonnement est de ${PRICE}. Les allergènes, les photos et les QR codes sont dans ce même abonnement, pas dans une option à part.`,
        "Le client les voit dans le même parcours que le prix, que le paiement en ligne soit activé ou non. Payer sur le téléphone ne change pas la liste. Commander et régler en salle non plus. La liste est sur la carte, en amont de l'envoi.",
        `${BRAND_NAME} n'envoie personne relire votre carte. La relecture est le travail de la salle, à Lyon comme à Nantes ou dans une ville sans page dédiée. La démo montre des plats d'exemple, avec leurs mentions d'illustration : elle ne montre pas votre recette.`,
      ],
      links: [
        { href: "/guide/qr-code-tables", label: "Imprimer les codes une fois la carte prête" },
        { href: "/blog/commande-a-table-qr-code", label: "Le guide de la commande à table" },
        { href: "/signup", label: "Créer la carte dans un essai" },
      ],
    },
  ],
});
