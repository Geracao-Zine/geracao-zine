-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "zines" ADD COLUMN     "deletedAt" TIMESTAMP(3);
