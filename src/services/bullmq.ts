import { Queue } from 'bullmq';
import { redis } from './redis';

const bullmqConnection = redis.duplicate();

bullmqConnection.options.maxRetriesPerRequest = null;
bullmqConnection.options.enableReadyCheck = true;

const emailQueue = new Queue('email', { connection: bullmqConnection });
const digestQueue = new Queue('dailyDigest', { connection: bullmqConnection });
const auditLogQueue = new Queue('auditLog', { connection: bullmqConnection });

export { emailQueue, digestQueue, auditLogQueue, bullmqConnection };
