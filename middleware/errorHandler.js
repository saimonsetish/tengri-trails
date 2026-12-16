// Custom 404 for any URL that no route matched.
function notFound(req, res, next) {
  const err = new Error('Page not found');
  err.status = 404;
  next(err);
}

// Central error handler: every error from routes, controllers or middleware ends here,
// so the server never crashes on bad input or a database error.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'CastError') {
    status = 404;
    message = 'Page not found';
  } else if (err.name === 'MongoServerSelectionError' || err.name === 'MongooseServerSelectionError') {
    status = 503;
    message = 'The database is not available right now. Please try again later.';
  } else if (status === 500) {
    console.error(err); // log details on the server only
    message = 'Something went wrong on our side. Please try again.';
  }

  if (res.headersSent) return;

  // API requests get JSON, pages get the HTML error view
  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ error: message });
  }
  res.status(status).render(status === 404 ? 'pages/404' : 'pages/error', {
    title: status === 404 ? 'Page not found' : 'Error',
    status,
    message,
  });
}

module.exports = { notFound, errorHandler };
