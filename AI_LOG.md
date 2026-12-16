# AI_LOG.md - TengriTrails

Tool for all entries below: **Claude** (Anthropic), used in chat and Claude Code sessions on 2026-12-16.
Each entry records what was asked, what came back, how it was checked, and what had to be fixed.
"Commit" lines must be filled with the real hash after the change is committed in Git.

Entries 1-13: Adil Zharas ran these sessions, giving the requirements and requests. The code, fixes and checks described in them were done by Claude unless an entry says otherwise.

> Team members: add your own entries below the last one as you continue to work (explaining code, small changes, bug fixes). Every member must appear in the log.

---

### Entry 1 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Think of the ways and the whole plan to complete the task according to requirements (EJS + Express + MongoDB/Mongoose, MVC, 3 models, CRUD, search/sort/pagination, validation, seed, README)
- Prompt: Uploaded the "Web Development 2 - Group Project Requirements" PDF and asked: "Analyze this sent document and briefly tell me what are the criteria here, what am I required to do and let's start with the scratch of the project together"
- Output used: folder layout from the requirements (`models/`, `controllers/`, `routes/`, `middleware/`, `views/`, `public/`, `seed.js`, `.env.example`, `.gitignore`), choice of the app idea (hiking trail guide for Kazakhstan)
- Problems found: the first `package.json` pinned `multer ^1.4.5-lts.1`, an old line of the library with known security advisories
- Changes made: upgraded to `multer ^2.0.2`, then ran `npm install` and `npm audit`, which listed no multer finding afterwards
- Commit: ________
- What I learned: AI suggests dependency versions from older training data, so versions must be checked with `npm audit`

### Entry 2 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Mongoose schemas for `User`, `Trail`, `Review` with references, validation and a unique per-user-per-trail review rule
- Prompt: part of the same request; requirement used: "at least 3 models, 2 linked by ObjectId + ref, populate(), at least 3 other validation rules"
- Output used: `models/User.js`, `models/Trail.js`, `models/Review.js` (required fields, min/max, enum, match, unique, custom validator for the visit date, compound unique index)
- Problems found: none in the first run. Checked by sending invalid data through the forms (rating 9, future date, latitude 99, duplicate email, duplicate trail name) and reading the messages
- Changes made: none
- Commit: ________
- What I learned: validators run on `save()`/`create()` but not on `updateOne()` by default, so the update controllers load the document, call `set()` and then `save()`

### Entry 3 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Trail controller with search, filter, sort and pagination in MongoDB queries
- Prompt: part of the same request; requirement: "text search and sort by at least 2 fields, done by MongoDB queries; pagination with skip() and limit()"
- Output used: `controllers/trailController.js` (`buildListQuery`, `$or` with an escaped `RegExp`, whitelist of sort options, `countDocuments`, `skip`, `limit`)
- Problems found: none. Tested `?q=([` (regex characters), `?page=abc`, 16 trails on 2 pages (9 + 7), sort by length and rating
- Changes made: none
- Commit: ________
- What I learned: user text must go through `escapeRegex()` before `new RegExp()`, otherwise a search like `([` crashes the request; sort keys are taken from a whitelist, never straight from the URL

### Entry 4 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Review CRUD and automatic average rating on the trail
- Prompt: part of the same request
- Output used: `controllers/reviewController.js`, `Review.updateTrailStats()` (aggregation with `$avg` and `$sum`), review views
- Problems found: none. Tested create (avg 4.0), update to 2 stars (avg 2.0), delete (back to "No reviews yet"), second review by the same user blocked
- Changes made: none
- Commit: ________
- What I learned: `deleteOne()`/`updateOne()` do not run document middleware, so the stats update is called explicitly from the controller

### Entry 5 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Registration, login, sessions, roles and protected routes
- Prompt: part of the same request (bonus: "authentication with roles")
- Output used: `controllers/authController.js`, `middleware/auth.js`, `User` pre-save hook with bcrypt, session store in MongoDB
- Problems found: reviewing the login redirect: it allowed any value starting with `/`, and `//example.com` also starts with `/` (open redirect risk)
- Changes made: the redirect now requires `startsWith('/') && !startsWith('//')`. Registration never reads `role` from the form, so nobody can make themselves admin
- Commit: ________
- Note added after a later review: the saved address is set by the server (`req.originalUrl`), so this check is a precaution, not a proven vulnerability
- What I learned: an "is it a local path" check must exclude `//`; the session id is also regenerated after login (session fixation)

### Entry 6 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Seed script with 15+ realistic documents
- Prompt: part of the same request: "seed.js loads at least 15 realistic sample documents"
- Output used: `seed.js` with 3 users, 16 trails and 24 reviews, hashed passwords through `User.create()`
- Problems found: trail ownership used `createdUsers[i % 2 === 0 ? 0 : 1 + (i % 2)]`, which only ever picked users 0 and 2. The user "Aigerim" owned no trails, so the profile page and owner permissions were not demonstrated for her
- Changes made: replaced with `createdUsers[i % 3]`; re-ran `node seed.js` and checked the owners
- Commit: ________
- What I learned: always inspect the seeded data, not only the "Seeded N documents" message

### Entry 7 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Image upload for trails with multer
- Prompt: part of the same request (bonus: image upload)
- Output used: `middleware/upload.js` (random file names, 2 MB limit, extension and MIME check), cleanup of files when saving fails or the trail is deleted
- Problems found: when a `.txt` file was uploaded the filter silently dropped it and the trail was saved without any message, which is confusing for the user
- Changes made: the filter now sets `req.uploadError = 'Only JPG, PNG or WebP images are allowed'` and the controller re-renders the form with that message. Re-tested with a text file, a 3 MB file and a valid PNG
- Commit: ________
- What I learned: `fileFilter` with `cb(null, false)` does not raise an error, it only skips the file

### Entry 8 - 2026-12-16 - Member: Adil Zharas
- Tool: Claude
- Goal: Update dependencies after `npm audit` reported a critical MongoDB driver advisory
- Prompt: follow-up inside the same session: fix the audit result, keep the app working
- Output used: `mongoose ^9`, `connect-mongo ^6` (both use the patched MongoDB driver 7.x)
- Problems found: two errors after the upgrade. (1) `Seeding failed: next is not a function`: the `User` pre-save hook was written in the Mongoose 8 style (`async function (next) { ... next() }`). (2) `MongoStore.create is not a function`: connect-mongo 6 exports `{ MongoStore }` instead of the class itself
- Changes made: removed the `next` parameter from the async hook; changed the import to `const { MongoStore } = require('connect-mongo')`. Re-ran the seed and all 51 smoke tests
- Commit: ________
- What I learned: AI code often uses the API of the previous major version; read the library's README when a major version changes

### Entry 9 - 2026-12-16 - Member: Almat Bilyalov
- Tool: Claude
- Goal: Prove that the server does not crash on database errors and bad input
- Prompt: follow-up: test the error handling
- Output used: `middleware/errorHandler.js` (404, CastError, 503 for database selection errors, JSON errors for `/api`), `middleware/validateId.js`
- Problems found: none. Stopped `mongod` while the app was running: `/trails` returned a 503 page and `/api/stats` returned JSON; after restarting `mongod` the app worked again without restarting Node. Requests to `/trails/not-an-id` return the 404 page instead of a CastError crash
- Changes made: none
- Commit: ________
- What I learned: every `async` controller needs `try/catch` with `next(err)` in Express 4, otherwise a rejected promise is not handled by the error middleware

### Entry 10 - 2026-12-16 - Member: Almat Bilyalov
- Tool: Claude
- Goal: Automated smoke test and the database diagram
- Prompt: follow-up: verify everything against the rubric and create the diagram
- Output used: `tests/smoke.js` (51 checks), `docs/database-diagram.*`
- Problems found: the first diagram had labels overlapping the boxes and a clipped title, and the SVG-to-PNG converter crashed on SVG `<marker>` elements
- Changes made: replaced markers with plain lines and "1"/"N" labels, moved the boxes, rendered again and looked at the PNG before accepting it
- Commit: ________
- What I learned: AI-generated visuals need to be looked at, not trusted; the diagram must match the models (checked field by field)

---

### Entry 11 - 2026-12-16 - Member: Almat Bilyalov
- Tool: Claude (Claude Code)
- Goal: Check the generated project against the requirements again
- Prompt: "analyze this chat and the files that I've sent you and understand the context of our talk", then "fix everything that should be fixed according to criteria ..."
- Output used: `reviewController.show`, route `GET /reviews/:id`, `views/pages/reviews/show.ejs`
- Problems found: the earlier AI answer said all 10 minimum requirements were met, but reviews had no "view details" page, which requirement 3 asks for
- Changes made: added the page and linked it from the review lists; added tests for it (owner, guest, missing review)
- Commit: ________
- What I learned: an AI's own "all requirements met" has to be checked against the requirement text line by line

### Entry 12 - 2026-12-16 - Member: Almat Bilyalov
- Tool: Claude (Claude Code)
- Goal: Robust handling of unusual query strings
- Prompt: part of the same request
- Output used: `queryText()` in `utils/helpers.js`, used by both list controllers
- Problems found: `/trails?q=a&q=b` returned a 500 page, because Express gives an array and the code called `.trim()` on it
- Changes made: only plain strings are accepted; added two tests. Registration now also regenerates the session, like login
- Commit: ________
- What I learned: `req.query` values are not always strings

### Entry 13 - 2026-12-16 - Member: Almat Bilyalov
- Tool: Claude (Claude Code)
- Goal: Better design, modern fonts and real photos of the places
- Prompt: "make the design more appealing, use real images of those resorts with the links from the internet, use appealing, modern fonts"
- Output used: new `public/css/style.css`, home and trail pages, `data/photos.js`, `utils/photos.js`
- Problems found: while looking up photos, the earlier seed data turned out to be wrong: Zhasybay lake was placed in "East Kazakhstan" with wrong coordinates, but it is in Bayanaul, Pavlodar region
- Changes made: added the Pavlodar region, corrected the coordinates and description; photos checked by eye; pages checked at desktop and 375 px width; 56 tests pass
- Commit: ________
- What I learned: AI sample data can contain confident factual mistakes
