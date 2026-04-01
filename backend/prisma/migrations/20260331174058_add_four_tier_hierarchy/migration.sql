-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'L1_REFERRER';
ALTER TYPE "Role" ADD VALUE 'L2_GROUP';

-- AlterTable
ALTER TABLE "Invite" ADD COLUMN     "l1ReferrerId" TEXT,
ADD COLUMN     "l2GroupId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "l1ReferrerId" TEXT,
ADD COLUMN     "l2GroupId" TEXT;

-- CreateTable
CREATE TABLE "TradeCredit" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "creditType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TradeCredit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TradeCredit_userId_idx" ON "TradeCredit"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TradeCredit_orderId_userId_key" ON "TradeCredit"("orderId", "userId");

-- CreateIndex
CREATE INDEX "User_l1ReferrerId_idx" ON "User"("l1ReferrerId");

-- CreateIndex
CREATE INDEX "User_l2GroupId_idx" ON "User"("l2GroupId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_l1ReferrerId_fkey" FOREIGN KEY ("l1ReferrerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_l2GroupId_fkey" FOREIGN KEY ("l2GroupId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TradeCredit" ADD CONSTRAINT "TradeCredit_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TradeCredit" ADD CONSTRAINT "TradeCredit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
