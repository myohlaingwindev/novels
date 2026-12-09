-- Auto translate: a switch per novel, and the settings the scheduled job reads.
ALTER TABLE "novels" ADD COLUMN "auto_translate" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "novels" ADD COLUMN "translate_ran_at" BIGINT;
ALTER TABLE "novels" ADD COLUMN "translate_error" TEXT NOT NULL DEFAULT '';

CREATE TABLE "translation_settings" (
    "id" INTEGER NOT NULL PRIMARY KEY,
    "model" TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
    "batch_size" INTEGER NOT NULL DEFAULT 3,
    "lock_until" BIGINT NOT NULL DEFAULT 0,
    "paused_until" BIGINT NOT NULL DEFAULT 0
);
