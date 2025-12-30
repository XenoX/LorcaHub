-- AlterTable
ALTER TABLE "User" ADD COLUMN "isPublicWishlist" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "isPublicForTrade" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "UserCardCollection" ADD COLUMN "wishQuantity" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UserCardCollection" ADD COLUMN "wishFoilQuantity" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UserCardCollection" ADD COLUMN "tradeQuantity" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UserCardCollection" ADD COLUMN "tradeFoilQuantity" INTEGER NOT NULL DEFAULT 0;
