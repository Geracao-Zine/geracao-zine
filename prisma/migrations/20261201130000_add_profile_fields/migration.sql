-- AlterTable
ALTER TABLE "users" ADD COLUMN "displayName" TEXT,
ADD COLUMN "bio" TEXT,
ADD COLUMN "username" TEXT,
ADD COLUMN "profilePublic" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
