import { Worker } from 'bullmq';
import { sendEmail } from '../lib/emailer';
import { bullmqConnection } from '../services/bullmq';
import { prisma } from '../lib/prisma';

export const dailyDigestWorker = new Worker(
  'daily-digest',
  async (job) => {
    const pendingTasks = await prisma.task.findMany({
      where: {
        assignedTo: job.data.userId,
        taskStatus: { not: 'COMPLETED' },
        dueDate: {
          lte: new Date(),
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    if (pendingTasks.length === 0) {
      console.log(`No pending tasks found for user ${job.data.userId}`);
      return;
    }

    // 3. Format digest
    const digestHtml = `
      <h1>Daily Digest</h1>
      <p>Hi ${job.data.name}, here are your tasks:</p>
      <ul>
        ${pendingTasks
          .map((t) => `<li>${t.title} - Due: ${t.dueDate?.toDateString()}</li>`)
          .join('')}
      </ul>
    `;

    await sendEmail(
      job.data.email,
      'Your Daily Task Digest',
      'Daily Digest',
      digestHtml
    );

    await prisma.notification.create({
      data: {
        userId: job.data.userId,
        type: 'EMAIL',
        payload: {
          html: digestHtml,
          tasks: pendingTasks.map((t) => ({
            title: t.title,
            dueDate: t.dueDate,
          })),
        },
        status: 'SENT',
      },
    });
    console.log(`Daily digest sent to ${job.data.email}`);
  },
  { connection: bullmqConnection }
);

dailyDigestWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

dailyDigestWorker.on('failed', (job, error) => {
  console.log(`Job ${job?.id} failed: ${error}`);
});
