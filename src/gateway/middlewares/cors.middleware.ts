import cors from "cors";
import { env } from "../config/env";


export const corsOptions = cors({
  origin: (origin, callback) => {
    
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = env.corsOrigin.split(",").map((o) => o.trim());

    if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
  exposedHeaders: ["X-Request-ID"],
  maxAge: 86400, 
});
