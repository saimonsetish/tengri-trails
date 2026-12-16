const User = require('../models/User');
const Trail = require('../models/Trail');
const Review = require('../models/Review');
const { extractErrors } = require('../utils/helpers');

exports.registerForm = (req, res) => {
  res.render('pages/auth/register', { title: 'Register', errors: [], values: {} });
};

exports.register = async (req, res, next) => {
  const { name, email, password, confirmPassword } = req.body;
  const values = { name, email };
  try {
    if (password !== confirmPassword) {
      return res.status(400).render('pages/auth/register', {
        title: 'Register',
        errors: ['Passwords do not match'],
        values,
      });
    }
    // role is never taken from the form: everybody who registers is a normal user
    const user = await User.create({ name, email, password });
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = { id: user._id.toString(), name: user.name, role: user.role };
      req.session.flash = { type: 'success', message: `Welcome to TengriTrails, ${user.name}!` };
      res.redirect('/trails');
    });
  } catch (err) {
    const errors = extractErrors(err);
    if (errors) {
      return res.status(400).render('pages/auth/register', { title: 'Register', errors, values });
    }
    next(err);
  }
};

exports.loginForm = (req, res) => {
  res.render('pages/auth/login', { title: 'Log in', errors: [], values: {} });
};

exports.login = async (req, res, next) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    // same message for "no such user" and "wrong password" so emails cannot be guessed
    if (!user || !(await user.comparePassword(String(password || '')))) {
      return res.status(401).render('pages/auth/login', {
        title: 'Log in',
        errors: ['Invalid email or password'],
        values: { email },
      });
    }
    const returnTo = req.session.returnTo || '/trails';
    // regenerate the session id after login to prevent session fixation
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = { id: user._id.toString(), name: user.name, role: user.role };
      req.session.flash = { type: 'success', message: `Welcome back, ${user.name}!` };
      // only allow local paths ('//host' would be an open redirect)
      res.redirect(returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/trails');
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
};

// "My profile": the trails and reviews of the logged-in user
exports.profile = async (req, res, next) => {
  try {
    const userId = req.session.user.id;
    const [trails, reviews] = await Promise.all([
      Trail.find({ createdBy: userId }).sort({ createdAt: -1 }),
      Review.find({ user: userId }).populate('trail', 'name').sort({ createdAt: -1 }),
    ]);
    res.render('pages/auth/profile', { title: 'My profile', trails, reviews });
  } catch (err) {
    next(err);
  }
};
