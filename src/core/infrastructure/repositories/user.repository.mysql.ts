import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { User } from "../../domain/entities/user.entity";
import { getMySQLConnection } from "../database/mysql.connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { randomUUID } from "crypto";

export class MySQLUserRepository implements IUserRepository {
  
  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      password: row.password,
      name: row.name,
      role: row.role,
      balance: row.balance,
      isActive: Boolean(row.is_active), 
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    const connection = getMySQLConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );
    return rows.length > 0 ? this.mapRowToUser(rows[0]) : null;
  }

  async findById(id: string): Promise<User | null> {
    const connection = getMySQLConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );
    return rows.length > 0 ? this.mapRowToUser(rows[0]) : null;
  }

  async create(
    userData: Omit<User, "id" | "createdAt" | "updatedAt">
  ): Promise<User> {
    const connection = getMySQLConnection();
    const id = randomUUID();
    const now = new Date();

    await connection.execute<ResultSetHeader>(
      `INSERT INTO users (id, email, password, name, role, balance, is_active, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userData.email,
        userData.password,
        userData.name,
        userData.role,
        userData.balance,
        userData.isActive,
        now,
        now,
      ]
    );

    return {
      id,
      ...userData,
      createdAt: now,
      updatedAt: now,
    };
  }

  async update(id: string, data: Partial<User>): Promise<User | null> {
    const connection = getMySQLConnection();
    const fields = Object.keys(data)
      .filter((key) => key !== "id" && key !== "createdAt")
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.keys(data)
      .filter((key) => key !== "id" && key !== "createdAt")
      .map((key) => data[key as keyof User]);

    if (fields.length === 0) return this.findById(id);

    await connection.execute(
      `UPDATE users SET ${fields}, updated_at = NOW() WHERE id = ?`,
      [...values, id]
    );

    return this.findById(id);
  }

  async updateBalance(id: string, amount: number): Promise<void> {
    const connection = getMySQLConnection();
    await connection.execute(
      "UPDATE users SET balance = balance + ?, updated_at = NOW() WHERE id = ?",
      [amount, id]
    );
  }
}
