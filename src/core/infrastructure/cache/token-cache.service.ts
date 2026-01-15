export interface TokenData {
  userId: string;
  email: string;
  role: string;
}

export interface ITokenCache {
  saveRefreshToken(token: string, data: TokenData): Promise<void>;
  verifyRefreshToken(token: string): Promise<TokenData | null>;
}

export class TokenCacheService implements ITokenCache {
  constructor(
    private readonly redisClient: {
      get(key: string): Promise<string | null>;
      setEx(
        key: string,
        ttl: number,
        value: string
      ): Promise<unknown>;
      del(key: string): Promise<number>;
      keys(pattern: string): Promise<string[]>;
    },
    private readonly refreshTokenTtlSeconds: number = 12 * 60 * 60
  ) {}

  async saveRefreshToken(token: string, data: TokenData): Promise<void> {
    const key = `refresh_token:${token}`;
    const value = JSON.stringify(data);
    
    await this.redisClient.setEx(key, this.refreshTokenTtlSeconds, value);
  }

  async verifyRefreshToken(token: string): Promise<TokenData | null> {
    const key = `refresh_token:${token}`;
    const data = await this.redisClient.get(key);
    
    if (!data) {
      return null;
    }
    
    return JSON.parse(data) as TokenData;
  }
}
