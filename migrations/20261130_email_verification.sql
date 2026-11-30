-- Vérification d'adresse email à l'inscription.
-- Les comptes déjà présents au premier passage sont marqués vérifiés
-- (email_verified_at = created_at). Les comptes créés ensuite restent
-- non vérifiés tant que le lien n'est pas ouvert. L'accès, l'essai et le
-- restaurant de démonstration ne sont pas bloqués.
--
-- Idempotent. Le remplissage des comptes existants ne s'exécute qu'une fois,
-- grâce à schema_migrations : un second passage ne vérifie pas les nouveaux
-- comptes encore en attente.
--
-- Ne pas l'exécuter depuis l'agent sur la base de production.

CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE restaurant_owners
  ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;

CREATE TABLE IF NOT EXISTS email_verifications (
  token_hash text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES restaurant_owners(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_verifications_owner_idx
  ON email_verifications (owner_id);

WITH inserted AS (
  INSERT INTO schema_migrations (id)
  VALUES ('2026-11-30-verify-existing-owners')
  ON CONFLICT (id) DO NOTHING
  RETURNING id
)
UPDATE restaurant_owners
SET email_verified_at = created_at
WHERE email_verified_at IS NULL
  AND EXISTS (SELECT 1 FROM inserted);
