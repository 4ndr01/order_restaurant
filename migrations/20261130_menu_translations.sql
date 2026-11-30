-- Traductions des plats et des catégories (anglais, espagnol, allemand).
-- Le français reste dans name / description. Une traduction vide : le client
-- voit le français. Idempotent : on peut relancer ce fichier.
--
-- Ne pas l'exécuter depuis l'agent sur la base de production. L'appliquer
-- à la main, ou laisser le démarrage de l'application (src/lib/db.ts) le
-- rejouer : les mêmes ALTER y figurent.

ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}';

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}';
