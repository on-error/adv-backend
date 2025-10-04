import { Worker } from 'bullmq';
import { sendEmail } from '../lib/emailer';
import { bullmqConnection } from '../services/bullmq';
import elasticClient from '../lib/elastic';

export const auditLogWorker = new Worker(
  'auditLog',
  async (job) => {
    const {
      entity,
      entityId,
      action,
      oldData,
      newData,
      userId,
      ipAddress,
      userAgent,
    } = job.data;

    await elasticClient.index({
      index: 'audit-log',
      body: {
        oldData,
        newData,
        userId,
        ipAddress,
        userAgent,
        entity,
        entityId,
        action,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // await elasticClient.indices.refresh({ index: 'audit-log' });
  },
  { connection: bullmqConnection }
);

auditLogWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

auditLogWorker.on('failed', (job, error) => {
  console.log(`Job ${job?.id} failed: ${error}`);
});
