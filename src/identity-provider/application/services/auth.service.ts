import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { IOAuthRepository } from "../../domain/repositories/oauth.repository.interface";
import {
  UserRegistration,
  UserLogin,
  User,
} from "../../domain/entities/user.entity";
import {
  TokenPair,
  AccessTokenPayload,
  RefreshTokenPayload,
} from "../../domain/entities/oauth.entity";

export class AuthService {
  constructor(
    private userRepository: IUserRepository,
    private oauthRepository: IOAuthRepository
  ) {}

  async register(userData: UserRegistration): Promise<User> {
    
    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    const passwordHash = await bcrypt.hash(userData.password, 10);

    const user = await this.userRepository.create({
      email: userData.email,
      password: passwordHash,
      fullName: userData.fullName,
    });

    return user;
  }

  async login(credentials: UserLogin): Promise<User> {
    
    const user = await this.userRepository.findByEmail(credentials.email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    const isValidPassword = await bcrypt.compare(
      credentials.password,
      user.passwordHash
    );
    if (!isValidPassword) {
      throw new Error("Invalid credentials");
    }

    return user;
  }

  async generateTokenPair(user: User, clientId: string): Promise<TokenPair> {
    const accessTokenExpiry = process.env.ACCESS_TOKEN_EXPIRY || "15m";
    const refreshTokenExpiry = process.env.REFRESH_TOKEN_EXPIRY || "7d";
    const jwtSecret = process.env.JWT_SECRET || "default-secret";
    const jwtRefreshSecret =
      process.env.JWT_REFRESH_SECRET || "default-refresh-secret";

    
    const accessTokenPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseExpiry(accessTokenExpiry),
    };

    const accessToken = jwt.sign(accessTokenPayload, jwtSecret);

    
    const refreshTokenId = uuidv4();
    const refreshTokenPayload: RefreshTokenPayload = {
      sub: user.id,
      tokenId: refreshTokenId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseExpiry(refreshTokenExpiry),
    };

    const refreshToken = jwt.sign(refreshTokenPayload, jwtRefreshSecret);

    
    await this.oauthRepository.createRefreshToken({
      token: refreshToken,
      userId: user.id,
      clientId,
      expiresAt: new Date(
        Date.now() + this.parseExpiry(refreshTokenExpiry) * 1000
      ),
      revoked: false,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: this.parseExpiry(accessTokenExpiry),
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    const jwtSecret = process.env.JWT_SECRET || "default-secret";

    try {
      const decoded = jwt.verify(token, jwtSecret);

      
      if (typeof decoded === "string" || !decoded.sub || !decoded.email) {
        throw new Error("Invalid token payload");
      }

      return decoded as unknown as AccessTokenPayload;
    } catch (error) {
      throw new Error("Invalid or expired token");
    }
  }

  async refreshAccessToken(
    refreshToken: string,
    clientId: string
  ): Promise<TokenPair> {
    const jwtRefreshSecret =
      process.env.JWT_REFRESH_SECRET || "default-refresh-secret";

    
    let payload: RefreshTokenPayload;
    try {
      const decoded = jwt.verify(refreshToken, jwtRefreshSecret);

      
      if (typeof decoded === "string" || !decoded.sub || !decoded.tokenId) {
        throw new Error("Invalid refresh token payload");
      }

      payload = decoded as unknown as RefreshTokenPayload;
    } catch (error) {
      throw new Error("Invalid or expired refresh token");
    }

    
    const storedToken = await this.oauthRepository.findRefreshToken(
      refreshToken
    );
    if (!storedToken || storedToken.revoked) {
      throw new Error("Refresh token has been revoked");
    }

    if (storedToken.clientId !== clientId) {
      throw new Error("Invalid client");
    }

    
    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new Error("User not found");
    }

    
    return this.generateTokenPair(user, clientId);
  }

  private parseExpiry(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 900; 
    }

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case "s":
        return value;
      case "m":
        return value * 60;
      case "h":
        return value * 3600;
      case "d":
        return value * 86400;
      default:
        return 900;
    }
  }
}
