# Console mobile Square Sandbox

Service Node indépendant de Next.js, sans base de données. Dans Render, choisir la région Frankfurt et l’offre gratuite, sans déploiement automatique.

- Racine du service `scripts/pos`
- Build `node --test register.test.mjs sandbox.test.mjs`
- Démarrage `node serve.mjs`
- Santé `/healthz`

Dans Environment, définir SQUARE_SANDBOX_TOKEN avec le jeton du compte de test français et POS_TEST_PASSWORD avec un mot de passe unique généré aléatoirement (au moins 16 caractères ASCII sans espace). Ne jamais entrer le jeton Square dans le formulaire web. Si plusieurs établissements français actifs sont disponibles, définir aussi SQUARE_SANDBOX_LOCATION.

Le formulaire est public. La connexion, les commandes fictives et leur historique exigent le mot de passe. Le navigateur conserve ce mot de passe en mémoire jusqu’au rechargement. L’historique des 20 dernières confirmations disparaît au redémarrage ou à la mise en veille. Les commandes restent dans Square Sandbox. Le service ne lit aucun ticket de production et ne débite rien.
