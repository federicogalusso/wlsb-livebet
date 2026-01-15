import { UserBalance } from "../entities/balance.entity";

export interface IBalanceRepository {
  getBalance(userId: number): Promise<number>;
  createBalance(userId: number, initialBalance?: number): Promise<UserBalance>;
  updateBalance(userId: number, newBalance: number): Promise<void>;
  addToBalance(userId: number, amount: number): Promise<number>;
  deductFromBalance(userId: number, amount: number): Promise<number>;
  ensureBalanceExists(userId: number): Promise<void>;
}
