-- CreateEnum
CREATE TYPE "HotelStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAUSED');

-- AlterTable
ALTER TABLE "hotels" ADD COLUMN     "ownerId" TEXT,
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "status" "HotelStatus" NOT NULL DEFAULT 'APPROVED';

-- CreateIndex
CREATE INDEX "hotels_status_idx" ON "hotels"("status");

-- CreateIndex
CREATE INDEX "hotels_ownerId_idx" ON "hotels"("ownerId");

-- AddForeignKey
ALTER TABLE "hotels" ADD CONSTRAINT "hotels_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
