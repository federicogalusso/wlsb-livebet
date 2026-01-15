import { createClient, type RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;
let connectPromise: Promise<void> | null = null;

const getOrCreateClient = (): RedisClientType => {
  if (!redisClient) {
    redisClient = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    redisClient.on('error', (err) => console.error('Redis error:', err));
  }

  return redisClient;
};

const ensureConnection = (): Promise<void> => {
  const client = getOrCreateClient();

  if (client.isOpen) {
    return Promise.resolve();
  }

  if (!connectPromise) {
    connectPromise = client.connect()
      .then(() => {
        console.log('✅ Redis connected');
        connectPromise = null;
      })
      .catch((error) => {
        console.error('❌ Redis connection failed:', error);
        connectPromise = null;
        redisClient = null;
        throw error;
      });
  }

  return connectPromise;
};

export const connectRedis = async (): Promise<RedisClientType> => {
  const client = getOrCreateClient();
  await ensureConnection();
  return client;
};

export const getRedisClient = (): RedisClientType => {
  const client = getOrCreateClient();
  void ensureConnection();
  return client;
};
