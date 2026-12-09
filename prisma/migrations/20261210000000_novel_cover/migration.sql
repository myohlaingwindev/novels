-- A cover image for a novel. cover_at is the upload time, used to refresh cached images.
ALTER TABLE "novels" ADD COLUMN "cover_at" BIGINT;

CREATE TABLE "novel_covers" (
    "novel_id" BIGINT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    CONSTRAINT "novel_covers_novel_id_fkey" FOREIGN KEY ("novel_id") REFERENCES "novels" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
