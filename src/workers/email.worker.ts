import { Worker } from 'bullmq';
import { sendEmail } from '../lib/emailer';
import { bullmqConnection } from '../services/bullmq';

export const emailWorker = new Worker(
  'email',
  async (job) => {
    const { to, subject, text, html } = job.data;
    await sendEmail(to, subject, text, html);
  },
  { connection: bullmqConnection }
);

emailWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

emailWorker.on('failed', (job, error) => {
  console.log(`Job ${job?.id} failed: ${error}`);
});
