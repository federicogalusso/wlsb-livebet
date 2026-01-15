import jwt, { SignOptions } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { TokenCacheService } from "../../infrastructure/cache/token-cache.service";

interface LoginCoreUserRequest {
  email: string;
  password: string;
}

interface LoginCoreUserResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}


export class LoginCoreUserUseCase {
  constructor(
    private userRepository: IUserRepository,
    private tokenCacheService: TokenCacheService,
    private jwtSecret: string,
    private jwtRefreshSecret: string,
    private accessTokenExpiry: string,
    private refreshTokenExpiry: string
  ) {}

  async execute(request: LoginCoreUserRequest): Promise<LoginCoreUserResponse> {
    const { email, password } = request;

    
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    
    if (!user.isActive) {
      throw new Error("User account is disabled");
    }

    if (!["admin", "fiscal"].includes(user.role)) {
      throw new Error(
        "Access denied. This endpoint is for internal staff only."
      );
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error("Invalid credentials");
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

    
    const refreshToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      this.jwtRefreshSecret,
      { expiresIn: this.refreshTokenExpiry } as SignOptions
    );

    
    await this.tokenCacheService.saveRefreshToken(refreshToken, {
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
