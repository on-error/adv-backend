import IORedis from 'ioredis';

const redis = new IORedis({
  host: 'localhost',
  port: 6379,
});

redis.on('connect', () => {
  console.log('Connected to Redis');
});

async function connectToRedis() {
  await redis.connect();
  console.log('Connected to Redis');
}

export { redis, connectToRedis };
