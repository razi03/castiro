import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import logger from '../utils/logger';

dotenv.config();

// Configure PostgreSQL pool for session store. SSL is enabled when DB_SSL=true or
// when the host is an AWS RDS endpoint — local Postgres doesn't support SSL by default.
const dbHost = process.env.DB_HOST || 'localhost';
const dbSslEnv = process.env.DB_SSL === 'true';
const isAWSRDS = dbHost.includes('rds.amazonaws.com');
const useSsl = dbSslEnv || isAWSRDS;

const pgPool = new Pool({
  user: process.env.DB_USER || 'your-db-user',
  host: dbHost,
  database: process.env.DB_NAME || 'castiro_local',
  password: process.env.DB_PASSWORD || 'your-db-password',
  port: parseInt(process.env.DB_PORT || '5432'),
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

// Handle pool errors
pgPool.on('error', (err: Error) => {
  logger.error('PostgreSQL pool error:', err);
});

// Configure session with connect-pg-simple
const PgSession = connectPgSimple(session);
const sessionMiddleware = session({
  store: new PgSession({
    pool: pgPool,
    tableName: 'session',
  }),
  secret: process.env.SESSION_SECRET || 'a_default_secret_for_development',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
});

export default sessionMiddleware;
