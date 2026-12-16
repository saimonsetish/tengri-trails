const Trail = require('../models/Trail');
const Review = require('../models/Review');
const { queryText, escapeRegex, extractErrors, parsePage, paginationInfo, canModify } = require('../utils/helpers');

const PAGE_SIZE = 10;
const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  rating_desc: { rating: -1, createdAt: -1 },
  rating_asc: { rating: 1, createdAt: -1 },
  visit: { visitDate: -1 },
};

const notFound = (msg) => Object.assign(new Error(msg), { status: 404 });
const forbidden = (msg) => Object.assign(new Error(msg), { status: 403 });

function pickFields(body) {
  const { rating, title, text, visitDate } = body;
  return { rating, title, text, visitDate };
}

// ---- READ (list of all reviews: text search, rating filter, sort, pagination) ----
exports.index = async (req, res, next) => {
  try {
    const filter = {};
    const q = queryText(req.query.q);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { text: rx }];
    }
    const minRating = parseInt(req.query.minRating, 10);
    if (minRating >= 1 && minRating <= 5) filter.rating = { $gte: minRating };

    const sortKey = SORTS[req.query.sort] ? req.query.sort : 'newest';
    const total = await Review.countDocuments(filter);
    const pagination = paginationInfo(total, parsePage(req.query.page), PAGE_SIZE);
    const reviews = await Review.find(filter)
      .sort({ ...SORTS[sortKey], _id: 1 })
      .skip((pagination.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('trail', 'name')
      .populate('user', 'name');

    res.render('pages/reviews/index', {
      title: 'All reviews',
      reviews,
      pagination,
      sortKey,
      filters: { q, minRating: queryText(req.query.minRating) },
    });
  } catch (err) {
    next(err);
  }
};

// ---- READ (details of one review) ----
exports.show = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('trail', 'name region')
      .populate('user', 'name');
    if (!review) return next(notFound('Review not found'));
    res.render('pages/reviews/show', {
      title: review.title,
      review,
      // the author or an admin sees the edit and delete buttons
      canEdit: canModify(req.session.user, review.user && review.user._id),
    });
  } catch (err) {
    next(err);
  }
};

// ---- CREATE ----
exports.newForm = async (req, res, next) => {
  try {
    const trail = await Trail.findById(req.params.trailId);
    if (!trail) return next(notFound('Trail not found'));
    const existing = await Review.findOne({ trail: trail._id, user: req.session.user.id });
    if (existing) {
      req.session.flash = { type: 'info', message: 'You already reviewed this trail. You can edit your review.' };
      return res.redirect(`/reviews/${existing._id}/edit`);
    }
    res.render('pages/reviews/form', {
      title: `Review ${trail.name}`, trail, review: {}, errors: [], action: `/trails/${trail._id}/reviews`, isEdit: false,
    });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  const values = pickFields(req.body);
  try {
    const trail = await Trail.findById(req.params.trailId);
    if (!trail) return next(notFound('Trail not found'));
    await Review.create({ ...values, trail: trail._id, user: req.session.user.id });
    await Review.updateTrailStats(trail._id);
    req.session.flash = { type: 'success', message: 'Thank you! Your review was published.' };
    res.redirect(`/trails/${trail._id}`);
  } catch (err) {
    const errors = extractErrors(err);
    if (errors) {
      const trail = await Trail.findById(req.params.trailId).catch(() => null);
      if (!trail) return next(notFound('Trail not found'));
      // duplicate key means the user already reviewed this trail
      const msgs = err.code === 11000 ? ['You have already reviewed this trail'] : errors;
      return res.status(400).render('pages/reviews/form', {
        title: `Review ${trail.name}`, trail, review: values, errors: msgs,
        action: `/trails/${trail._id}/reviews`, isEdit: false,
      });
    }
    next(err);
  }
};

// ---- UPDATE ----
exports.editForm = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate('trail', 'name');
    if (!review) return next(notFound('Review not found'));
    if (!canModify(req.session.user, review.user)) return next(forbidden('You can only edit your own reviews.'));
    res.render('pages/reviews/form', {
      title: 'Edit review', trail: review.trail, review, errors: [],
      action: `/reviews/${review._id}?_method=PUT`, isEdit: true,
    });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  const values = pickFields(req.body);
  try {
    const review = await Review.findById(req.params.id).populate('trail', 'name');
    if (!review) return next(notFound('Review not found'));
    if (!canModify(req.session.user, review.user)) return next(forbidden('You can only edit your own reviews.'));
    try {
      review.set(values);
      await review.save(); // runs validators
    } catch (err) {
      const errors = extractErrors(err);
      if (!errors) throw err;
      return res.status(400).render('pages/reviews/form', {
        title: 'Edit review', trail: review.trail, review: { ...values, _id: review._id }, errors,
        action: `/reviews/${review._id}?_method=PUT`, isEdit: true,
      });
    }
    await Review.updateTrailStats(review.trail._id);
    req.session.flash = { type: 'success', message: 'Review updated.' };
    res.redirect(`/trails/${review.trail._id}`);
  } catch (err) {
    next(err);
  }
};

// ---- DELETE ----
exports.destroy = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(notFound('Review not found'));
    if (!canModify(req.session.user, review.user)) return next(forbidden('You can only delete your own reviews.'));
    await review.deleteOne();
    await Review.updateTrailStats(review.trail);
    req.session.flash = { type: 'success', message: 'Review deleted.' };
    res.redirect(`/trails/${review.trail}`);
  } catch (err) {
    next(err);
  }
};
