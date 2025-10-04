-- CreateEnum
CREATE TYPE "public"."EnumNotificationType" AS ENUM ('EMAIL', 'IN_APP');

-- CreateEnum
CREATE TYPE "public"."EnumNotificationStatus" AS ENUM ('PENDING', 'SENT');

-- CreateTable
CREATE TABLE "public"."Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "public"."EnumNotificationType" NOT NULL DEFAULT 'IN_APP',
    "payload" JSONB NOT NULL,
    "status" "public"."EnumNotificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
