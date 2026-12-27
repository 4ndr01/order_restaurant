# order_restaurant

Plateforme de commande à table par QR code, ouverte à **plusieurs restaurants indépendants**. Chaque restaurateur crée son compte, obtient son propre menu et ses propres QR codes, et ne voit jamais les données des autres. Le client scanne le QR code de sa table, commande depuis son téléphone, et suit la préparation en direct. La cuisine voit arriver les commandes sur un écran dédié.

Construit avec **Next.js 16** (App Router), TypeScript et Tailwind CSS. Les données sont stockées dans Postgres, avec un cloisonnement strict entre restaurants au niveau de chaque requête.

## Démarrage

```bash
npm install
cp .env.example .env.local   # puis renseignez DATABASE_URL et SESSION_SECRET
npm run dev
```

Le site est disponible sur http://localhost:3000. Sans `DATABASE_URL` ou `SESSION_SECRET`, le serveur refuse de démarrer avec un message explicite — voir [Données](#données) pour obtenir une base gratuite en quelques minutes.

## Pensé pour le mobile

Le client commande depuis son téléphone, debout ou attablé : toutes les pages sont dessinées d'abord pour un écran de téléphone, et le personnel peut aussi tenir le service depuis un mobile.

- mise en page fluide sans jamais de défilement horizontal, testée de 320 px à l'écran large
- cibles tactiles d'au moins 44 px (boutons, quantités, navigation)
- panier en feuille glissante, avec bouton de validation toujours visible en bas
- respect des encoches et de la barre d'accueil iPhone (`viewport-fit=cover` + `env(safe-area-inset-bottom)`)
- champs de saisie à 16 px pour éviter le zoom automatique d'iOS

## Multi-restaurants

Chaque restaurant a sa propre adresse : `/r/<slug>/...`. Un restaurateur s'inscrit sur `/signup` (nom du restaurant, adresse, email, mot de passe), et obtient immédiatement un menu d'exemple modifiable, six tables, et son espace de gestion.

**Le cloisonnement des données ne repose jamais sur l'URL.** Toutes les routes d'administration identifient le restaurant via la session de connexion (cookie signé), jamais via un identifiant fourni par le client — un restaurateur ne peut donc jamais agir sur les données d'un autre, même en modifiant l'adresse dans son navigateur. C'est vérifié par un test d'isolation (deux restaurants créés, commande de l'un testée injoignable par l'autre via trois angles différents : liste des commandes, accès direct par identifiant, changement de statut).

## Les quatre parcours

### 1. Le client (public)

| Page | Rôle |
| --- | --- |
| `/r/<slug>/table/[id]` | Menu avec la table déjà sélectionnée — c'est la cible des QR codes |
| `/r/<slug>/menu` | Même menu, sans table (vente à emporter / comptoir) |
| `/r/<slug>/commande/[id]` | Suivi en direct : reçue → en préparation → prête → servie |

Le panier permet d'ajuster les quantités et d'ajouter une précision pour la cuisine (allergies, cuisson). Les prix sont recalculés côté serveur à la validation, jamais repris du navigateur.

### 2. La cuisine (`/r/<slug>/admin/cuisine`)

Les commandes en cours s'affichent avec la table, l'heure, le détail des plats et la note du client. Un bouton fait avancer la commande d'un statut au suivant. La liste se rafraîchit toutes les 5 secondes pendant le service, avec toutes les commandes actives et les commandes terminées sur les sept derniers jours. L’export du responsable conserve l’accès à l’historique complet.

### 3. La gestion (`/r/<slug>/admin`)

- `.../menu` — ajouter/modifier/supprimer des plats et des catégories, signaler une rupture en un clic
- `.../tables` — créer les tables, **générer et imprimer un QR code par table**

### 4. L'inscription (`/signup`, `/login`)

Créer un compte crée aussi le restaurant associé (nom, slug unique, menu de démarrage). Le propriétaire arrive ensuite sur le guide `/r/<slug>/admin/demarrage` : carte, tables et QR codes, mode de paiement puis préparation du service. Les confirmations du guide sont conservées sur son navigateur, par restaurant ; aucune nouvelle donnée de progression n’est stockée en base. Les confirmations ne modifient pas les réglages, un restaurateur peut passer le guide et le rouvrir ensuite. La connexion se fait par email/mot de passe (mot de passe haché avec scrypt, jamais stocké en clair).

## Les QR codes

Sur `.../admin/tables`, chaque table affiche son QR code, généré côté serveur en PNG, pointant vers `/r/<slug>/table/<id>`. Le champ « Adresse publique du site » définit l'URL encodée. En production il est prérempli avec `https://wegood.kim` (ou avec `NEXT_PUBLIC_BASE_URL` si cette variable est définie au build). En local, sans cette variable, l'adresse est celle de la requête.

Le bouton **Imprimer les QR codes** ouvre une mise en page épurée (2 QR codes par ligne, sans la navigation) à découper et poser sur les tables.

Les pages ouvertes sur `https://order-restaurant-1.onrender.com` répondent par une redirection permanente vers `https://wegood.kim`. Les routes `/api`, dont le webhook Stripe, restent disponibles sur les deux hôtes.

## Authentification

- **Restaurateurs** : compte email/mot de passe, session en cookie signé (JWT, `jose`) valable 30 jours. `src/proxy.ts` vérifie la session sur toutes les routes `/r/<slug>/admin/*` (redirection vers `/login` si absente, vers le bon restaurant si le slug de l'URL ne correspond pas à la session) et sur `/api/admin/*`.
- **Mots de passe** : hachés avec `scrypt` (`node:crypto`, sans dépendance native) et comparés en temps constant.
- **Identifiants** (`createId`) : tirés de `randomBytes`, 96 bits d'entropie. Important car l'identifiant d'une commande sert de jeton d'accès à sa page de suivi.
- **Limitation de débit** (`src/lib/rate-limit.ts`, en mémoire) : 5 tentatives de connexion par minute et par IP contre la force brute ; 30 commandes par minute et par IP, volontairement large car tous les clients du wifi d'une salle partagent la même adresse — un coup de feu doit passer, seul l'abus automatisé est arrêté.
- **Mot de passe oublié** : `/mot-de-passe-oublie` envoie un lien valable une heure (email via [Resend](https://resend.com), `RESEND_API_KEY`). Seule l'empreinte du jeton est stockée, jamais le jeton ; il est à usage unique et les autres jetons du compte sont invalidés à la réinitialisation. La réponse est identique que l'email existe ou non, pour ne pas révéler qui est inscrit.
  - ⚠️ Avec l'expéditeur de test `onboarding@resend.dev`, Resend n'accepte d'envoyer qu'à l'adresse du titulaire du compte Resend. Pour que les restaurateurs reçoivent réellement leur lien, il faut vérifier un domaine dans Resend et mettre `EMAIL_FROM` sur une adresse de ce domaine.
  - Les sessions ouvertes sont invalidées après une modification du mot de passe ou du code équipe : chaque session est comparée à l’empreinte actuelle côté serveur.
- **Fin d'essai** : deux emails au responsable, une seule fois chacun. Trois jours avant la fin (calendrier de Paris, et jusqu'à l'heure de fin si le passage a été manqué), puis pendant 48 h après `trial_ends_at`. Pas d'envoi si un abonnement est déjà engagé dans le mode Stripe courant (actif, essai Stripe, pause, impayé). Le lien mène à `/r/<slug>/admin/abonnement`, sur `NEXT_PUBLIC_BASE_URL` ou `https://wegood.kim`.
  - Le service gratuit sur Render s'endort sans visite, donc un cron du tableau Render (offre payante) n'est pas utilisé. Une fois par jour, un planificateur externe envoie `POST /api/cron/trial-emails` avec `Authorization: Bearer` (ou l'en-tête `x-cron-secret`) égal à `CRON_SECRET`. Vers 18 h, heure de Paris, le message du jour J part le jour même pour les essais déjà clos, et le lendemain pour ceux qui se terminent plus tard.
  - Si cet appel manque, l'ouverture de l'espace restaurant par le responsable refait le même contrôle pour son restaurant. Le restaurant de démonstration (`is_demo`) n'est jamais inclus.
  - Variables : `CRON_SECRET`, et celles déjà utilisées pour le courrier (`RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_BASE_URL`).
- L’inscription est atomique (restaurant, propriétaire, menu et tables initiales), avec limitation de débit par IP et globale sur l’instance. La vérification de l’email ne bloque pas la prise en main. Un propriétaire par restaurant ; un code équipe permet l’accès cuisine.
- L’équipe ne reçoit que les données utiles à la préparation (articles, options, table, notes et statut), sans les montants ni l’email client. Les remboursements et la gestion du partage d’addition restent réservés au responsable.

## Données

Schéma relationnel Postgres, chaque table rattachée à `restaurant_id` : `restaurants`, `restaurant_owners`, `categories`, `menu_items`, `restaurant_tables`, `orders`. Créé automatiquement au premier démarrage (`src/lib/db.ts`).

**Obtenir une base gratuite (recommandé : [Neon](https://neon.tech))** :
1. Créez un compte (connexion GitHub possible) et un projet.
2. Copiez la chaîne de connexion fournie dans `DATABASE_URL` (`.env.local` en local, variable d'environnement du service en production — sur Render : *Settings → Environment*).

Toute base Postgres standard fonctionne (Render Postgres, Supabase, un VPS avec Postgres installé...).

La numérotation des commandes (n° 001, 002...) est propre à chaque restaurant et protégée par un verrou consultatif (`pg_advisory_xact_lock`) scopé à son `restaurant_id` : deux commandes du même restaurant ne reçoivent jamais le même numéro, sans bloquer les autres restaurants entre eux. Les données survivent aux redéploiements, contrairement à un stockage sur fichier local.

## Structure

```
src/
  app/
    page.tsx              page d'accueil (marketing, inscription/connexion)
    signup/, login/        inscription et connexion
    r/[slug]/
      table/[id]/, menu/   menu client via QR code ou sans table
      commande/[id]/       suivi de commande
      admin/                cuisine, menu, tables (protégé, scopé par session)
    api/
      auth/                signup, login, logout
      r/[slug]/orders/     commandes publiques (passer, suivre) — scopées par slug
      admin/                menu, catégories, tables, QR, statuts — scopées par session
      cron/trial-emails    rappels de fin d'essai, POST protégé par CRON_SECRET
  components/              OrderBoard, OrderTracker, KitchenBoard, MenuManager, TablesManager,
                           SignupForm, LoginForm, LogoutButton
  lib/
    db.ts                  client Postgres + schéma
    repo.ts                toutes les requêtes métier (scopées par restaurant_id)
    auth.ts, password.ts, session.ts   comptes, hachage, cookies de session
    seed.ts                menu de démarrage pour un nouveau restaurant
    base-url.ts, types.ts, format.ts, client.ts, slug.ts
  proxy.ts                 vérifie la session sur /r/[slug]/admin/* et /api/admin/*
```

## Démonstration publique

Une carte fictive, **Le Bistrot (démo)**, permet d'essayer le parcours QR sans compte : `/demo` explique, `/r/demo/menu` est la carte, `/r/demo/cuisine` est l'écran cuisine en lecture seule. Le slug par défaut est `demo` (`DEMO_RESTAURANT_SLUG` pour en choisir un autre).

Un tutoriel en six bulles (menu, ajout d'un plat, options et allergènes, validation, cuisine, inscription) s'affiche seulement sur cette démo. « Passer » le ferme, « Revoir le tutoriel » le relance. Il ne charge aucune librairie supplémentaire.

Le restaurant est marqué `is_demo`. Cette colonne, ajoutée au démarrage (`ADD COLUMN IF NOT EXISTS`), est la seule exemption :

- les commandes restent ouvertes même si l'essai est terminé (`describeAccess`) ;
- aucun paiement Stripe n'est créé : la commande part en cuisine avec un règlement au comptoir ;
- les emails de fin d'essai ne partent pas ;
- les commandes de plus de 24 heures sont effacées ;
- l'adresse email saisie sur la carte n'est pas enregistrée.

Le seed est idempotent. Il ne convertit jamais un restaurant déjà inscrit sous ce slug.

```bash
# DATABASE_URL du Postgres visé (production ou local). Ne pas committer la chaîne.
DATABASE_URL="postgresql://..." npm run seed:demo
```

Sans variable dans le shell, le script lit `.env.local` puis `.env`. Le premier affichage de `/demo` ou de la carte lance le même seed si le slug est libre : utile si le script n'a pas été lancé, mais le script montre tout de suite un slug déjà pris.

La page `/contact` donne `contact@wegood.kim` (lien `mailto`) et un formulaire. Le message part avec Resend (`RESEND_API_KEY`, expéditeur `EMAIL_FROM`) vers cette adresse, avec un champ caché et une limite de 5 envois par heure et par adresse IP. `EMAIL_FROM` doit être une adresse d'un domaine vérifié dans Resend, sinon Resend refuse l'envoi vers `contact@wegood.kim`. Le lien `mailto` reste utilisable dans tous les cas.

## Scripts

```bash
npm run dev       # développement
npm run build     # build de production
npm run start     # serveur de production
npm run lint      # ESLint
npm run seed:demo # crée ou met à jour le restaurant de démonstration
```


## Vérifications automatiques

```bash
npm ci
npm run lint
npx next typegen
npx tsc --noEmit
npm test
npm run build
```

Les tests utilisent Node 24 (chargeur TypeScript natif et JSX via TypeScript). Les tests d’intégration requièrent un `DATABASE_URL` pointant sur une base **jetable de test**, jamais sur Neon de production. GitHub Actions crée une instance PostgreSQL isolée pour les vérifications de chaque PR vers `main`.


## Import de menu par IA (optionnel)

Le responsable peut importer une photo JPG/PNG/WebP ou un PDF (8 Mo, 5 pages maximum). Avec `MISTRAL_API_KEY` et `MISTRAL_MENU_IMPORT_ENABLED=true` côté serveur, l'éditeur de carte et le guide de démarrage affichent cette option. Sans ces deux variables, l'import CSV classique reste disponible et aucune requête Mistral n'est envoyée.

L'API transmet le document directement à l'endpoint européen Mistral OCR 4.1 avec une annotation JSON structurée, sans enregistrer le fichier d'origine dans Neon. Les photos sont redimensionnées avec suppression des métadonnées EXIF/GPS. Les documents doivent exclusivement contenir une carte de restaurant, sans données personnelles de clients ou documents confidentiels. L'OCR propose les plats et la catégorie, mais un prix ambigu reste vide ; il ne déduit ou ne coche jamais les allergènes. Le responsable contrôle chaque recette/allergène, corrige les données, choisit les lignes à importer et confirme avant l'enregistrement. Le CSV existant valide et importe les lignes, sans remplacer la carte existante.

Pour ce premier déploiement, seul un responsable à l'email vérifié et dont le restaurant est en essai ou abonné peut lancer l'analyse, hors démo. Limites en mémoire **par instance** : 5 analyses par restaurant et 40 au total sur 24 h, 5 pages par analyse, 3 fichiers simultanés. Elles se réinitialisent aux redémarrages et ne remplacent pas un plafond de dépense Mistral. Configurer un budget dédié et vérifier les conditions de traitement des documents avant d'activer l'option. Les tests simulent l'API : aucun crédit n'est consommé. Pour un essai réel, utiliser une carte autorisée via un compte de test vérifié et comparer chaque champ à l'original avant import.
