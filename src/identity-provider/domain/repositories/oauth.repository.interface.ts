import { AuthorizationCode, RefreshToken } from "../entities/oauth.entity";

export interface IOAuthRepository {
  
  createAuthorizationCode(code: AuthorizationCode): Promise<void>;
  findAuthorizationCode(code: string): Promise<AuthorizationCode | null>;
  markCodeAsUsed(code: string): Promise<void>;
  deleteExpiredCodes(): Promise<void>;

  
  createRefreshToken(token: RefreshToken): Promise<void>;
  findRefreshToken(token: string): Promise<RefreshToken | null>;
  revokeRefreshToken(token: string): Promise<void>;
  deleteExpiredTokens(): Promise<void>;
}
