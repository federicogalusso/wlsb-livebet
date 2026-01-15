export interface AuthorizationCode {
  code: string;
  userId: number;
  clientId: string;
  redirectUri: string;
  scope?: string;
  expiresAt: Date;
  used: boolean;
}

export interface RefreshToken {
  token: string;
  userId: number;
  clientId: string;
  expiresAt: Date;
  revoked: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface AccessTokenPayload {
  sub: number; 
  email: string;
  fullName?: string;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: number; 
  tokenId: string;
  iat: number;
  exp: number;
}
