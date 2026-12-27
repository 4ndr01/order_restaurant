# Square Premium · pilote de test

La synchronisation fonctionne dans un seul sens. Une vente servie et entièrement payée est copiée dans Square Sandbox avec un règlement externe et un éventuel pourboire. Les prix incluent les suppléments. Les notes et coordonnées du client restent dans We Good Kim.

## Préparer une instance de test isolée

1. Utiliser une base de test dédiée, avec des ventes fictives uniquement. Initialiser le schéma habituel puis appliquer db/migrations/20261227190000_square_test_exports.sql sur cette base.
2. Utiliser STRIPE_SECRET_KEY de test, STRIPE_PRICE_ID Standard et un STRIPE_PREMIUM_PRICE_ID distinct de test. Associer ce dernier à un abonnement actif de test du client plateforme du restaurant pilote. Vérifier la synchronisation du webhook. Le restaurant doit être hors démo avec un compte connecté Stripe de test. Le checkout public continue de proposer uniquement Standard.
3. Définir côté serveur SQUARE_TEST_RESTAURANT_ID, SQUARE_TEST_START_UTC (date ISO UTC terminée par Z), SQUARE_SANDBOX_LOCATION_ID (établissement en euros), SQUARE_SANDBOX_TOKEN et CRON_SECRET. Conserver les secrets dans le gestionnaire de secrets de test. Ne pas changer de destination sur une base déjà synchronisée.
4. Appeler POST /api/cron/square avec Authorization Bearer et le secret du cron. Chaque appel traite au plus deux ventes depuis la date choisie. Contrôler le total et le pourboire dans la sandbox, puis rejouer pour vérifier l'absence de doublon. Tester aussi le passage à Standard (403) et l'absence de secret (401).
5. Pour arrêter, désactiver le planificateur et retirer le jeton Square. Aucun appel n'est effectué par le parcours client.

## Limites avant commercialisation

Le pilote n'ouvre aucune souscription Premium. Le tarif, le parcours d'achat et l'affichage du plan restent à définir. Aucun compte de production n'est pris en charge. Prévoir OAuth par restaurant, rapprochement des taxes, options et articles, annulations et remboursements après export. Une vente en échec reste en tête de file. Si deux ventes bloquent, suspendre le cron et rapprocher manuellement les identifiants avant reprise. Prévoir une file avec temporisation et suivi des erreurs avant de passer à plusieurs restaurants.
