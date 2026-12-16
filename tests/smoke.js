// Smoke test: run the app (npm start) in another terminal, then: node tests/smoke.js
// Checks the main flows over HTTP: pages, validation, auth, CRUD, search/sort/pagination, errors.
const BASE = process.env.BASE_URL || 'http://localhost:3000';
let passed = 0, failed = 0;

function check(name, cond, extra) {
  if (cond) { passed++; console.log('  ok  ', name); }
  else { failed++; console.log('  FAIL', name, extra || ''); }
}

// minimal cookie jar so we can stay logged in
function client() {
  let cookie = '';
  return async function (path, opts = {}) {
    const res = await fetch(BASE + path, { redirect: 'manual', ...opts, headers: { cookie, ...(opts.headers || {}) } });
    const set = res.headers.getSetCookie();
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    return { status: res.status, location: res.headers.get('location'), text: await res.text() };
  };
}
const form = (obj) => ({
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(obj).toString(),
});

(async () => {
  const guest = client();
  const user = client();

  console.log('Public pages');
  for (const p of ['/', '/trails', '/reviews', '/about', '/login', '/register']) {
    const r = await guest(p);
    check(`GET ${p} -> 200`, r.status === 200, r.status);
  }
  let r = await guest('/nope');
  check('unknown URL -> custom 404 page', r.status === 404 && r.text.includes('This trail does not exist'));
  r = await guest('/trails/not-an-id');
  check('invalid id -> 404 (no crash)', r.status === 404);
  r = await guest('/trails/64b7f0f0f0f0f0f0f0f0f0f0');
  check('missing document -> 404', r.status === 404);

  console.log('Search, sort, pagination');
  r = await guest('/trails?q=almaty');
  check('text search finds trails', r.text.includes('Big Almaty Lake'));
  r = await guest('/trails?q=zzzzqqq');
  check('empty search shows message', r.text.includes('No trails match'));
  r = await guest('/trails?q=' + encodeURIComponent('(['));
  check('regex characters in search do not crash', r.status === 200);
  r = await guest('/trails?difficulty=hard');
  check('difficulty filter', r.text.includes('Furmanov Peak') && !r.text.includes('Burabay Okzhetpes'));
  const j1 = JSON.parse((await guest('/api/trails?sort=length_desc')).text);
  check('sort by length desc (MongoDB)', j1.data[0].name.includes('Belukha'), j1.data[0].name);
  const j2 = JSON.parse((await guest('/api/trails?sort=rating')).text);
  check('sort by rating desc', j2.data[0].avgRating >= j2.data[1].avgRating);
  check('pagination limit 9 / 2 pages', j2.data.length === 9 && j2.pagination.totalPages === 2, JSON.stringify(j2.pagination));
  const j3 = JSON.parse((await guest('/api/trails?page=2')).text);
  check('page 2 has the rest', j3.data.length === 7, j3.data.length);
  r = await guest('/trails?page=abc');
  check('bad page param is safe', r.status === 200);
  r = await guest('/reviews?sort=rating_desc&minRating=4');
  check('reviews list filter/sort works', r.status === 200);

  r = await guest('/trails?q=a&q=b');
  check('repeated search parameter is safe', r.status === 200, r.status);
  r = await guest('/reviews?q[x]=1');
  check('object search parameter is safe', r.status === 200, r.status);

  console.log('API');
  check('GET /api/stats', JSON.parse((await guest('/api/stats')).text).trails === 16);
  const firstId = j2.data[0]._id;
  check('GET /api/trails/:id', JSON.parse((await guest('/api/trails/' + firstId)).text).data._id === firstId);
  r = await guest('/api/trails/xyz');
  check('API invalid id -> JSON 404', r.status === 404 && r.text.includes('error'));

  console.log('Auth');
  r = await guest('/trails/new');
  check('guest is redirected to /login', r.status === 302 && r.location === '/login');
  r = await user('/login', form({ email: 'aigerim@example.com', password: 'wrong' }));
  check('wrong password rejected', r.status === 401 && r.text.includes('Invalid email or password'));
  r = await user('/register', form({ name: 'A', email: 'bad', password: '1', confirmPassword: '2' }));
  check('register validation re-renders with message + keeps values', r.status === 400 && r.text.includes('Passwords do not match'));
  r = await user('/register', form({ name: 'A', email: 'bad', password: '123456', confirmPassword: '123456' }));
  check('invalid email message', r.text.includes('valid email') && r.text.includes('value="bad"'));
  r = await user('/register', form({ name: 'Dup', email: 'aigerim@example.com', password: '123456', confirmPassword: '123456' }));
  check('duplicate email message', r.status === 400 && r.text.includes('already taken'));
  r = await user('/login', form({ email: 'aigerim@example.com', password: 'hiker123' }));
  check('login ok', r.status === 302);

  console.log('Trail CRUD + validation');
  r = await user('/trails', form({ name: 'ab', region: 'Nowhere', difficulty: 'easy', lengthKm: '-1', elevationGainM: '10', durationHours: '1', description: 'short', latitude: '99', longitude: '10' }));
  check('invalid trail -> 400 with messages', r.status === 400 && r.text.includes('Name must be at least 3') && r.text.includes('Choose a region') && r.text.includes('Latitude must be between'));
  check('form keeps entered values', r.text.includes('value="ab"'));
  const good = { name: 'Test Peak Trail', region: 'Almaty Region', difficulty: 'moderate', lengthKm: '8.5', elevationGainM: '600', durationHours: '4', bestSeason: 'summer', description: 'A test trail used by the smoke test script only.', latitude: '43.2', longitude: '77.1' };
  r = await user('/trails', form(good));
  check('create trail -> redirect', r.status === 302 && /^\/trails\/[0-9a-f]{24}$/.test(r.location), r.location);
  const trailUrl = r.location;
  r = await user(trailUrl);
  check('trail detail renders', r.status === 200 && r.text.includes('Test Peak Trail'));
  r = await user(trailUrl + '/edit');
  check('edit form renders', r.status === 200 && r.text.includes('Save changes'));
  r = await user(trailUrl + '?_method=PUT', form({ ...good, lengthKm: '9.5' }));
  check('update trail', r.status === 302);
  r = await user(trailUrl);
  check('update visible', r.text.includes('9.5 km'));
  r = await user(trailUrl + '?_method=PUT', form({ ...good, durationHours: '0' }));
  check('update validates (runs validators)', r.status === 400 && r.text.includes('Duration must be at least'));
  r = await user('/trails', form(good));
  check('duplicate trail name rejected', r.status === 400 && r.text.includes('already taken'));

  console.log('Review CRUD');
  const trailId = trailUrl.split('/').pop();
  r = await user(`/trails/${trailId}/reviews`, form({ rating: '9', title: 'x', text: 'short', visitDate: '2999-01-01' }));
  check('invalid review -> messages', r.status === 400 && r.text.includes('between 1 and 5') && r.text.includes('cannot be in the future'));
  r = await user(`/trails/${trailId}/reviews`, form({ rating: '4', title: 'Nice walk', text: 'Really enjoyable and well marked path.', visitDate: '2026-11-01' }));
  check('create review', r.status === 302);
  r = await user(trailUrl);
  check('avg rating updated to 4.0', r.text.includes('<strong>4.0</strong>'));
  r = await user(`/trails/${trailId}/reviews`, form({ rating: '5', title: 'Again', text: 'Trying a second review here.', visitDate: '2026-11-02' }));
  check('second review by same user blocked', r.status === 400 && r.text.includes('already reviewed'));
  const reviewId = (await user(trailUrl)).text.match(/\/reviews\/([0-9a-f]{24})\/edit/)[1];
  r = await user(`/reviews/${reviewId}?_method=PUT`, form({ rating: '2', title: 'Changed my mind', text: 'It was crowded when I went there.', visitDate: '2026-11-01' }));
  check('update review', r.status === 302);
  r = await user(trailUrl);
  check('avg rating recalculated to 2.0', r.text.includes('<strong>2.0</strong>'));

  r = await user(`/reviews/${reviewId}`);
  check('review detail page', r.status === 200 && r.text.includes('Changed my mind') && r.text.includes('Edit'));
  r = await guest(`/reviews/${reviewId}`);
  check('guest sees review without edit buttons', r.status === 200 && !r.text.includes('?_method=DELETE'));
  r = await guest('/reviews/64b7f0f0f0f0f0f0f0f0f0f0');
  check('missing review -> 404', r.status === 404);

  console.log('Authorization');
  const other = client();
  await other('/login', form({ email: 'dias@example.com', password: 'hiker123' }));
  r = await other(`/reviews/${reviewId}?_method=DELETE`, form({}));
  check("another user cannot delete someone else's review", r.status === 403);
  r = await other(`${trailUrl}?_method=DELETE`, form({}));
  check("another user cannot delete someone else's trail", r.status === 403);
  const admin = client();
  await admin('/login', form({ email: 'admin@tengritrails.kz', password: 'admin123' }));
  r = await admin('/profile');
  check('admin can open profile', r.status === 200);

  console.log('Delete');
  r = await user(`/reviews/${reviewId}?_method=DELETE`, form({}));
  check('delete review', r.status === 302);
  r = await user(trailUrl);
  check('rating reset after review deleted', r.text.includes('No reviews yet'));
  r = await user(`${trailUrl}?_method=DELETE`, form({}));
  check('delete trail', r.status === 302 && r.location === '/trails');
  r = await user(trailUrl);
  check('deleted trail -> 404', r.status === 404);
  r = await user('/logout', form({}));
  r = await user('/profile');
  check('logout works', r.status === 302 && r.location === '/login');

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
