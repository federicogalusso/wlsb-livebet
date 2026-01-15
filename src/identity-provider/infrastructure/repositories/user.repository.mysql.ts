import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import {
  User,
  UserRegistration,
  UserProfile,
} from "../../domain/entities/user.entity";
import { Database } from "../database/connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export class UserRepositoryMySQL implements IUserRepository {
  async create(userData: UserRegistration): Promise<User> {
    const db = Database.getInstance();

    const [result] = await db.execute<ResultSetHeader>(
      "INSERT INTO idp_users (email, password, full_name) VALUES (?, ?, ?)",
      [userData.email, userData.password, userData.fullName || null]
    );

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id, email, password as passwordHash, full_name as fullName, created_at as createdAt, updated_at as updatedAt FROM idp_users WHERE id = ?",
      [result.insertId]
    );

    return rows[0] as User;
  }

  async findByEmail(email: string): Promise<User | null> {
    const db = Database.getInstance();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id, email, password as passwordHash, full_name as fullName, created_at as createdAt, updated_at as updatedAt FROM idp_users WHERE email = ?",
      [email]
    );

    return rows.length > 0 ? (rows[0] as User) : null;
  }

  async findById(id: number): Promise<User | null> {
    const db = Database.getInstance();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id, email, password as passwordHash, full_name as fullName, created_at as createdAt, updated_at as updatedAt FROM idp_users WHERE id = ?",
      [id]
    );

    return rows.length > 0 ? (rows[0] as User) : null;
  }

  async getUserProfile(id: number): Promise<UserProfile | null> {
    const db = Database.getInstance();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id, email, full_name as fullName, created_at as createdAt FROM idp_users WHERE id = ?",
      [id]
    );

    return rows.length > 0 ? (rows[0] as UserProfile) : null;
  }
}
