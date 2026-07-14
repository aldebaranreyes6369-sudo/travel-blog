function requireUser(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  // Guarda a donde queria ir, para regresarlo ahi despues de iniciar sesion
  req.session.redirectTo = req.originalUrl;
  return res.redirect('/login');
}

module.exports = requireUser;
