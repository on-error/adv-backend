import { Prisma } from '../generated/prisma';
import { prisma } from '../lib/prisma';
import { auditLogQueue } from '../services/bullmq';

let currentUser: { id: string; name: string } | null = null;
let currentRequest: { ipAddress: string; userAgent: string } | null = null;

export const setAuditContext = (
  user: { id: string; name: string },
  request: { ipAddress: string; userAgent: string }
) => {
  currentUser = user;
  currentRequest = request;
};

export const auditExtension = Prisma.defineExtension((client) => {
  return client.$extends({
    query: {
      $allModels: {
        async create({ args, query, model }) {
          const result = await query(args);

          await createAuditLog({
            entity: model,
            entityId: result.id ?? 'unknown',
            action: 'CREATE',
            oldData: null,
            newData: result,
          });

          return result;
        },
        async update({ args, query, model }) {
          const result = await query(args);

          const oldData = await (this as any)[model]?.findUnique({
            where: { id: result.id },
          });

          await createAuditLog({
            entity: model,
            entityId: result.id ?? 'unknown',
            action: 'UPDATE',
            oldData: oldData ?? null,
            newData: result,
          });

          return result;
        },
        async delete({ args, query, model }) {
          const result = await query(args);

          const oldData = await (this as any)[model].findUnique({
            where: { id: result.id },
          });

          await createAuditLog({
            entity: model,
            entityId: result.id ?? 'unknown',
            action: 'DELETE',
            oldData: oldData,
            newData: oldData,
          });

          return result;
        },
        async upsert({ args, query, model }) {
          const result = await query(args);

          await createAuditLog({
            entity: model,
            entityId: result.id ?? 'unknown',
            action: 'UPSERT',
            oldData: {},
            newData: result,
          });

          return result;
        },
      },
    },
  });
});

async function createAuditLog(data: {
  entity: string;
  entityId: string;
  action: string;
  userId?: string;
  oldData: any;
  newData: any;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    const { PrismaClient } = await import('../generated/prisma');
    const prisma = new PrismaClient();

    await prisma.auditLog.create({
      data: {
        entity: data.entity,
        entityId: data.entityId,
        action: data.action,
        userId: data.userId ?? currentUser?.id ?? '',
        oldData: data.oldData,
        newData: data.newData,
        ipAddress: data.ipAddress ?? currentRequest?.ipAddress ?? '',
        userAgent: data.userAgent ?? currentRequest?.userAgent ?? '',
      },
    });

    await auditLogQueue.add('auditLog', {
      entity: data.entity,
      entityId: data.entityId,
      action: data.action,
      oldData: data.oldData,
      newData: data.newData,
      userId: data.userId ?? currentUser?.id ?? '',
      ipAddress: data.ipAddress ?? currentRequest?.ipAddress ?? '',
      userAgent: data.userAgent ?? currentRequest?.userAgent ?? '',
    });

    await prisma.$disconnect();
  } catch (error) {
    console.error('Failed to create audit log', error);
  }
}
