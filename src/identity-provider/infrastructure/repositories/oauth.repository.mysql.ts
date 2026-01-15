import { IOAuthRepository } from "../../domain/repositories/oauth.repository.interface";
import {
  AuthorizationCode,
  RefreshToken,
} from "../../domain/entities/oauth.entity";
import { Database } from "../database/connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export class OAuthRepositoryMySQL implements IOAuthRepository {
  
  async createAuthorizationCode(code: AuthorizationCode): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "INSERT INTO idp_authorization_codes (code, user_id, client_id, redirect_uri, scope, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        code.code,
        code.userId,
        code.clientId,
        code.redirectUri,
        code.scope || null,
        code.expiresAt,
        code.used,
      ]
    );
  }

  async findAuthorizationCode(code: string): Promise<AuthorizationCode | null> {
    const db = Database.getInstance();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT code, user_id as userId, client_id as clientId, redirect_uri as redirectUri, scope, expires_at as expiresAt, used FROM idp_authorization_codes WHERE code = ?",
      [code]
    );

    return rows.length > 0 ? (rows[0] as AuthorizationCode) : null;
  }

  async markCodeAsUsed(code: string): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "UPDATE idp_authorization_codes SET used = TRUE WHERE code = ?",
      [code]
    );
  }

  async deleteExpiredCodes(): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "DELETE FROM idp_authorization_codes WHERE expires_at < NOW() OR used = TRUE"
    );
  }

  
  async createRefreshToken(token: RefreshToken): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "INSERT INTO idp_refresh_tokens (token, user_id, client_id, expires_at, revoked) VALUES (?, ?, ?, ?, ?)",
      [
        token.token,
        token.userId,
        token.clientId,
        token.expiresAt,
        token.revoked,
      ]
    );
  }

  async findRefreshToken(token: string): Promise<RefreshToken | null> {
    const db = Database.getInstance();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT token, user_id as userId, client_id as clientId, expires_at as expiresAt, revoked FROM idp_refresh_tokens WHERE token = ?",
      [token]
    );

    return rows.length > 0 ? (rows[0] as RefreshToken) : null;
  }

  async revokeRefreshToken(token: string): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "UPDATE idp_refresh_tokens SET revoked = TRUE WHERE token = ?",
      [token]
    );
  }

  async deleteExpiredTokens(): Promise<void> {
    const db = Database.getInstance();

    await db.execute<ResultSetHeader>(
      "DELETE FROM idp_refresh_tokens WHERE expires_at < NOW() OR revoked = TRUE"
    );
  }
}
