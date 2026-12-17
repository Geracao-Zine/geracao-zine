-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarAssetId" UUID;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_avatarAssetId_fkey" FOREIGN KEY ("avatarAssetId") REFERENCES "image_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
