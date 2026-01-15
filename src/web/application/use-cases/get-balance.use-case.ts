import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import { BalanceCacheService } from "../../infrastructure/cache/balance-cache.service";

export class GetBalanceUseCase {
  constructor(
    private coreClient: ICoreClient,
    private balanceCache: BalanceCacheService
  ) {}

  async execute(userId: string): Promise<number> {
    
    const cachedBalance = await this.balanceCache.getBalance(userId);
    if (cachedBalance !== null) {
      return cachedBalance;
    }

    
    const balance = await this.coreClient.getBalance(userId);

    
    await this.balanceCache.setBalance(userId, balance);

    return balance;
  }
}
