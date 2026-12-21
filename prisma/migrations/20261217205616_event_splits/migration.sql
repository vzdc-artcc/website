-- CreateTable
CREATE TABLE "EventSplit" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "startOffset" INTEGER,
    "endOffset" INTEGER,

    CONSTRAINT "EventSplit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventSplitSector" (
    "id" TEXT NOT NULL,
    "splitId" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "primary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "EventSplitSector_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventSplit_eventId_idx" ON "EventSplit"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "EventSplitSector_splitId_sectorId_key" ON "EventSplitSector"("splitId", "sectorId");

-- AddForeignKey
ALTER TABLE "EventSplit" ADD CONSTRAINT "EventSplit_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventSplitSector" ADD CONSTRAINT "EventSplitSector_splitId_fkey" FOREIGN KEY ("splitId") REFERENCES "EventSplit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

