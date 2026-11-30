// Database settings for the running API and sequelize-cli.
const env = require('./env');

const settings = {
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

const production = env.db.url
  ? {
      use_env_variable: 'DATABASE_URL',
      dialect: 'postgres',
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
      logging: false,
      seederStorage: 'sequelize',
      pool: { max: 10, min: 0, idle: 10000 },
    }
  : settings;

module.exports = {
  development: settings,
  test: {
    ...settings,
    database: `${env.db.name}_test`,
  },
  production,
};
