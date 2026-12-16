const mongoose = require('mongoose');

// Stops requests like /trails/abc before they reach the database (would throw a CastError).
// Missing documents then become a normal 404 page instead of a crash.
function validateObjectId(...paramNames) {
  return (req, res, next) => {
    for (const name of paramNames) {
      if (!mongoose.isValidObjectId(req.params[name])) {
        const err = new Error('Page not found');
        err.status = 404;
        return next(err);
      }
    }
    next();
  };
}

module.exports = validateObjectId;
