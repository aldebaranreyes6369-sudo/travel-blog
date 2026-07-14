const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const requireAdmin = require('../middleware/auth');

function slugify(texto) {
  return texto
    .toString()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// --- Login ---
router.get('/login', (req, res) => {
  res.render('admin/login', { error: null });
});

router.post('/login', (req, res) => {
  if (req.body.password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.render('admin/login', { error: 'Contraseña incorrecta' });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// --- Dashboard ---
router.get('/', requireAdmin, async (req, res) => {
  const { rows: paises } = await pool.query(
    `SELECT p.*, COUNT(DISTINCT c.id) AS num_ciudades, COUNT(f.id) AS num_fotos
     FROM paises p
     LEFT JOIN ciudades c ON c.pais_id = p.id
     LEFT JOIN fotos f ON f.ciudad_id = c.id
     GROUP BY p.id ORDER BY p.nombre ASC`
  );

  for (const pais of paises) {
    const { rows: ciudades } = await pool.query(
      `SELECT c.*, COUNT(f.id) AS num_fotos
       FROM ciudades c LEFT JOIN fotos f ON f.ciudad_id = c.id
       WHERE c.pais_id = $1 GROUP BY c.id ORDER BY c.orden ASC`,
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
    pais.ciudades = ciudades;
  }

  const { rows: ajustesRows } = await pool.query(
    `SELECT foto_panoramica FROM ajustes_sitio WHERE id = 1`
  );

  res.render('admin/dashboard', {
    paises,
    fotoPanoramica: ajustesRows[0] ? ajustesRows[0].foto_panoramica : null,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET,
  });
});

// --- Cambiar la foto panoramica del inicio ---
router.post('/ajustes/panoramica', requireAdmin, async (req, res) => {
  const { foto_panoramica } = req.body;
  await pool.query(
    `UPDATE ajustes_sitio SET foto_panoramica = $1 WHERE id = 1`,
    [foto_panoramica || null]
  );
  res.redirect('/admin');
});

// --- Agregar pais nuevo (con su primera ciudad) ---
router.post('/paises', requireAdmin, async (req, res) => {
  const { nombre, foto_portada, ciudad_nombre, ciudad_descripcion } = req.body;
  const slug = slugify(nombre);

  const { rows } = await pool.query(
    `INSERT INTO paises (nombre, slug, foto_portada) VALUES ($1, $2, $3) RETURNING id`,
    [nombre, slug, foto_portada || null]
  );
  const paisId = rows[0].id;

  if (ciudad_nombre) {
    await pool.query(
      `INSERT INTO ciudades (pais_id, nombre, slug, descripcion) VALUES ($1, $2, $3, $4)`,
      [paisId, ciudad_nombre, slugify(ciudad_nombre), ciudad_descripcion || null]
    );
  }

  // Nota: las casillas de "notificarme de nuevos destinos" (en registro y
  // en la suscripcion del inicio) guardan la preferencia en la base de
  // datos, pero el envio automatico de ese correo queda para una entrega
  // futura -- no forma parte del alcance de esta actividad.

  res.redirect('/admin');
});

// --- Editar foto de portada / nombre de un pais ---
router.post('/paises/:id/editar', requireAdmin, async (req, res) => {
  const { nombre, foto_portada } = req.body;
  await pool.query(
    `UPDATE paises SET nombre = $1, foto_portada = $2 WHERE id = $3`,
    [nombre, foto_portada || null, req.params.id]
  );
  res.redirect('/admin');
});

// --- Eliminar un pais (borra en cascada sus ciudades y fotos) ---
router.post('/paises/:id/eliminar', requireAdmin, async (req, res) => {
  await pool.query(`DELETE FROM paises WHERE id = $1`, [req.params.id]);
  res.redirect('/admin');
});

// --- Agregar ciudad a un pais existente ---
router.post('/paises/:paisId/ciudades', requireAdmin, async (req, res) => {
  const { nombre, descripcion } = req.body;
  await pool.query(
    `INSERT INTO ciudades (pais_id, nombre, slug, descripcion) VALUES ($1, $2, $3, $4)`,
    [req.params.paisId, nombre, slugify(nombre), descripcion || null]
  );
  res.redirect('/admin');
});

// --- Eliminar ciudad ---
router.post('/ciudades/:id/eliminar', requireAdmin, async (req, res) => {
  await pool.query(`DELETE FROM ciudades WHERE id = $1`, [req.params.id]);
  res.redirect('/admin');
});

// --- Agregar foto a una ciudad (la URL ya viene de Cloudinary, subida desde el navegador) ---
router.post('/ciudades/:ciudadId/fotos', requireAdmin, async (req, res) => {
  const { url_imagen, descripcion } = req.body;
  if (url_imagen) {
    await pool.query(
      `INSERT INTO fotos (ciudad_id, url_imagen, descripcion) VALUES ($1, $2, $3)`,
      [req.params.ciudadId, url_imagen, descripcion || null]
    );
  }
  res.redirect('/admin');
});

// --- Reemplazar la imagen de una foto ya existente ---
router.post('/fotos/:id/editar', requireAdmin, async (req, res) => {
  const { url_imagen, descripcion } = req.body;
  await pool.query(
    `UPDATE fotos SET url_imagen = $1, descripcion = $2 WHERE id = $3`,
    [url_imagen, descripcion || null, req.params.id]
  );
  res.redirect('/admin');
});

// --- Eliminar foto ---
router.post('/fotos/:id/eliminar', requireAdmin, async (req, res) => {
  await pool.query(`DELETE FROM fotos WHERE id = $1`, [req.params.id]);
  res.redirect('/admin');
});

// --- Eliminar comentario (moderacion) ---
router.post('/comentarios/:id/eliminar', requireAdmin, async (req, res) => {
  await pool.query(`DELETE FROM comentarios WHERE id = $1`, [req.params.id]);
  res.redirect('/admin');
});

module.exports = router;
