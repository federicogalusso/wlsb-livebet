import { v4 as uuidv4 } from "uuid";
import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { IOAuthRepository } from "../../domain/repositories/oauth.repository.interface";
import { AuthorizationCode } from "../../domain/entities/oauth.entity";

export class OAuthService {
  constructor(
    private userRepository: IUserRepository,
    private oauthRepository: IOAuthRepository
  ) {}

  validateClientId(clientId: string): boolean {
    const allowedClients = (
      process.env.OAUTH_CLIENT_ID || "wlsb-web-client"
    ).split(",");
    return allowedClients.includes(clientId);
  }

  validateClientSecret(clientId: string, clientSecret: string): boolean {
    
    const expectedSecret = process.env.OAUTH_CLIENT_SECRET || "wlsb-secret";
    return clientSecret === expectedSecret;
  }

  validateRedirectUri(redirectUri: string): boolean {
    const allowedUris = (
      process.env.ALLOWED_REDIRECT_URIS || "http://localhost:3000/auth/callback"
    ).split(",");
    return allowedUris.some((uri) => redirectUri.startsWith(uri.trim()));
  }

  async createAuthorizationCode(
    userId: number,
    clientId: string,
    redirectUri: string,
    scope?: string
  ): Promise<string> {
    const code = uuidv4();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); 

    const authCode: AuthorizationCode = {
      code,
      userId,
      clientId,
      redirectUri,
      scope,
      expiresAt,
      used: false,
    };

    await this.oauthRepository.createAuthorizationCode(authCode);
    return code;
  }

  async validateAuthorizationCode(
    code: string,
    clientId: string,
    redirectUri: string
  ): Promise<number> {
    const authCode = await this.oauthRepository.findAuthorizationCode(code);

    if (!authCode) {
      throw new Error("Invalid authorization code");
    }

    if (authCode.used) {
      throw new Error("Authorization code already used");
    }

    if (authCode.expiresAt < new Date()) {
      throw new Error("Authorization code expired");
    }

    if (authCode.clientId !== clientId) {
      throw new Error("Client ID mismatch");
    }

    if (authCode.redirectUri !== redirectUri) {
      throw new Error("Redirect URI mismatch");
    }

    
    await this.oauthRepository.markCodeAsUsed(code);

    return authCode.userId;
  }

  async cleanupExpiredCodes(): Promise<void> {
    await this.oauthRepository.deleteExpiredCodes();
  }

  async cleanupExpiredTokens(): Promise<void> {
    await this.oauthRepository.deleteExpiredTokens();
  }
}
