// Session based authentication helpers.

// Makes the logged-in user, flash message and request path available in every view.
function setLocals(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  res.locals.currentPath = req.path;
  delete req.session.flash; // show a flash message only once
  next();
}

// Redirect guests to the login page and remember where they wanted to go.
function requireLogin(req, res, next) {
  if (req.session.user) return next();
  req.session.returnTo = req.originalUrl;
  req.session.flash = { type: 'warning', message: 'Please log in to continue.' };
  res.redirect('/login');
}

function requireAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin') return next();
  const err = new Error('Only administrators can do that.');
  err.status = 403;
  next(err);
}

module.exports = { setLocals, requireLogin, requireAdmin };
