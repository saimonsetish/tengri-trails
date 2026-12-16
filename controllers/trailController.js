const fs = require('fs');
const path = require('path');
const Trail = require('../models/Trail');
const Review = require('../models/Review');
const { getWeather } = require('../services/weather');
const { queryText, escapeRegex, extractErrors, parsePage, paginationInfo, canModify } = require('../utils/helpers');

const PAGE_SIZE = 9;

// Allowed sort options: the key comes from the URL, the value is the MongoDB sort.
// _id is added as a last key so pages stay stable when values are equal.
const SORTS = {
  rating: { avgRating: -1, reviewCount: -1 },
  newest: { createdAt: -1 },
  popular: { reviewCount: -1, avgRating: -1 },
  length_asc: { lengthKm: 1 },
  length_desc: { lengthKm: -1 },
  name: { name: 1 },
};

// Builds the filter + sort from the query string. Shared by the HTML list and the JSON API.
function buildListQuery(query) {
  const filter = {};
  const q = queryText(query.q);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { region: rx }];
  }
  if (Trail.DIFFICULTIES.includes(query.difficulty)) filter.difficulty = query.difficulty;
  if (Trail.REGIONS.includes(query.region)) filter.region = query.region;

  const sortKey = SORTS[query.sort] ? query.sort : 'rating';
  return { filter, sortKey, sort: { ...SORTS[sortKey], _id: 1 } };
}

async function runList(query) {
  const { filter, sortKey, sort } = buildListQuery(query);
  const total = await Trail.countDocuments(filter);
  const pagination = paginationInfo(total, parsePage(query.page), PAGE_SIZE);
  const trails = await Trail.find(filter)
    .sort(sort)
    .skip((pagination.page - 1) * PAGE_SIZE) // pagination in MongoDB, not in the browser
    .limit(PAGE_SIZE)
    .populate('createdBy', 'name');
  return { trails, pagination, sortKey };
}

exports.runList = runList;

// Fields the form is allowed to set (protects against mass assignment)
function pickFields(body) {
  const { name, region, difficulty, lengthKm, elevationGainM, durationHours, bestSeason, description, latitude, longitude } = body;
  return { name, region, difficulty, lengthKm, elevationGainM, durationHours, bestSeason, description, latitude, longitude };
}

function formOptions() {
  return { regions: Trail.REGIONS, difficulties: Trail.DIFFICULTIES, seasons: Trail.SEASONS };
}

function removeFile(fileName) {
  if (!fileName || fileName.startsWith('http')) return; // linked photos are not files of ours
  fs.unlink(path.join(__dirname, '..', 'public', 'uploads', fileName), () => {}); // ignore if missing
}

// ---- Home page: top rated trails and some numbers ----
exports.home = async (req, res, next) => {
  try {
    const [topTrails, trailCount, reviewCount] = await Promise.all([
      Trail.find({ reviewCount: { $gt: 0 } }).sort({ avgRating: -1, reviewCount: -1 }).limit(3),
      Trail.countDocuments(),
      Review.countDocuments(),
    ]);
    res.render('pages/home', { title: 'Hiking trails of Kazakhstan', topTrails, trailCount, reviewCount });
  } catch (err) {
    next(err);
  }
};

// ---- READ (list with search, filter, sort, pagination) ----
exports.index = async (req, res, next) => {
  try {
    const { trails, pagination, sortKey } = await runList(req.query);
    res.render('pages/trails/index', {
      title: 'All trails',
      trails,
      pagination,
      sortKey,
      filters: { q: queryText(req.query.q), region: queryText(req.query.region), difficulty: queryText(req.query.difficulty) },
      ...formOptions(),
    });
  } catch (err) {
    next(err);
  }
};

// ---- READ (details) ----
exports.show = async (req, res, next) => {
  try {
    const trail = await Trail.findById(req.params.id).populate('createdBy', 'name');
    if (!trail) return next(Object.assign(new Error('Trail not found'), { status: 404 }));

    const [reviews, weather] = await Promise.all([
      Review.find({ trail: trail._id }).populate('user', 'name').sort({ createdAt: -1 }),
      getWeather(trail.latitude, trail.longitude),
    ]);
    const user = req.session.user;
    const myReview = user ? reviews.find((r) => String(r.user._id) === user.id) : null;

    res.render('pages/trails/show', {
      title: trail.name,
      trail,
      reviews,
      weather,
      myReview,
      canEdit: canModify(user, trail.createdBy._id),
    });
  } catch (err) {
    next(err);
  }
};

// ---- CREATE ----
exports.newForm = (req, res) => {
  res.render('pages/trails/form', {
    title: 'Add a trail',
    trail: {},
    errors: [],
    action: '/trails',
    isEdit: false,
    ...formOptions(),
  });
};

exports.create = async (req, res, next) => {
  const values = pickFields(req.body);
  try {
    if (req.uploadError) {
      removeFile(req.file && req.file.filename);
      return res.status(400).render('pages/trails/form', {
        title: 'Add a trail', trail: values, errors: [req.uploadError], action: '/trails', isEdit: false, ...formOptions(),
      });
    }
    const trail = await Trail.create({
      ...values,
      image: req.file ? req.file.filename : '',
      createdBy: req.session.user.id,
    });
    req.session.flash = { type: 'success', message: 'Trail added.' };
    res.redirect(`/trails/${trail._id}`);
  } catch (err) {
    removeFile(req.file && req.file.filename); // do not keep an upload for a trail that was not saved
    const errors = extractErrors(err);
    if (errors) {
      return res.status(400).render('pages/trails/form', {
        title: 'Add a trail', trail: values, errors, action: '/trails', isEdit: false, ...formOptions(),
      });
    }
    next(err);
  }
};

// ---- UPDATE ----
exports.editForm = async (req, res, next) => {
  try {
    const trail = await Trail.findById(req.params.id);
    if (!trail) return next(Object.assign(new Error('Trail not found'), { status: 404 }));
    if (!canModify(req.session.user, trail.createdBy)) {
      return next(Object.assign(new Error('You can only edit your own trails.'), { status: 403 }));
    }
    res.render('pages/trails/form', {
      title: `Edit ${trail.name}`, trail, errors: [], action: `/trails/${trail._id}?_method=PUT`, isEdit: true, ...formOptions(),
    });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  const values = pickFields(req.body);
  try {
    const trail = await Trail.findById(req.params.id);
    if (!trail) return next(Object.assign(new Error('Trail not found'), { status: 404 }));
    if (!canModify(req.session.user, trail.createdBy)) {
      removeFile(req.file && req.file.filename);
      return next(Object.assign(new Error('You can only edit your own trails.'), { status: 403 }));
    }
    const rerender = (errors) =>
      res.status(400).render('pages/trails/form', {
        title: `Edit ${trail.name}`,
        trail: { ...values, _id: trail._id, image: trail.image },
        errors,
        action: `/trails/${trail._id}?_method=PUT`,
        isEdit: true,
        ...formOptions(),
      });

    if (req.uploadError) {
      removeFile(req.file && req.file.filename);
      return rerender([req.uploadError]);
    }

    const oldImage = trail.image;
    trail.set(values);
    if (req.file) trail.image = req.file.filename;
    // save() runs all schema validators (updateOne would skip them by default)
    await trail.save();
    if (req.file) removeFile(oldImage);

    req.session.flash = { type: 'success', message: 'Trail updated.' };
    res.redirect(`/trails/${trail._id}`);
  } catch (err) {
    removeFile(req.file && req.file.filename);
    const errors = extractErrors(err);
    if (errors) {
      return res.status(400).render('pages/trails/form', {
        title: 'Edit trail',
        trail: { ...values, _id: req.params.id },
        errors,
        action: `/trails/${req.params.id}?_method=PUT`,
        isEdit: true,
        ...formOptions(),
      });
    }
    next(err);
  }
};

// ---- DELETE (also removes the trail's reviews and its image) ----
exports.destroy = async (req, res, next) => {
  try {
    const trail = await Trail.findById(req.params.id);
    if (!trail) return next(Object.assign(new Error('Trail not found'), { status: 404 }));
    if (!canModify(req.session.user, trail.createdBy)) {
      return next(Object.assign(new Error('You can only delete your own trails.'), { status: 403 }));
    }
    await Review.deleteMany({ trail: trail._id }); // no orphan reviews
    await trail.deleteOne();
    removeFile(trail.image);
    req.session.flash = { type: 'success', message: `"${trail.name}" was deleted.` };
    res.redirect('/trails');
  } catch (err) {
    next(err);
  }
};
