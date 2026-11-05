-- AlterTable
ALTER TABLE "IicebreakerAnswer" ADD COLUMN     "shownAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "IicebreakerRoom" ADD COLUMN     "hostId" TEXT,
ADD COLUMN     "revealAuthorId" TEXT,
ADD COLUMN     "revealIsAuthorRevealed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "revealIsRunning" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "revealVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "IicebreakerRoom_hostId_idx" ON "IicebreakerRoom"("hostId");

-- CreateIndex
CREATE INDEX "IicebreakerRoom_revealAuthorId_idx" ON "IicebreakerRoom"("revealAuthorId");

-- AddForeignKey
ALTER TABLE "IicebreakerRoom" ADD CONSTRAINT "IicebreakerRoom_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IicebreakerRoom" ADD CONSTRAINT "IicebreakerRoom_revealAuthorId_fkey" FOREIGN KEY ("revealAuthorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Existing rooms get their creator as host, as new rooms do when they start.
UPDATE "IicebreakerRoom" SET "hostId" = "creatorId";
