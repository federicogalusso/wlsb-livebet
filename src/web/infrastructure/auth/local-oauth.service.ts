import axios from "axios";

export interface OAuthUserProfile {
  id: string;
  email: string;
  name: string;
  provider: "local-idp";
  accessToken: string;
}

export interface OAuthConfig {
  provider: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  idpBaseUrl: string; 
  idpInternalUrl: string; 
}

export class LocalOAuthService {
  constructor(private config: OAuthConfig) {}

  getAuthorizationUrl(state?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: "code",
      scope: "email profile",
    });

    if (state) {
      params.append("state", state);
    }

    return `${this.config.idpBaseUrl}/authorize?${params.toString()}`;
  }

  async authenticateWithCode(code: string): Promise<OAuthUserProfile> {
    if (!code) {
      throw new Error("Authorization code is required");
    }

    const tokenResponse = await this.exchangeCodeForToken(code);

    const profile = await this.fetchUserProfile(tokenResponse.access_token);

    return {
      ...profile,
      provider: "local-idp",
      accessToken: tokenResponse.access_token,
    };
  }

  private async exchangeCodeForToken(code: string): Promise<{
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
  }> {
    const tokenEndpoint = `${this.config.idpInternalUrl}/token`;

    try {
      const response = await axios.post(
        tokenEndpoint,
        {
          grant_type: "authorization_code",
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          code,
          redirect_uri: this.config.redirectUri,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return {
        access_token: response.data.accessToken,
        refresh_token: response.data.refreshToken,
        token_type: response.data.tokenType || "Bearer",
        expires_in: response.data.expiresIn || 900,
      };
    } catch (error: any) {
      console.error(
        "Local IdP token exchange error:",
        error.response?.data || error.message
      );
      throw new Error("Failed to exchange authorization code for token");
    }
  }

  private async fetchUserProfile(
    accessToken: string
  ): Promise<Omit<OAuthUserProfile, "provider" | "accessToken">> {
    const userinfoEndpoint = `${this.config.idpInternalUrl}/userinfo`;

    try {
      const response = await axios.get(userinfoEndpoint, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        id: response.data.sub,
        email: response.data.email,
        name: response.data.name || response.data.email,
      };
    } catch (error: any) {
      console.error(
        "Local IdP profile fetch error:",
        error.response?.data || error.message
      );
      throw new Error("Failed to fetch user profile from IdP");
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }> {
    const tokenEndpoint = `${this.config.idpInternalUrl}/token`;

    try {
      const response = await axios.post(
        tokenEndpoint,
        {
          grant_type: "refresh_token",
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          refresh_token: refreshToken,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return {
        access_token: response.data.accessToken,
        refresh_token: response.data.refreshToken,
        expires_in: response.data.expiresIn || 900,
      };
    } catch (error: any) {
      console.error(
        "Token refresh error:",
        error.response?.data || error.message
      );
      throw new Error("Failed to refresh access token");
    }
  }

  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await this.fetchUserProfile(accessToken);
      return true;
    } catch (error) {
      return false;
    }
  }
}
