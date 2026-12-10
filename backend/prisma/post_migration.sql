-- À exécuter UNE fois après `prisma migrate dev` (ou `prisma db push`) : règles que Prisma ne sait pas écrire.
-- Les noms de tables sont ceux des modèles, entre guillemets (Postgres respecte la casse).

-- 1. Matricule unique, y compris quand l'établissement n'est pas encore renseigné.
--    L'index composite de Prisma ne protège pas : Postgres ignore les valeurs NULL (usurpation d'identité).
CREATE UNIQUE INDEX IF NOT EXISTS "Student_school_matricule_key"
  ON "Student" ("schoolId", "matricule")
  WHERE "schoolId" IS NOT NULL AND "matricule" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "Student_matricule_no_school_key"
  ON "Student" ("matricule")
  WHERE "schoolId" IS NULL AND "matricule" IS NOT NULL;

-- 2. E-mail toujours en minuscules : « A@x.cm » et « a@x.cm » ne peuvent pas être deux comptes.
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_email_lowercase";
ALTER TABLE "User" ADD CONSTRAINT "User_email_lowercase" CHECK ("email" = lower("email"));

-- 3. Valeurs plausibles (une erreur de l'application ne doit pas corrompre les données).
ALTER TABLE "Offer" DROP CONSTRAINT IF EXISTS "Offer_values_check";
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_values_check" CHECK (
  "durationMonths" BETWEEN 1 AND 24
  AND "positionsCount" BETWEEN 1 AND 500
  AND ("stipendFcfa" IS NULL OR "stipendFcfa" >= 0)
);

ALTER TABLE "StudentDocument" DROP CONSTRAINT IF EXISTS "StudentDocument_size_check";
ALTER TABLE "StudentDocument" ADD CONSTRAINT "StudentDocument_size_check"
  CHECK ("sizeBytes" BETWEEN 1 AND 5242880); -- 5 Mo, comme la limite de l'API

ALTER TABLE "InternshipAgreement" DROP CONSTRAINT IF EXISTS "InternshipAgreement_dates_check";
ALTER TABLE "InternshipAgreement" ADD CONSTRAINT "InternshipAgreement_dates_check"
  CHECK ("endDate" > "startDate");

ALTER TABLE "Interview" DROP CONSTRAINT IF EXISTS "Interview_duration_check";
ALTER TABLE "Interview" ADD CONSTRAINT "Interview_duration_check"
  CHECK ("durationMinutes" IS NULL OR "durationMinutes" BETWEEN 5 AND 480);

-- 4. Liens enregistrés : HTTPS uniquement (seconde barrière après la validation de l'API).
ALTER TABLE "StudentLink" DROP CONSTRAINT IF EXISTS "StudentLink_https_check";
ALTER TABLE "StudentLink" ADD CONSTRAINT "StudentLink_https_check" CHECK ("url" LIKE 'https://%');

-- 5. Recherche d'offres rapide et tolérante aux fautes de frappe.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "Offer_title_trgm_idx" ON "Offer" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Offer_description_trgm_idx" ON "Offer" USING gin ("description" gin_trgm_ops);

-- 6. Journal d'audit en ajout seul : ni modification ni suppression, même avec un accès à la base.
CREATE OR REPLACE FUNCTION audit_log_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog est en ajout seul';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "AuditLog_no_update" ON "AuditLog";
CREATE TRIGGER "AuditLog_no_update"
  BEFORE UPDATE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION audit_log_append_only();

-- La suppression reste possible pour la purge de conservation (RGPD) via un rôle d'administration :
-- ne pas donner DELETE sur "AuditLog" au rôle utilisé par l'application.
