// Loads .env once and validates the configuration for the current environment.
require('dotenv').config({ quiet: true });

// GitHub Actions uses isolated, non-production configuration values.
if (process.env.GITHUB_ACTIONS === 'true') {
  process.env.JWT_SECRET ||= 'libraquest-ci-only-secret';
  process.env.CORS_ORIGINS ||= 'http://localhost:5173';
}

const nodeEnv = process.env.NODE_ENV || 'development';
const useDatabaseUrl = nodeEnv === 'production' && Boolean(process.env.DATABASE_URL);

const REQUIRED = [
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
];

if (!useDatabaseUrl) {
  REQUIRED.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
}

const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },

  corsOrigins: process.env.CORS_ORIGINS
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  db: {
    url: process.env.DATABASE_URL || null,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
