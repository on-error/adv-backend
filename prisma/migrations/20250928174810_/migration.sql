-- AlterTable
ALTER TABLE "public"."File" ADD COLUMN     "status" "public"."EnumStatus" NOT NULL DEFAULT 'ACTIVE';
