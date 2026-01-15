import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createAuthRoutes } from "./api/routes/auth.routes";
import { errorHandler } from "./api/middlewares/error.middleware";
import { createOAuthRoutes } from "./api/routes/oauth.routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "identity-provider",
    timestamp: new Date().toISOString(),
  });
});


app.use("/api/auth", createAuthRoutes());
app.use("/", createOAuthRoutes());


app.use(errorHandler);


app.listen(PORT, () => {
  console.log(`🔐 Identity Provider running on port ${PORT}`);
  console.log(
    `📍 Authorization endpoint: http://localhost:${PORT}/authorize`
  );
  console.log(`📍 Token endpoint: http://localhost:${PORT}/token`);
  console.log(`📍 UserInfo endpoint: http://localhost:${PORT}/userinfo`);
});

export default app;
