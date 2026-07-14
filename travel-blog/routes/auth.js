const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const pool = require('../db/pool');
const { enviarRecuperacionContrasena } = require('../lib/mailer');

// --- Registro ---
router.get('/registro', (req, res) => {
  res.render('auth/registro', { error: null });
});

router.post('/registro', async (req, res) => {
  const { nombre, email, password, notificar_nuevos_destinos } = req.body;

  if (!nombre || !email || !password) {
    return res.render('auth/registro', { error: 'Todos los campos son obligatorios.' });
  }
  if (password.length < 6) {
    return res.render('auth/registro', { error: 'La contraseña debe tener al menos 6 caracteres.' });
  }

  try {
    const { rows: existentes } = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existentes.length > 0) {
      return res.render('auth/registro', { error: 'Ya existe una cuenta con ese correo.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const quiereNotificaciones = notificar_nuevos_destinos === 'on';
    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, notificar_nuevos_destinos)
       VALUES ($1, $2, $3, $4) RETURNING id, nombre`,
      [nombre, email, passwordHash, quiereNotificaciones]
    );

    req.session.userId = rows[0].id;
    req.session.userNombre = rows[0].nombre;

    const destino = req.session.redirectTo || '/';
    delete req.session.redirectTo;
    res.redirect(destino);
  } catch (err) {
    console.error('Error en registro:', err);
    res.render('auth/registro', { error: 'Ocurrio un error, intenta de nuevo.' });
  }
});

// --- Login ---
router.get('/login', (req, res) => {
  res.render('auth/login', { error: null });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const { rows } = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    const usuario = rows[0];

    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      return res.render('auth/login', { error: 'Correo o contraseña incorrectos.' });
    }

    req.session.userId = usuario.id;
    req.session.userNombre = usuario.nombre;

    const destino = req.session.redirectTo || '/';
    delete req.session.redirectTo;
    res.redirect(destino);
  } catch (err) {
    console.error('Error en login:', err);
    res.render('auth/login', { error: 'Ocurrio un error, intenta de nuevo.' });
  }
});

router.post('/logout', (req, res) => {
  const volverA = req.body.volver_a || '/';
  req.session.userId = null;
  req.session.userNombre = null;
  res.redirect(volverA);
});

// --- Recuperar contraseña: paso 1, pedir el correo ---
router.get('/recuperar', (req, res) => {
  res.render('auth/recuperar', { enviado: false, error: null });
});

router.post('/recuperar', async (req, res) => {
  const { email } = req.body;
  try {
    const { rows } = await pool.query('SELECT id, nombre FROM usuarios WHERE email = $1', [email]);
    const usuario = rows[0];

    // Por seguridad, mostramos el mismo mensaje exista o no la cuenta
    // (asi nadie puede usar este formulario para adivinar que correos estan registrados).
    if (usuario) {
      const token = crypto.randomBytes(32).toString('hex');
      const expira = new Date(Date.now() + 1000 * 60 * 60); // 1 hora
      await pool.query(
        'UPDATE usuarios SET reset_token = $1, reset_token_expira = $2 WHERE id = $3',
        [token, expira, usuario.id]
      );
      await enviarRecuperacionContrasena(email, usuario.nombre, token).catch((e) =>
        console.error('Error enviando correo de recuperacion:', e.message)
      );
    }

    res.render('auth/recuperar', { enviado: true, error: null });
  } catch (err) {
    console.error('Error en /recuperar:', err);
    res.render('auth/recuperar', { enviado: false, error: 'Ocurrio un error, intenta de nuevo.' });
  }
});

// --- Recuperar contraseña: paso 2, formulario con el token para escribir la nueva ---
router.get('/restablecer/:token', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id FROM usuarios WHERE reset_token = $1 AND reset_token_expira > NOW()',
    [req.params.token]
  );
  if (rows.length === 0) {
    return res.render('auth/restablecer', { valido: false, token: null, error: null });
  }
  res.render('auth/restablecer', { valido: true, token: req.params.token, error: null });
});

router.post('/restablecer/:token', async (req, res) => {
  const { password } = req.body;
  const { rows } = await pool.query(
    'SELECT id FROM usuarios WHERE reset_token = $1 AND reset_token_expira > NOW()',
    [req.params.token]
  );
  const usuario = rows[0];

  if (!usuario) {
    return res.render('auth/restablecer', { valido: false, token: null, error: null });
  }
  if (!password || password.length < 6) {
    return res.render('auth/restablecer', {
      valido: true,
      token: req.params.token,
      error: 'La contraseña debe tener al menos 6 caracteres.',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query(
    'UPDATE usuarios SET password_hash = $1, reset_token = NULL, reset_token_expira = NULL WHERE id = $2',
    [passwordHash, usuario.id]
  );

  res.redirect('/login');
});

module.exports = router;
