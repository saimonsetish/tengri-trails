// Fills the database with sample data: 3 users, 16 trails, 24 reviews.
// Run with: node seed.js   (it clears the three collections first, so it is safe to re-run)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Trail = require('./models/Trail');
const Review = require('./models/Review');
const photos = require('./data/photos');

const users = [
  { name: 'Admin', email: 'admin@tengritrails.kz', password: 'admin123', role: 'admin' },
  { name: 'Aigerim S.', email: 'aigerim@example.com', password: 'hiker123' },
  { name: 'Dias K.', email: 'dias@example.com', password: 'hiker123' },
];

// [name, region, difficulty, km, gain m, hours, season, lat, lng, description]
const trails = [
  ['Big Almaty Lake', 'Almaty City', 'moderate', 15, 900, 5, 'summer', 43.0505, 76.9937, 'A classic day hike from the Almaty outskirts up to the turquoise reservoir at 2,500 m. The road is steep in places but the views of the Ile Alatau peaks are worth it. Start early to avoid the crowds.'],
  ['Medeu to Shymbulak Walk', 'Almaty City', 'easy', 6, 450, 2.5, 'all year', 43.1606, 77.0587, 'A short walk from the Medeu skating rink up the valley toward the Shymbulak ski resort. Good for beginners, families and an easy acclimatization day before higher routes.'],
  ['Kok-Zhailau Plateau', 'Almaty City', 'moderate', 12, 750, 4.5, 'summer', 43.1456, 77.0711, 'Alpine meadows above the city with wide panoramas over Almaty. Wildflowers bloom in June and the plateau is a favourite sunset spot. Take a jacket, the wind can be strong.'],
  ['Furmanov Peak', 'Almaty City', 'hard', 14, 1100, 6, 'summer', 43.1431, 77.0092, 'A steady climb from the Kok-Tobe side along a ridge to a sharp summit. Exposed in places and a long day. Good fitness and sturdy boots are recommended.'],
  ['Turgen Waterfalls', 'Almaty Region', 'moderate', 9, 500, 4, 'summer', 43.3419, 77.6286, 'A valley trail to a chain of waterfalls in the Turgen gorge, with the Bear Waterfall as the final highlight. Wooden stairs and a few stream crossings along the way.'],
  ['Kolsai Lakes (Upper Lake)', 'Almaty Region', 'hard', 24, 1000, 9, 'summer', 42.9786, 78.3258, 'A long day or an overnight trip from the first lake up to the third lake in the spruce forest of the Kungey Alatau. Permit needed for the border zone near the upper lakes.'],
  ['Lake Kaindy Shore Path', 'Almaty Region', 'easy', 4, 120, 1.5, 'summer', 42.9894, 78.4631, 'A gentle path around the sunken forest lake of Kaindy. The submerged spruce trunks make the water look unreal. Take warm clothes, the water is very cold.'],
  ['Charyn Canyon Valley of Castles', 'Almaty Region', 'easy', 5, 150, 2, 'spring', 43.3547, 79.0805, 'A walk into the red sandstone canyon along the Charyn River. The rock formations look like castles. Best in spring or autumn because summer afternoons are very hot.'],
  ['Altyn-Emel Singing Dune', 'Almaty Region', 'easy', 3, 100, 1.5, 'autumn', 44.0378, 78.5622, 'Climb the sandy ridge of the famous singing dune, which hums on windy days. Soft sand makes the short climb tiring. Bring plenty of water.'],
  ['Tamgaly Petroglyph Trail', 'Almaty Region', 'easy', 5, 80, 2, 'autumn', 43.8083, 75.5167, 'A gentle walk among Bronze Age rock carvings in a UNESCO World Heritage site. There are signs in several languages and shaded rest spots.'],
  ['Zhasybay Lake Loop', 'Pavlodar', 'moderate', 11, 400, 4, 'summer', 50.8080, 75.6560, 'A scenic loop among the granite rocks and pine forest of Bayanaul National Park, around the clear water of Zhasybay lake. Mosquitoes can be annoying in July, so bring repellent.'],
  ['Belukha Base Camp Route', 'East Kazakhstan', 'hard', 60, 1800, 40, 'summer', 49.8061, 86.5922, 'A multi-day expedition toward the highest peak of the Altai. Needs camping gear, a border permit and good navigation skills. Weather changes quickly.'],
  ['Burabay Okzhetpes Rock', 'Akmola', 'easy', 5, 180, 2, 'all year', 53.0794, 70.2992, 'A forest trail in Burabay National Park to the Okzhetpes rock, with lake views along the way. Suitable for the whole family and open all year round.'],
  ['Bozzhyra Tract', 'Mangystau', 'moderate', 8, 250, 3, 'autumn', 43.4222, 55.0178, 'Walk among white chalk cliffs that look like a fantasy landscape on the Ustyurt plateau. Access is by 4x4 only. Take sun protection and a lot of water.'],
  ['Sairam-Ugam Aksu Canyon', 'Turkistan', 'moderate', 13, 650, 5, 'spring', 42.2778, 70.3917, 'A trail in the Aksu-Zhabagly area along a river canyon with juniper forest and spring tulips. Possible to see ibex if you are quiet and lucky.'],
  ['Karkaraly Forest Trail', 'Karaganda', 'easy', 7, 200, 2.5, 'all year', 49.4136, 75.4953, 'Easy pine forest paths in the Karkaraly national park with granite outcrops and lookout points over the central Kazakh hills. Pleasant in every season.'],
];

// [trail index, user index, rating, title, text, days ago]
const reviews = [
  [0, 1, 5, 'Worth every step', 'Beautiful colour of the water and not too crowded early in the morning. The last section is steep, so bring trekking poles.', 40],
  [0, 2, 4, 'Great but busy', 'Amazing lake, but on weekends the road is full of cars and tourists. Go on a weekday if you can.', 25],
  [0, 0, 5, 'My favourite day hike', 'Perfect for acclimatization before bigger mountains. We saw snow even in June on the surrounding peaks.', 12],
  [1, 1, 4, 'Easy and relaxing', 'Nice walk with the family. The path is wide and well kept, and there are cafes near the top.', 33],
  [1, 2, 3, 'Okay for a quick walk', 'Not very wild, a lot of people and noise from the road. Still, a good short workout.', 20],
  [2, 1, 5, 'Sunset heaven', 'The plateau at sunset is unforgettable. We stayed until dusk and walked down with headlamps.', 18],
  [2, 2, 4, 'Windy but beautiful', 'Strong wind on the top, so take a warm layer. The meadow views are fantastic.', 9],
  [3, 2, 4, 'Tough ridge', 'A hard climb with exposed sections. Great reward at the summit, but start very early.', 50],
  [4, 1, 5, 'Waterfalls and fresh air', 'Nice stairs and viewpoints, the final waterfall is impressive. Wear shoes with good grip.', 28],
  [4, 0, 4, 'Good half day trip', 'Easy to reach from Almaty by car. A bit busy in summer but still lovely.', 15],
  [5, 1, 5, 'A real adventure', 'We did it in two days with a tent at the third lake. Totally unforgettable, but the permit process takes planning.', 60],
  [5, 2, 4, 'Long but rewarding', 'Very long day, our legs were done. The forest and lakes are beautiful.', 35],
  [6, 1, 5, 'Like another planet', 'The sunken trees in the turquoise water are magical. Bring a warm jacket even in summer.', 45],
  [6, 2, 4, 'Short and special', 'Quick walk with great photos. The road to get there is rough, though.', 22],
  [7, 2, 5, 'Canyon of colours', 'We went in April and it was perfect. The valley of castles at golden hour is stunning.', 70],
  [7, 0, 4, 'Hot in July', 'Great scenery but almost no shade. Next time I will go in spring.', 30],
  [8, 1, 4, 'Funny sound dune', 'We heard the dune sing on a windy afternoon, which is very cool. Climbing the sand is hard work.', 55],
  [9, 2, 3, 'Interesting but small', 'Fascinating carvings, but the area is quite small and there is little information in Russian.', 65],
  [10, 1, 4, 'Quiet rocky lake', 'Peaceful and almost nobody around. Mosquitoes were terrible near the water.', 38],
  [11, 2, 5, 'Hardest and best trip', 'Planned for a year and it was worth it. You need experience, a permit and a good team.', 80],
  [12, 0, 5, 'Perfect family walk', 'Beautiful pine forest and the view of the lake from the rock. Easy path for kids.', 14],
  [12, 1, 4, 'Nice weekend escape', 'Easy trail and good facilities nearby. Can be crowded in summer.', 7],
  [13, 2, 5, 'Surreal landscape', 'White cliffs in the middle of the steppe. Hire a good 4x4 driver and bring lots of water.', 90],
  [14, 1, 4, 'Spring tulips', 'We came in April and saw wild tulips everywhere. Trail is clear but some rocky parts.', 48],
];

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Trail.deleteMany({}), Review.deleteMany({})]);

  // create() one by one so the password hashing hook runs for every user
  const createdUsers = [];
  for (const u of users) createdUsers.push(await User.create(u));

  const createdTrails = await Trail.insertMany(
    trails.map(([name, region, difficulty, lengthKm, elevationGainM, durationHours, bestSeason, latitude, longitude, description], i) => ({
      name, region, difficulty, lengthKm, elevationGainM, durationHours, bestSeason, latitude, longitude, description,
      image: (photos.find((p) => p.trail === name) || {}).url || '',
      createdBy: createdUsers[i % 3]._id, // spread ownership between the three users
    }))
  );

  for (const [t, u, rating, title, text, daysAgo] of reviews) {
    await Review.create({
      trail: createdTrails[t]._id,
      user: createdUsers[u]._id,
      rating, title, text,
      visitDate: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
    });
  }
  for (const t of createdTrails) await Review.updateTrailStats(t._id);

  console.log(`Seeded ${createdUsers.length} users, ${createdTrails.length} trails, ${reviews.length} reviews.`);
  console.log('Login: admin@tengritrails.kz / admin123   |   aigerim@example.com / hiker123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
