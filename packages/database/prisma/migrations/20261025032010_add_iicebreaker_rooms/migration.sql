-- CreateTable
CREATE TABLE "IicebreakerRoom" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "questionId" TEXT NOT NULL,
    "creatorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IicebreakerRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IicebreakerPlace" (
    "roomId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IicebreakerPlace_pkey" PRIMARY KEY ("roomId","playerId")
);

-- CreateTable
CREATE TABLE "IicebreakerAnswer" (
    "roomId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IicebreakerAnswer_pkey" PRIMARY KEY ("roomId","playerId")
);

-- CreateIndex
CREATE UNIQUE INDEX "IicebreakerRoom_code_key" ON "IicebreakerRoom"("code");

-- CreateIndex
CREATE INDEX "IicebreakerRoom_creatorId_idx" ON "IicebreakerRoom"("creatorId");

-- CreateIndex
CREATE INDEX "IicebreakerPlace_playerId_idx" ON "IicebreakerPlace"("playerId");

-- AddForeignKey
ALTER TABLE "IicebreakerRoom" ADD CONSTRAINT "IicebreakerRoom_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "IicebreakerQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IicebreakerRoom" ADD CONSTRAINT "IicebreakerRoom_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IicebreakerPlace" ADD CONSTRAINT "IicebreakerPlace_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "IicebreakerRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IicebreakerPlace" ADD CONSTRAINT "IicebreakerPlace_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IicebreakerAnswer" ADD CONSTRAINT "IicebreakerAnswer_roomId_playerId_fkey" FOREIGN KEY ("roomId", "playerId") REFERENCES "IicebreakerPlace"("roomId", "playerId") ON DELETE CASCADE ON UPDATE CASCADE;
