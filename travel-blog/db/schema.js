const pool = require('./pool');

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS paises (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  foto_portada TEXT,
  pos_x INTEGER DEFAULT 200,
  pos_y INTEGER DEFAULT 90,
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ciudades (
  id SERIAL PRIMARY KEY,
  pais_id INTEGER NOT NULL REFERENCES paises(id) ON DELETE CASCADE,
  nombre VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  descripcion VARCHAR(200),
  orden INTEGER DEFAULT 0,
  creado_en TIMESTAMP DEFAULT NOW(),
  UNIQUE (pais_id, slug)
);

CREATE TABLE IF NOT EXISTS fotos (
  id SERIAL PRIMARY KEY,
  ciudad_id INTEGER NOT NULL REFERENCES ciudades(id) ON DELETE CASCADE,
  url_imagen TEXT NOT NULL,
  descripcion VARCHAR(200),
  orden INTEGER DEFAULT 0,
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suscriptores (
  id SERIAL PRIMARY KEY,
  email VARCHAR(150) UNIQUE NOT NULL,
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  notificar_nuevos_destinos BOOLEAN DEFAULT false,
  reset_token TEXT,
  reset_token_expira TIMESTAMP,
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS comentarios (
  id SERIAL PRIMARY KEY,
  ciudad_id INTEGER NOT NULL REFERENCES ciudades(id) ON DELETE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  contenido VARCHAR(500) NOT NULL,
  creado_en TIMESTAMP DEFAULT NOW()
);

-- Tabla de una sola fila para ajustes generales del sitio
-- (por ahora solo la foto panoramica del inicio, se puede ampliar despues)
CREATE TABLE IF NOT EXISTS ajustes_sitio (
  id INTEGER PRIMARY KEY DEFAULT 1,
  foto_panoramica TEXT,
  CONSTRAINT una_sola_fila CHECK (id = 1)
);
INSERT INTO ajustes_sitio (id, foto_panoramica)
VALUES (1, NULL)
ON CONFLICT (id) DO NOTHING;
`;

// Estas lineas permiten que una base de datos creada ANTES de agregar
// recuperacion de contraseña / notificaciones se actualice sin perder datos.
const MIGRACIONES_SQL = `
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS notificar_nuevos_destinos BOOLEAN DEFAULT false;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS reset_token TEXT;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS reset_token_expira TIMESTAMP;
ALTER TABLE suscriptores ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT true;
`;

async function initSchema() {
  await pool.query(SCHEMA_SQL);
  await pool.query(MIGRACIONES_SQL);
  console.log('Esquema de base de datos verificado/creado correctamente.');
}

module.exports = initSchema;
