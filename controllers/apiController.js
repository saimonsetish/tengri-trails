// REST API (bonus): JSON endpoints that sit next to the EJS pages.
const Trail = require('../models/Trail');
const Review = require('../models/Review');
const { runList } = require('./trailController');

const notFound = (msg) => Object.assign(new Error(msg), { status: 404 });

// GET /api/trails?q=&region=&difficulty=&sort=&page=
exports.listTrails = async (req, res, next) => {
  try {
    const { trails, pagination } = await runList(req.query);
    res.json({ pagination, data: trails });
  } catch (err) {
    next(err);
  }
};

// GET /api/trails/:id
exports.getTrail = async (req, res, next) => {
  try {
    const trail = await Trail.findById(req.params.id).populate('createdBy', 'name');
    if (!trail) return next(notFound('Trail not found'));
    res.json({ data: trail });
  } catch (err) {
    next(err);
  }
};

// GET /api/trails/:id/reviews
exports.trailReviews = async (req, res, next) => {
  try {
    const exists = await Trail.exists({ _id: req.params.id });
    if (!exists) return next(notFound('Trail not found'));
    const reviews = await Review.find({ trail: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
    res.json({ count: reviews.length, data: reviews });
  } catch (err) {
    next(err);
  }
};

// GET /api/stats
exports.stats = async (req, res, next) => {
  try {
    const byDifficulty = await Trail.aggregate([
      { $group: { _id: '$difficulty', trails: { $sum: 1 }, avgLengthKm: { $avg: '$lengthKm' } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({
      trails: await Trail.countDocuments(),
      reviews: await Review.countDocuments(),
      byDifficulty,
    });
  } catch (err) {
    next(err);
  }
};
