import mysql from "mysql2/promise";

let pool: mysql.Pool | null = null;

export const connectMySQL = async (): Promise<mysql.Pool> => {
  if (pool) return pool;

  pool = mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "secret",
    database: process.env.MYSQL_DATABASE || "mydatabase",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  const connection = await pool.getConnection();
  await connection.ping();
  connection.release();

  console.log("✅ MySQL pool ready");
  return pool;
};

export const getMySQLConnection = (): mysql.Pool => {
  if (!pool) {
    throw new Error("MySQL pool not initialized");
  }
  return pool;
};

export const getMySQLTransactionConnection =
  async (): Promise<mysql.PoolConnection> => {
    const mysqlPool = pool ?? (await connectMySQL());
    return mysqlPool.getConnection();
  };
