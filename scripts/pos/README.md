# Essayer la caisse sans matériel

Avec Node 20.9 ou plus récent, depuis la racine du dépôt, sans installation de dépendances.

```sh
node scripts/pos/demo.mjs
node --test scripts/pos/register.test.mjs
```

La commande de 25 € de la terrasse 4 part vers une caisse en mémoire. La caisse ouvre ensuite elle-même une autre addition de 32,40 € sur la table 7. Le script simule la lecture du QR et le règlement intégral. Aucune donnée ne persiste. Les tests simulent aussi les réponses HTTP de Square.

## Essai facultatif sur Square Sandbox

Créer un compte de test français dans la [console Square](https://developer.squareup.com/apps). Configurer SQUARE_SANDBOX_TOKEN et SQUARE_SANDBOX_LOCATION dans l’environnement local du processus, en utilisant le jeton et l’identifiant d’établissement de test. Garder les secrets hors du dépôt. Utiliser uniquement des données fictives.

```sh
node scripts/pos/demo.mjs --square
```

Chaque exécution crée une nouvelle commande fictive de 25 € sans paiement ni instruction de préparation, puis la relit par identifiant. Le test vérifie l’établissement, la référence, la devise, le total et l’état OPEN. Il ne valide ni l’affichage en caisse ni l’accès aux notes créées dans Square Restaurants. Le nom de table est un libellé, pas une association à une table du plan de salle.

## Avant tout raccordement réel

- Vérifier auprès de Square les accès aux tickets ouverts, le rattachement aux tables, le traitement des paiements externes et la tarification. Sans ces garanties, laisser le règlement désactivé.
- Autoriser chaque établissement via OAuth. Déduire le restaurant et la table côté serveur. Un QR permanent ne suffit pas pour autoriser l’accès à une addition.
- Utiliser des commandes serveur validées. Prévoir la correspondance catalogue, TVA, notes cuisine, remboursements et paiements partiels. Le prototype accepte uniquement les commandes non encaissées, sans pourboire.
- Persister les références et les tentatives. Revalider et réserver le solde avant encaissement, confirmer le paiement côté serveur et rapprocher les événements avec la caisse. Prévoir la reprise si la caisse est indisponible après le débit.

[Limites de la sandbox](https://developer.squareup.com/docs/devtools/sandbox/overview) · [API de commandes](https://developer.squareup.com/docs/orders-api/what-it-does)
