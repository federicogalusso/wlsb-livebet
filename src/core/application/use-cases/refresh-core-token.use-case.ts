import jwt, { SignOptions } from "jsonwebtoken";
import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { TokenCacheService } from "../../infrastructure/cache/token-cache.service";

interface RefreshCoreTokenResponse {
  accessToken: string;
}


export class RefreshCoreTokenUseCase {
  constructor(
    private userRepository: IUserRepository,
    private tokenCacheService: TokenCacheService,
    private jwtSecret: string,
    private jwtRefreshSecret: string,
    private accessTokenExpiry: string
  ) {}

  async execute(refreshToken: string): Promise<RefreshCoreTokenResponse> {
    try {
      
      const decoded = jwt.verify(refreshToken, this.jwtRefreshSecret) as {
        userId: string;
        email: string;
        role: string;
      };

      
      const tokenData = await this.tokenCacheService.verifyRefreshToken(
        refreshToken
      );

      if (!tokenData || tokenData.userId !== decoded.userId) {
        throw new Error("Refresh token has been revoked or is invalid");
      }

      
      const user = await this.userRepository.findById(decoded.userId);
      if (!user || !user.isActive) {
        throw new Error("User not found or inactive");
      }

      if (!["admin", "fiscal"].includes(user.role)) {
        throw new Error("User no longer has internal staff privileges");
      }

      
      const accessToken = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        this.jwtSecret,
        { expiresIn: this.accessTokenExpiry } as SignOptions
      );

      return { accessToken };
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error("Refresh token expired");
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error("Invalid refresh token");
      }
      throw error;
    }
  }
}
