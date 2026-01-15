import { Request, Response } from "express";
import { LoginCoreUserUseCase } from "../../application/use-cases/login-core-user.use-case";
import { RefreshCoreTokenUseCase } from "../../application/use-cases/refresh-core-token.use-case";


export class CoreAuthController {
  constructor(
    private loginUseCase: LoginCoreUserUseCase,
    private refreshTokenUseCase: RefreshCoreTokenUseCase
  ) {}

  
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          error: "Email and password are required",
        });
        return;
      }

      const result = await this.loginUseCase.execute({ email, password });

      res.status(200).json({
        success: true,
        data: result,
        message: "Login successful",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      res.status(401).json({ success: false, error: message });
    }
  };

  
  refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          error: "Refresh token is required",
        });
        return;
      }

      const result = await this.refreshTokenUseCase.execute(refreshToken);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Token refresh failed";
      res.status(401).json({ success: false, error: message });
    }
  };

  
  getProfile = (req: Request, res: Response): void => {
    if (!req.coreUser) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: req.coreUser,
      },
    });
  };
}
