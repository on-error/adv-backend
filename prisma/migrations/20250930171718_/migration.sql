/*
  Warnings:

  - You are about to drop the column `projectStatus` on the `Task` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Membership" ALTER COLUMN "role" SET DEFAULT 'GUEST';

-- AlterTable
ALTER TABLE "public"."Task" DROP COLUMN "projectStatus",
ADD COLUMN     "taskStatus" "public"."EnumTaskStatus" NOT NULL DEFAULT 'TODO';
