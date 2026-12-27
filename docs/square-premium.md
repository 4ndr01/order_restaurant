# Square Premium · pilote de test

La synchronisation fonctionne dans un seul sens. Une vente servie et entièrement payée est copiée dans Square Sandbox avec un règlement externe et un éventuel pourboire. Les prix incluent les suppléments. Les notes et coordonnées du client restent dans We Good Kim.

## Préparer une instance de test isolée

1. Utiliser une base de test dédiée, avec des ventes fictives uniquement. Initialiser le schéma habituel puis appliquer db/migrations/20261227190000_square_test_exports.sql sur cette base.
2. Utiliser STRIPE_SECRET_KEY de test, STRIPE_PRICE_ID Standard et un STRIPE_PREMIUM_PRICE_ID distinct de test (49 € HT par mois, EUR, prix unitaire fixe hors taxe, TVA 20 % ajoutée par Checkout, soit 58,80 € TTC). Sur la page Abonnement du restaurant pilote sans abonnement, choisir « Tester Premium ». À la fin de l’essai, vérifier que le statut de test est actif. Vérifier la synchronisation du webhook. Le restaurant doit être hors démo avec un compte connecté Stripe de test. Le checkout public continue de proposer uniquement Standard.
3. Définir côté serveur SQUARE_TEST_RESTAURANT_ID, SQUARE_TEST_START_UTC (date ISO UTC terminée par Z), SQUARE_SANDBOX_LOCATION_ID (établissement en euros), SQUARE_SANDBOX_TOKEN et CRON_SECRET. Conserver les secrets dans le gestionnaire de secrets de test. Ne pas changer de destination sur une base déjà synchronisée.
4. Appeler POST /api/cron/square avec Authorization Bearer et le secret du cron. Chaque appel traite au plus deux ventes depuis la date choisie. Contrôler le total et le pourboire dans la sandbox, puis rejouer pour vérifier l'absence de doublon. Tester aussi le passage à Standard (403) et l'absence de secret (401).
5. Pour arrêter, désactiver le planificateur et retirer le jeton Square. Aucun appel n'est effectué par le parcours client.

## Limites avant commercialisation

Le pilote limite la souscription Premium au restaurant de test. La page tarif annonce le prix sans ouvrir la vente. Aucun compte de production n'est pris en charge. Prévoir OAuth par restaurant, rapprochement des taxes, options et articles, annulations et remboursements après export. Une vente en échec reste en tête de file. Si deux ventes bloquent, suspendre le cron et rapprocher manuellement les identifiants avant reprise. Prévoir une file avec temporisation et suivi des erreurs avant de passer à plusieurs restaurants.
