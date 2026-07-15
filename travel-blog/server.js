require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const initSchema = require('./db/schema');
const seedDestinos = require('./db/seed');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'clave-temporal-cambiar',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 4 }, // 4 horas
}));

app.use('/', require('./routes/pages'));
app.use('/', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => {
  res.status(404).render('404');
});

const PORT = process.env.PORT || 3000;

initSchema()
  .then(() => seedDestinos())
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('No se pudo iniciar: fallo al conectar/crear el esquema de la base de datos.');
    console.error(err);
    process.exit(1);
  });
