# TengriTrails

**Team:** Team __ (fill in the number from the registration sheet)
**Members:** Adil Zharas · Almat Bilyalov
**Course:** VR 113153 Web Development II · Instructor: Botagoz Absattar · Defense: 17 December 2026, 10:00

## Description

TengriTrails is a hiking guide for Kazakhstan. Hikers register, add trails (with distance, elevation, region, difficulty and a photo) and write one review per trail. Visitors can search, filter and sort the trails, read reviews, and see the current weather at the trail.

> One-sentence description for the registration sheet: *A hiking trail guide for Kazakhstan where hikers add trails and share ratings and reviews.*

## Features

- **Trails**: full CRUD (create, list, details, edit, delete) with photo upload
- **Reviews**: full CRUD with a details page for each review, one review per user per trail, rating 1-5; the trail's average rating is recalculated automatically
- **Search, filter, sort and pagination done in MongoDB** (`$regex` search, `sort()`, `skip()`/`limit()`), 9 trails per page and 10 reviews per page
- **Accounts**: registration and login with bcrypt-hashed passwords, sessions stored in MongoDB, roles `user` and `admin`, protected routes (only the owner or an admin can edit or delete)
- **Server-side validation**: Mongoose schema rules, messages shown above the form, user's input kept, duplicate checks
- **Delete confirmation** before anything is removed
- **Weather widget** on each trail page (public Open-Meteo API through Axios, with timeout and error handling)
- **REST API** (JSON): `/api/trails`, `/api/trails/:id`, `/api/trails/:id/reviews`, `/api/stats`
- **Real trail photos** linked from Wikimedia Commons, with author and licence shown
- **Responsive** Bootstrap 5 layout with its own theme (Fraunces and Manrope fonts, served locally), custom 404 page and central error handler (the app also survives a stopped database and shows a 503 page)

## Technologies

Node.js · Express 4 · EJS + express-ejs-layouts · MongoDB · Mongoose 9 · dotenv · express-session + connect-mongo · bcryptjs · multer · Axios · method-override · Bootstrap 5 · Fontsource (Fraunces, Manrope)

## Setup

Requirements: Node.js 20.19 or newer (22 LTS recommended) and a running MongoDB (local `mongod` or a MongoDB Atlas connection string).

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env  - then edit the values
node seed.js              # loads 3 users, 16 trails and 24 reviews
npm start                 # http://localhost:3000   (npm run dev uses nodemon)
```

`.env` variables (see `.env.example`):

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | HTTP port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/tengri_trails` |
| `SESSION_SECRET` | long random string used to sign session cookies | `change-me-...` |

Optional: with the app running, `node tests/smoke.js` runs 56 automatic checks over HTTP (pages, validation, auth, CRUD, search, sort, pagination, errors). It needs freshly seeded data (`node seed.js`).

## Test logins

| Role | Email | Password |
|---|---|---|
| Admin | `admin@tengritrails.kz` | `admin123` |
| User | `aigerim@example.com` | `hiker123` |
| User | `dias@example.com` | `hiker123` |

## Project structure

```
app.js                 Express setup, middleware, routes, error handlers
config/db.js           Mongoose connection
models/                User, Trail, Review (schemas, validation, references)
controllers/           request handling and database access (via Mongoose models)
routes/                Express routers (no database code)
middleware/            auth, id validation, upload (multer), error handling
services/weather.js    Axios call to the Open-Meteo API
utils/helpers.js       regex escaping, pagination, error formatting, permissions
data/photos.js         links and credits for the seeded trail photos
views/                 layouts/, partials/ (header, footer, flash, errors, pagination...), pages/
public/                CSS, client JS, uploaded images
seed.js                sample data
tests/smoke.js         HTTP smoke tests
docs/                  database diagram (PNG, PDF, SVG, editable .drawio)
```

Request flow: `routes/*.js` match the URL and run middleware → a controller calls Mongoose models → the controller renders an EJS view (or redirects) → any error goes to `middleware/errorHandler.js`.

## Data model

See `docs/database-diagram.png` (also `.pdf`, and `.drawio` which can be opened and edited in draw.io).

- **User** (`name`, `email` unique, `password` hashed, `role`)
- **Trail** (`name` unique, `region`, `difficulty`, `lengthKm`, `elevationGainM`, `durationHours`, `bestSeason`, `description`, `latitude`, `longitude`, `image`, `createdBy` -> User, `avgRating`, `reviewCount`)
- **Review** (`trail` -> Trail, `user` -> User, `rating`, `title`, `text`, `visitDate`); unique index on (`trail`, `user`)

References are read with `populate()` (for example `Trail.find().populate('createdBy', 'name')` and `Review.find().populate('trail').populate('user')`).

## Work split

Each member owns complete vertical slices (model, controller, routes and views), not "front end vs back end":

| Member | Owns |
|---|---|
| Adil Zharas | `Trail` model, trail CRUD (controller, routes, views), search / filter / sort / pagination of the trail list, image upload, seed data |
| Almat Bilyalov | `Review` model, review CRUD including the details page (controller, routes, views), `User` model with registration, login, roles and sessions, REST API, weather service |

Shared: layout and partials, error handling, README, diagram. (Edit this table so it matches the real Git history.)

## Screenshots

### Home

![Home](docs/screenshots/home.png)

### Trail list with filters and pagination

![Trail list with filters and pagination](docs/screenshots/trails.png)

### Trail details with reviews and weather

![Trail details with reviews and weather](docs/screenshots/trail-detail.png)

### Review details

![Review details](docs/screenshots/review-detail.png)

### Trail form with validation errors

![Trail form with validation errors](docs/screenshots/trail-form-errors.png)

### Profile

![Profile](docs/screenshots/profile.png)

### Login

![Login](docs/screenshots/login.png)

### Custom 404 page

![Custom 404 page](docs/screenshots/404.png)

## Optional extensions implemented

Authentication with roles (+2) · public API through Axios (+1) · REST API (+1) · image upload with multer (+1).

## Sources and credits

- Express, Mongoose, EJS, multer and Axios official documentation
- Open-Meteo free weather API (https://open-meteo.com)
- Bootstrap 5, and the Fraunces and Manrope fonts through Fontsource (installed with npm)
- Trail photos: Wikimedia Commons, each under its own Creative Commons or public domain licence; authors are listed in `data/photos.js` and on the About page. Linked photos need an internet connection.
- Trail facts in the seed data are written in our own words as sample data

## AI declaration

*To be completed and signed by both members before submission. Only sign what is true.*

- **Tools used:** Claude (Anthropic) - _add any other tool you really used_
- **Share of the code that started as AI output:** roughly 70%
- **Parts written or changed mainly by hand:** config and data, manually configured the MongoDB
- **Our review and testing:** Adil Zharas gave Claude the course requirements, asked for the fixes, the new design and the real photos, ran the app and confirmed that the pages open. The automated tests, screenshots and code checks were run by Claude. Almat Bilyalov: done the  model, review CRUD including the details page (controller, routes, views)
- **Understanding:** both members have read the code and can explain every part of it without AI assistance.
