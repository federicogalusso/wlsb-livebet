import { IPaymentRepository } from "../../domain/repositories/payment.repository.interface";
import { Payment } from "../../domain/entities/payment.entity";
import { getMySQLConnection } from "../database/mysql.connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { randomUUID } from "crypto";

export class MySQLPaymentRepository implements IPaymentRepository {
  async create(payment: Omit<Payment, "id" | "createdAt">): Promise<Payment> {
    const connection = getMySQLConnection();

    const id = randomUUID();
    const createdAt = new Date();

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO payments (id, user_id, amount, currency, method, status, external_transaction_id, card_last4, created_at, completed_at, failure_reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        payment.userId,
        payment.amount,
        payment.currency,
        payment.method,
        payment.status,
        payment.externalTransactionId || null,
        payment.cardLast4 || null,
        createdAt,
        payment.completedAt || null,
        payment.failureReason || null,
      ]
    );

    return {
      id,
      ...payment,
      createdAt,
    };
  }

  async findById(id: string): Promise<Payment | null> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM payments WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    if (!row) {
      return null;
    }

    return this.mapRowToPayment(row);
  }

  async findByUserId(userId: string): Promise<Payment[]> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );

    return rows.map((row: RowDataPacket) => this.mapRowToPayment(row));
  }

  async updateStatus(
    paymentId: string,
    status: Payment["status"],
    completedAt?: Date,
    failureReason?: string
  ): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute(
      "UPDATE payments SET status = ?, completed_at = ?, failure_reason = ? WHERE id = ?",
      [status, completedAt || null, failureReason || null, paymentId]
    );
  }

  private mapRowToPayment(row: RowDataPacket): Payment {
    const payment: Payment = {
      id: row.id,
      userId: row.user_id,
      amount: parseFloat(row.amount),
      currency: row.currency,
      method: row.method,
      status: row.status,
      createdAt: new Date(row.created_at),
    };

    if (row.external_transaction_id) {
      payment.externalTransactionId = row.external_transaction_id;
    }

    if (row.card_last4) {
      payment.cardLast4 = row.card_last4;
    }

    if (row.completed_at) {
      payment.completedAt = new Date(row.completed_at);
    }

    if (row.failure_reason) {
      payment.failureReason = row.failure_reason;
    }

    return payment;
  }
}
