import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-in-production',
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '12h',
  },
  
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'secret',
    database: process.env.MYSQL_DATABASE || 'mydatabase',
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  security: {
    serviceToken:
      process.env.SERVICE_TOKEN || 'change-this-service-token-web-core',
    proxyServiceToken:
      process.env.PROXY_SERVICE_TOKEN || process.env.SERVICE_TOKEN || 'change-this-service-token-web-core',
    messageSecret:
      process.env.RABBITMQ_MESSAGE_SECRET || process.env.SERVICE_TOKEN || 'change-this-message-secret',
  },
};
