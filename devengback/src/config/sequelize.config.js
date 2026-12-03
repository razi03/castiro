require('dotenv').config();

const dbHost = process.env.DB_HOST || 'localhost';
const dbSslEnv = process.env.DB_SSL === 'true';
const isAWSRDS = dbHost.includes('rds.amazonaws.com');
const useSsl = dbSslEnv || isAWSRDS;

const dialectOptions = useSsl
  ? {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    }
  : {};

const baseConfig = {
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  host: dbHost,
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
  dialectOptions,
};

module.exports = {
  development: {
    ...baseConfig,
    database: process.env.DB_NAME || 'castiro_local',
    logging: console.log,
  },
  test: {
    ...baseConfig,
    database: process.env.TEST_DB_NAME || 'castiro_local_test',
    logging: false,
  },
  production: {
    ...baseConfig,
    database: process.env.DB_NAME,
    logging: false,
  },
};
