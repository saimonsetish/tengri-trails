// Express app setup: middleware, routes, error handling.
require('dotenv').config();
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const { MongoStore } = require('connect-mongo'); // connect-mongo v6 exports a named MongoStore
const methodOverride = require('method-override');

const connectDB = require('./config/db');
const { setLocals } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// --- view engine: EJS with a shared layout ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// --- parsers, static files, method override (HTML forms only support GET/POST) ---
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
// Bootstrap and the fonts are served from node_modules, so styling works without internet
const vendor = (pkg) => express.static(path.join(__dirname, 'node_modules', pkg));
app.use('/vendor/bootstrap', vendor('bootstrap/dist'));
app.use('/vendor/manrope', vendor('@fontsource-variable/manrope'));
app.use('/vendor/fraunces', vendor('@fontsource-variable/fraunces'));
// photo helpers that every view can use
Object.assign(app.locals, require('./utils/photos'));
app.use(methodOverride('_method', { methods: ['POST'] })); // reads ?_method=PUT|DELETE from the query string

// --- sessions are stored in MongoDB so logins survive a server restart ---
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-only-secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 },
  })
);
app.use(setLocals);

// --- routes ---
app.use('/', require('./routes/pageRoutes'));
app.use('/', require('./routes/authRoutes'));
app.use('/trails', require('./routes/trailRoutes'));
app.use('/reviews', require('./routes/reviewRoutes'));
app.use('/api', require('./routes/apiRoutes'));

// --- 404 and central error handler (must be last) ---
app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => app.listen(PORT, () => console.log(`TengriTrails running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Could not start the server:', err.message);
    process.exit(1);
  });

module.exports = app;
