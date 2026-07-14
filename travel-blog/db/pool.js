const { Pool } = require('pg');

// Render entrega la variable DATABASE_URL automaticamente al conectar
// la base de datos PostgreSQL con el servicio web.
// En local, se toma del archivo .env
const isProd = process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render requiere SSL para conectarse a su Postgres administrado
  ssl: isProd ? { rejectUnauthorized: false } : false,
});

module.exports = pool;
