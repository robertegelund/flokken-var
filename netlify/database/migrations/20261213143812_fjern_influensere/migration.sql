-- Influensere er fjernet fra appen (PR 20). Sletter radene før kolonnen fjernes.
DELETE FROM "flokkmedlemmer" WHERE "kategori" <> 'fagfolk';--> statement-breakpoint
ALTER TABLE "flokkmedlemmer" DROP COLUMN "kategori";
