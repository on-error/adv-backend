// scheduler.ts
import { digestQueue } from './bullmq';
import cron from 'node-cron';
import { prisma } from '../lib/prisma';

// runs daily at 8AM
cron.schedule('0 8 * * *', async () => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
  for (const user of users) {
    await digestQueue.add(
      'dailyDigest',
      {
        userId: user.id,
        name: user.name,
        email: user.email,
      },
      { attempts: 3 }
    );
  }
});
