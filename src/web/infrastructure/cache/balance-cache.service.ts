
export class BalanceCacheService {
  private readonly CACHE_TTL = 60;
  private readonly CACHE_PREFIX = "balance:";

  constructor(
    private readonly redisClient: {
      get(key: string): Promise<string | null>;
      setEx(key: string, ttl: number, value: string): Promise<unknown>;
      del(key: string): Promise<number>;
    }
  ) {}

  async getBalance(userKey: string): Promise<number | null> {
    try {
      const key = `${this.CACHE_PREFIX}${userKey}`;
      const cached = await this.redisClient.get(key);

      if (cached) {
        return parseFloat(cached);
      }

      return null;
    } catch {
      return null;
    }
  }

  async setBalance(userKey: string, balance: number): Promise<void> {
    try {
      const key = `${this.CACHE_PREFIX}${userKey}`;
      await this.redisClient.setEx(key, this.CACHE_TTL, balance.toString());
    } catch {
    }
  }

  async invalidateBalance(userKey: string): Promise<void> {
    try {
      const key = `${this.CACHE_PREFIX}${userKey}`;
      await this.redisClient.del(key);
    } catch {
    }
  }

  async updateBalance(userKey: string, newBalance: number): Promise<void> {
    await this.setBalance(userKey, newBalance);
  }
}
