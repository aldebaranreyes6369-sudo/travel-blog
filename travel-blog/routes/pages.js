const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const requireUser = require('../middleware/requireUser');

// Inicio: intro + mapa con paises marcados + carrusel + panoramica
router.get('/', async (req, res) => {
  const { rows: paises } = await pool.query(
    `SELECT p.*, COUNT(c.id) AS num_ciudades
     FROM paises p LEFT JOIN ciudades c ON c.pais_id = p.id
     GROUP BY p.id ORDER BY p.creado_en ASC`
  );

  // Foto panoramica destacada: la que el admin eligio en /admin/ajustes
  const { rows: ajustesRows } = await pool.query(
    `SELECT foto_panoramica FROM ajustes_sitio WHERE id = 1`
  );

  res.render('home', {
    paises,
    fotoPanoramica: ajustesRows[0] ? ajustesRows[0].foto_panoramica : null,
  });
});

// Lista de destinos (filas por pais, sin cantidad de ciudades)
router.get('/destinos', async (req, res) => {
  const { rows: paises } = await pool.query(
    `SELECT * FROM paises ORDER BY nombre ASC`
  );
  res.render('destinos', { paises });
});

// Pagina de un pais: ciudades con su carrusel de fotos
router.get('/destinos/:slug', async (req, res) => {
  const { rows: paisRows } = await pool.query(
    `SELECT * FROM paises WHERE slug = $1`,
    [req.params.slug]
  );
  const pais = paisRows[0];
  if (!pais) return res.status(404).render('404');

  const { rows: ciudades } = await pool.query(
    `SELECT * FROM ciudades WHERE pais_id = $1 ORDER BY orden ASC, id ASC`,
    [pais.id]
  );

  for (const ciudad of ciudades) {
    const { rows: fotos } = await pool.query(
      `SELECT * FROM fotos WHERE ciudad_id = $1 ORDER BY orden ASC, id ASC`,
      [ciudad.id]
    );
    ciudad.fotos = fotos;

    const { rows: comentarios } = await pool.query(
      `SELECT co.id, co.contenido, co.creado_en, u.nombre AS autor
       FROM comentarios co JOIN usuarios u ON u.id = co.usuario_id
       WHERE co.ciudad_id = $1 ORDER BY co.creado_en DESC`,
      [ciudad.id]
    );
    ciudad.comentarios = comentarios;
  }

  res.render('destino', {
    pais,
    ciudades,
    userId: req.session.userId || null,
    userNombre: req.session.userNombre || null,
  });
});

// Publicar un comentario en una ciudad (requiere sesion de usuario)
router.post('/ciudades/:ciudadId/comentarios', requireUser, async (req, res) => {
  const { contenido, volver_a } = req.body;
  if (contenido && contenido.trim().length > 0) {
    await pool.query(
      `INSERT INTO comentarios (ciudad_id, usuario_id, contenido) VALUES ($1, $2, $3)`,
      [req.params.ciudadId, req.session.userId, contenido.trim().slice(0, 500)]
    );
  }
  res.redirect(volver_a || '/');
});

// Suscripcion por correo (semilla de monetizacion futura + notificaciones de nuevos destinos)
router.post('/suscribirse', async (req, res) => {
  const { email, notificar } = req.body;
  if (email && notificar === 'on') {
    try {
      await pool.query(
        `INSERT INTO suscriptores (email) VALUES ($1)
         ON CONFLICT (email) DO UPDATE SET activo = true`,
        [email]
      );
    } catch (e) {
      console.error('Error guardando suscriptor:', e.message);
    }
  }
  res.redirect('/#suscripcion');
});

module.exports = router;
