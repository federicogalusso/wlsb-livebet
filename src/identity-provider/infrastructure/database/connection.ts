import mysql from "mysql2/promise";

export class Database {
  private static instance: mysql.Pool;

  static getInstance(): mysql.Pool {
    if (!Database.instance) {
      Database.instance = mysql.createPool({
        host: process.env.DB_HOST || "localhost",
        port: parseInt(process.env.DB_PORT || "3306"),
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "secret",
        database: process.env.DB_NAME || "wlsb_core",
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
    return Database.instance;
  }

  static async testConnection(): Promise<boolean> {
    try {
      const pool = Database.getInstance();
      const connection = await pool.getConnection();
      await connection.ping();
      connection.release();
      console.log("✅ Database connection successful");
      return true;
    } catch (error) {
      console.error("❌ Database connection failed:", error);
      return false;
    }
  }
}
