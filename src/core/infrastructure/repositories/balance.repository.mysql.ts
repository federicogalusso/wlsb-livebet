import { IBalanceRepository } from "../../domain/repositories/balance.repository.interface";
import { UserBalance } from "../../domain/entities/balance.entity";
import { getMySQLConnection } from "../database/mysql.connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export class MySQLBalanceRepository implements IBalanceRepository {
  async getBalance(userId: number): Promise<number> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT balance FROM user_balances WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0 || !rows[0]) {
      
      await this.createBalance(userId, 0);
      return 0;
    }

    return parseFloat(rows[0].balance);
  }

  async createBalance(
    userId: number,
    initialBalance: number = 0
  ): Promise<UserBalance> {
    const connection = getMySQLConnection();

    await connection.execute<ResultSetHeader>(
      `INSERT INTO user_balances (user_id, balance, created_at, updated_at)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE balance = balance`,
      [userId, initialBalance]
    );

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM user_balances WHERE user_id = ?",
      [userId]
    );

    const row = rows[0];
    if (!row) {
      throw new Error(`Failed to create balance for user ${userId}`);
    }

    return {
      userId: row.user_id,
      balance: parseFloat(row.balance),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  async updateBalance(userId: number, newBalance: number): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute(
      "UPDATE user_balances SET balance = ?, updated_at = NOW() WHERE user_id = ?",
      [newBalance, userId]
    );
  }

  async addToBalance(userId: number, amount: number): Promise<number> {
    const connection = getMySQLConnection();

    await this.ensureBalanceExists(userId);

    await connection.execute(
      "UPDATE user_balances SET balance = balance + ?, updated_at = NOW() WHERE user_id = ?",
      [amount, userId]
    );

    return await this.getBalance(userId);
  }

  async deductFromBalance(userId: number, amount: number): Promise<number> {
    const connection = getMySQLConnection();

    await this.ensureBalanceExists(userId);

    const currentBalance = await this.getBalance(userId);

    if (currentBalance < amount) {
      throw new Error(
        `Insufficient balance. Current: ${currentBalance}, Required: ${amount}`
      );
    }

    await connection.execute(
      "UPDATE user_balances SET balance = balance - ?, updated_at = NOW() WHERE user_id = ?",
      [amount, userId]
    );

    return await this.getBalance(userId);
  }

  async ensureBalanceExists(userId: number): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute<ResultSetHeader>(
      `INSERT INTO user_balances (user_id, balance, created_at, updated_at)
       VALUES (?, 0, NOW(), NOW())
       ON DUPLICATE KEY UPDATE user_id = user_id`,
      [userId]
    );
  }
}
