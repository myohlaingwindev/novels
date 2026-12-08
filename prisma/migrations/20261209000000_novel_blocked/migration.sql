-- Set when an admin unpublishes a novel. The author cannot publish it again until an admin does.
ALTER TABLE "novels" ADD COLUMN "blocked" BOOLEAN NOT NULL DEFAULT false;
