-- CreateTable
CREATE TABLE "saved_blocks" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "contentVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saved_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_blocks_ownerId_idx" ON "saved_blocks"("ownerId");

-- AddForeignKey
ALTER TABLE "saved_blocks" ADD CONSTRAINT "saved_blocks_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
