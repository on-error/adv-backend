import { PrismaClient } from '../generated/prisma';
import { auditExtension } from '../middleware/auditLog';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};
const basePrisma = globalForPrisma.prisma ?? new PrismaClient();

export const prisma = basePrisma.$extends(auditExtension);

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = basePrisma;
