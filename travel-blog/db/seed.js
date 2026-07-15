const pool = require('./pool');

// pos_x / pos_y ubican el punto de cada pais sobre el mapa estilizado del inicio
// (viewBox 0 0 400 180). Son posiciones aproximadas, solo decorativas.
const PAISES = [
  {
    nombre: 'México', slug: 'mexico', pos_x: 70, pos_y: 95,
    ciudades: [
      { nombre: 'Ciudad de México', slug: 'ciudad-de-mexico', descripcion: 'Historia, arte y caos urbano' },
      { nombre: 'Riviera Maya', slug: 'riviera-maya', descripcion: 'Playas turquesa y ruinas mayas' },
    ],
  },
  {
    nombre: 'Canadá', slug: 'canada', pos_x: 65, pos_y: 55,
    ciudades: [
      { nombre: 'Toronto', slug: 'toronto', descripcion: 'Rascacielos junto al lago Ontario' },
      { nombre: 'Montreal', slug: 'montreal', descripcion: 'Aire europeo en Norteamérica' },
      { nombre: 'Vancouver', slug: 'vancouver', descripcion: 'Montañas, mar y bosque' },
    ],
  },
  {
    nombre: 'Reino Unido', slug: 'reino-unido', pos_x: 190, pos_y: 55,
    ciudades: [
      { nombre: 'Londres', slug: 'londres', descripcion: 'Historia y modernidad a orillas del Támesis' },
    ],
  },
  {
    nombre: 'Francia', slug: 'francia', pos_x: 200, pos_y: 62,
    ciudades: [
      { nombre: 'París', slug: 'paris', descripcion: 'La ciudad luz' },
    ],
  },
  {
    nombre: 'Bélgica', slug: 'belgica', pos_x: 205, pos_y: 56,
    ciudades: [
      { nombre: 'Bruselas', slug: 'bruselas', descripcion: 'Chocolate, cómics y arquitectura art nouveau' },
    ],
  },
  {
    nombre: 'Países Bajos', slug: 'paises-bajos', pos_x: 207, pos_y: 52,
    ciudades: [
      { nombre: 'Ámsterdam', slug: 'amsterdam', descripcion: 'Canales, bicicletas y museos' },
    ],
  },
  {
    nombre: 'Japón', slug: 'japon', pos_x: 330, pos_y: 65,
    ciudades: [
      { nombre: 'Tokio', slug: 'tokio', descripcion: 'Ciudad, luces y contrastes' },
      { nombre: 'Kioto', slug: 'kioto', descripcion: 'Templos y tradición' },
      { nombre: 'Osaka', slug: 'osaka', descripcion: 'Comida y vida nocturna' },
    ],
  },
  {
    nombre: 'Emiratos Árabes Unidos', slug: 'emiratos-arabes-unidos', pos_x: 250, pos_y: 90,
    ciudades: [
      { nombre: 'Abu Dabi', slug: 'abu-dabi', descripcion: 'Lujo moderno en el desierto' },
    ],
  },
];

async function seedDestinos() {
  for (const pais of PAISES) {
    const { rows } = await pool.query(
      `INSERT INTO paises (nombre, slug, pos_x, pos_y)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET nombre = EXCLUDED.nombre
       RETURNING id`,
      [pais.nombre, pais.slug, pais.pos_x, pais.pos_y]
    );
    const paisId = rows[0].id;

    let orden = 0;
    for (const ciudad of pais.ciudades) {
      await pool.query(
        `INSERT INTO ciudades (pais_id, nombre, slug, descripcion, orden)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (pais_id, slug) DO UPDATE SET descripcion = EXCLUDED.descripcion`,
        [paisId, ciudad.nombre, ciudad.slug, ciudad.descripcion, orden]
      );
      orden++;
    }
    console.log(`Listo: ${pais.nombre} (${pais.ciudades.length} ciudades)`);
  }
  console.log('Base de datos poblada con los destinos iniciales.');
}

module.exports = seedDestinos;

// Permite seguir corriendo "node db/seed.js" manualmente en local si se quiere,
// ademas de que el servidor lo llame solo al arrancar (ver server.js).
if (require.main === module) {
  require('dotenv').config();
  const initSchema = require('./schema');

  initSchema()
    .then(seedDestinos)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Error al poblar la base de datos:', err);
      process.exit(1);
    });
}
