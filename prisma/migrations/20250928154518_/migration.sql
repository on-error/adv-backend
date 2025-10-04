-- CreateEnum
CREATE TYPE "public"."EnumStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- AlterTable
ALTER TABLE "public"."Membership" ADD COLUMN     "status" "public"."EnumStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "status" "public"."EnumStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "public"."Workspace" ADD COLUMN     "status" "public"."EnumStatus" NOT NULL DEFAULT 'ACTIVE';
