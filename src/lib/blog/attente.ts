import { BRAND_NAME, PRICE, TRIAL_DAYS, definePost } from "./types";

export const attente = definePost({
  slug: "reduire-attente-restaurant",
  title: "Réduire l'attente au restaurant",
  description:
    "L'attente pour commander et l'attente de l'addition ne sont pas le temps de cuisson. Ce qu'une commande à table peut enlever, et ce qu'elle ne promet pas.",
  intro: `On parle souvent de « réduire l'attente » comme si un logiciel raccourcissait la cuisson. Ce n'est pas le cas. Un plat met le temps qu'il met. Ce qu'une commande à table peut changer, ce sont d'autres minutes : celles passées à attendre qu'on vienne noter, celles passées à attendre l'addition, et parfois l'incertitude du client qui ne sait pas si sa commande a été vue. ${BRAND_NAME} agit sur ces trois points, et sur aucun autre. Cet article ne donne pas de pourcentage. Nous n'en mesurons pas de publiable, et un chiffre inventé ne dirait rien d'une salle réelle.`,
  sections: [
    {
      id: "deux-attentes",
      title: "Deux attentes qui ne sont pas la cuisine",
      paragraphs: [
        "La première commence quand le client est assis et que personne n'est encore venu. Sur une terrasse longue, ou le midi avec une petite équipe, ce délai n'est pas un choix : la personne qui prend les commandes est aussi celle qui porte les plats, ou qui tient le passe. Chaque table supplémentaire allonge la file des tables non notées.",
        "La seconde commence quand le repas est fini. Il faut repasser, calculer ou éditer l'addition, revenir avec, puis parfois revenir encore avec le terminal. Le client est prêt à partir. La salle, elle, est déjà sur les tables suivantes. Ces minutes-là ne font pas la qualité du plat. Elles font la fin du service.",
        "Entre les deux, il y a le temps de préparation. Le logiciel ne le touche pas. Il ne réorganise pas les feux, il ne dit pas dans quel ordre lancer les tables, et il ne remplace pas quelqu'un qui dresse les assiettes. Promettre le contraire serait faux.",
      ],
    },
    {
      id: "noter",
      title: "Noter sans faire le tour",
      paragraphs: [
        "Le QR code déplace la prise de commande sur le téléphone du client. Il lit la carte, choisit, envoie. La cuisine reçoit le détail sur un écran qui doit rester ouvert, rechargé toutes les 5 secondes. Un toucher en début de service active le son. Ensuite, une commande nouvelle peut sonner. La salle n'a plus à revenir avec un carnet pour cette table, à ce moment-là.",
        "Le détail compte autant que la vitesse. Les options que vous avez créées, une cuisson ou un supplément, et la précision libre jusqu'à 300 caractères, arrivent écrites. On relit moins. On devine moins. Cela ne supprime pas les questions orales : un client qui hésite, ou qui veut un conseil, parle encore à quelqu'un. Le code ne tient pas ce rôle.",
        "Sans paiement en ligne, l'envoi part tout de suite, au statut « Reçue ». La cuisine peut commencer. C'est le cas le plus direct quand l'objectif est de ne plus attendre pour noter. Le paiement en ligne, lui, ajoute une étape avant la cuisine : la commande n'arrive qu'une fois payée. Il raccourcit plutôt la fin du repas que le début.",
      ],
      links: [{ href: "/commande-a-table-qr-code", label: "Le parcours de commande à table" }],
    },
    {
      id: "addition",
      title: "L'addition qu'on n'apporte plus, si le client a payé en ligne",
      paragraphs: [
        "Si le paiement en ligne est activé, le client paie en envoyant. La page demande le total de la commande, rien d'autre. Il n'attend pas qu'on lui apporte la note pour ce ticket. La cuisine ne voit la commande qu'après la confirmation de Stripe, sur le compte du restaurant. Pour une table qui ne reprendra pas un autre envoi, la fin du repas n'a plus ce passage.",
        "Ce n'est pas magique pour une table qui commande en plusieurs fois. Chaque envoi est une commande, avec son total. Un dessert plus tard est un nouveau paiement si le paiement en ligne est actif, ou un nouvel envoi à régler en salle s'il ne l'est pas. Le logiciel ne tient pas une note ouverte qui se clôt une seule fois en fin de soirée.",
        "Une page de paiement abandonnée expire au bout de 30 minutes et n'entre pas en cuisine. Le client qui n'est pas allé au bout n'a pas « presque commandé » : il n'a pas commandé. La salle ne prépare pas un plat pour une page restée ouverte.",
      ],
      links: [{ href: "/paiement-a-table", label: "Payer sans attendre l'addition" }],
    },
    {
      id: "suivi",
      title: "Savoir où en est le plat",
      paragraphs: [
        "Une partie de l'attente ressentie vient de ne pas savoir. La commande est-elle vue ? Est-elle en préparation ? Le client qui n'a aucune nouvelle rappelle, ou fait signe. La page de suivi reprend les mots que la cuisine choisit : en préparation, prête, servie. Elle se recharge au même rythme que l'écran, toutes les 5 secondes, tant qu'elle est ouverte.",
        "Cela ne livre pas le plat. « Prête » veut dire que la cuisine l'a marquée prête, pas que l'assiette est sur la table. Il faut encore quelqu'un pour l'apporter, sauf au comptoir où le client vient la chercher. Le statut évite la question « est-ce que vous nous avez oubliés ? ». Il ne remplace pas le service à table.",
        "L'écran doit rester visible en cuisine pour que ces mots avancent. Un téléphone dans une poche ne suffit pas. Si personne ne met à jour le statut, le client reste sur « Reçue ». L'outil montre l'état que la salle saisit. Il ne le devine pas.",
      ],
    },
    {
      id: "pas-ca",
      title: "Ce qui ne raccourcit pas",
      paragraphs: [
        "Les réservations ne sont pas dans le produit. Une salle qui fait attendre parce que le carnet est plein, ou parce que les tables ne se libèrent pas, ne règle pas cela avec un QR code. Le client commande une fois assis. Les places se gèrent comme elles se géraient déjà. Il n'y a pas de file d'attente numérique, ni de plan de salle.",
        "Un groupe qui hésite longtemps sur la carte hésite aussi sur un téléphone. La description est limitée à 200 caractères : elle éclaire un plat, elle ne remplace pas un conseil. Les allergènes affichés évitent certaines questions, pas toutes. Un doute sur une trace ou une cuisson se règle encore en parlant.",
        "Couper les commandes, ou laisser un plat en rupture, évite plutôt une attente inutile : celle d'un client qui commanderait un plat fini, ou qui enverrait après la fin du service. Hors créneau, la carte reste lisible et rien ne part. Le client voit que ce n'est pas le moment, au lieu d'attendre une confirmation qui ne viendra pas.",
      ],
      links: [{ href: "/blog/commande-a-table-qr-code", label: "Le guide de la commande par QR code" }],
    },
    {
      id: "petite-equipe",
      title: "Une petite équipe, un essai, pas une promesse",
      paragraphs: [
        "Le cas le plus lisible est le midi avec peu de personnes. La prise de commande quitte le carnet. Le passe garde l'écran ouvert. Les plats en rupture disparaissent sans qu'on annonce à chaque table que c'est fini. Le paiement peut rester en salle : l'attente de l'addition, elle, ne change pas tant que Stripe n'est pas activé. Il faut choisir quel délai on veut traiter.",
        `Rien de tout cela ne se chiffre à l'avance pour votre salle. Le nombre de tables, la distance entre la terrasse et la cuisine, l'habitude des clients : le logiciel ne les connaît pas. ${BRAND_NAME} fournit le parcours, à ${PRICE} après ${TRIAL_DAYS} jours d'essai, sans carte à l'inscription et sans personne envoyée sur place. L'essai sert à voir, sur vos propres services, si les allers-retours qui vous pèsent sont bien ceux que l'outil enlève.`,
        "On peut suivre une commande dans la démo avant d'ouvrir un compte. Les pages des villes décrivent le même produit pour des rythmes différents : un soir qui s'étire n'est pas un déjeuner de petite équipe. Le mécanisme, lui, ne change pas.",
      ],
      links: [
        { href: "/demo", label: "Suivre une commande dans la démo" },
        { href: "/signup", label: `Essayer ${TRIAL_DAYS} jours` },
        { href: "/commande-a-table-laval", label: "Le midi, dans une petite équipe" },
        { href: "/blog/choisir-solution-commande-a-table", label: "Choisir une solution de commande à table" },
      ],
    },
  ],
});
