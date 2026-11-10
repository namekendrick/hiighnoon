-- CreateTable
CREATE TABLE "PiicassoPuzzle" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "phrase" TEXT NOT NULL,
    "paintings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PiicassoPuzzle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PiicassoProgress" (
    "puzzleId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "guesses" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "strikes" INTEGER NOT NULL DEFAULT 0,
    "isSolved" BOOLEAN,
    "endedAt" TIMESTAMP(3),
    "firstGuessAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PiicassoProgress_pkey" PRIMARY KEY ("puzzleId","playerId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PiicassoPuzzle_date_key" ON "PiicassoPuzzle"("date");

-- CreateIndex
CREATE INDEX "PiicassoProgress_playerId_idx" ON "PiicassoProgress"("playerId");

-- AddForeignKey
ALTER TABLE "PiicassoProgress" ADD CONSTRAINT "PiicassoProgress_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "PiicassoPuzzle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PiicassoProgress" ADD CONSTRAINT "PiicassoProgress_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
