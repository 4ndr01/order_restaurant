-- Partage annoncé de l'addition : plusieurs parts créées ensemble.
--
-- Les mêmes instructions sont rejouées au démarrage (ensureSchema), toutes
-- idempotentes. Rien n'est supprimé : les paiements déjà enregistrés restent
-- sans groupe, et continuent de fonctionner comme avant.
--
-- split_group_id relie les parts d'un même partage.
-- share_index donne leur ordre (0 = première). Le dernier centime est sur
-- la dernière part. Le statut « echec » est une valeur de la colonne status
-- déjà existante : pas de nouvelle contrainte.

ALTER TABLE bill_payments
  ADD COLUMN IF NOT EXISTS split_group_id text,
  ADD COLUMN IF NOT EXISTS share_index integer;

CREATE INDEX IF NOT EXISTS bill_payments_split_group_idx
  ON bill_payments (restaurant_id, split_group_id)
  WHERE split_group_id IS NOT NULL;
