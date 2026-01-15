import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import axios from "axios";
import { config } from "../../config/env";
import { LocalOAuthService } from "../../infrastructure/auth/local-oauth.service";

const router = Router();


const localOAuthService = new LocalOAuthService({
  provider: "local-idp",
  clientId: config.oauth.localIdp.clientId,
  clientSecret: config.oauth.localIdp.clientSecret,
  redirectUri: config.oauth.localIdp.redirectUri,
  idpBaseUrl: config.idp.baseUrl, 
  idpInternalUrl: config.idp.internalUrl || "http://identity-provider:3001", 
});


router.get("/oauth/local-idp", (req, res) => {
  try {
    const state = Math.random().toString(36).substring(7);
    const authUrl = localOAuthService.getAuthorizationUrl(state);

    res.status(200).json({
      success: true,
      data: {
        authorizationUrl: authUrl,
        state,
        provider: "local-idp",
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: "Failed to initiate OAuth flow",
      message: error.message,
    });
  }
});

router.post("/oauth/local-idp/complete", async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      res.status(400).json({
        success: false,
        error: "Authorization code is required",
      });
      return;
    }

    const userProfile = await localOAuthService.authenticateWithCode(code);

    res.status(200).json({
      success: true,
      data: {
        accessToken: userProfile.accessToken,
        user: {
          id: userProfile.id,
          email: userProfile.email,
          name: userProfile.name,
        },
        provider: userProfile.provider,
      },
    });
  } catch (error: any) {
    console.error("OAuth local-idp complete error:", error.message);
    res.status(400).json({
      success: false,
      error: "OAuth authentication failed",
      message: error.message,
    });
  }
});

router.post("/oauth/callback", async (req, res) => {
  try {
    const { code, provider } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        error: "Authorization code is required",
      });
    }

    if (provider !== "local-idp") {
      return res.status(400).json({
        success: false,
        error: "Invalid provider",
      });
    }

    
    const userProfile = await localOAuthService.authenticateWithCode(code);

    res.status(200).json({
      success: true,
      data: {
        accessToken: userProfile.accessToken,
        user: {
          id: userProfile.id,
          email: userProfile.email,
          name: userProfile.name,
        },
        provider: userProfile.provider,
      },
    });
  } catch (error: any) {
    console.error("OAuth callback error:", error.message);
    res.status(400).json({
      success: false,
      error: "OAuth authentication failed",
      message: error.message,
    });
  }
});

router.get("/profile", authenticate, async (req, res) => {
  try {
    
    const idpInternalUrl =
      config.idp.internalUrl || "http://identity-provider:3001";
    const token = req.headers.authorization || "";

    const response = await axios.get(`${idpInternalUrl}/userinfo`, {
      headers: { Authorization: token } as Record<string, string>,
    });

    res.status(200).json({
      success: true,
      data: {
        user: response.data,
      },
    });
  } catch (error: any) {
    console.error(
      "Profile fetch error:",
      error.response?.data || error.message
    );
    res
      .status(401)
      .json({ success: false, error: "Failed to fetch user profile from IdP" });
  }
});

router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: "Refresh token is required",
      });
    }

    const tokens = await localOAuthService.refreshAccessToken(refreshToken);

    res.status(200).json({
      success: true,
      data: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresIn: tokens.expires_in,
      },
    });
  } catch (error: any) {
    res.status(401).json({
      success: false,
      error: "Failed to refresh token",
      message: error.message,
    });
  }
});

export default router;
