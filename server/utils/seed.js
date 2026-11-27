// Generates demo data. Run: npm run seed  (shows are generated for the next 4 days)
const fs = require('fs');
const path = require('path');
const DATA = path.join(__dirname, '..', 'data');
const save = (n, d) => fs.writeFileSync(path.join(DATA, n + '.json'), JSON.stringify(d, null, 2));
const yt = (t) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(t + ' official trailer');

function run() {
const M = [
  ['Dune: Part Two', 'Sci-Fi', 'English', 166, 8.6, 'now', '2024-03-01', 'Paul Atreides unites with the Fremen to avenge his family and prevent a terrible future.', ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson'], '#c9772b', '#2a1305'],
  ['Oppenheimer', 'Drama', 'English', 180, 8.3, 'now', '2023-07-21', 'The story of J. Robert Oppenheimer and the creation of the atomic bomb.', ['Cillian Murphy', 'Emily Blunt', 'Robert Downey Jr.'], '#8a8a8a', '#111'],
  ['Leo', 'Action', 'Tamil', 164, 7.2, 'now', '2023-10-19', 'A cafe owner in a quiet Himachal town is pulled back into a violent past.', ['Vijay', 'Trisha', 'Sanjay Dutt'], '#b8322a', '#1a0504'],
  ['Jailer', 'Action', 'Tamil', 168, 7.0, 'now', '2023-08-10', 'A retired jailer sets out to stop a ruthless smuggling ring.', ['Rajinikanth', 'Ramya Krishnan', 'Vinayakan'], '#d4a017', '#1c1402'],
  ['Kalki 2898 AD', 'Sci-Fi', 'Telugu', 181, 7.0, 'now', '2024-06-27', 'A mythological epic set across a post-apocalyptic future.', ['Prabhas', 'Deepika Padukone', 'Amitabh Bachchan'], '#2a7f9e', '#04141a'],
  ['Inside Out 2', 'Animation', 'English', 96, 7.6, 'trending', '2024-06-14', 'Riley enters her teens and new emotions arrive at headquarters.', ['Amy Poehler', 'Maya Hawke', 'Kensington Tallman'], '#7b4fc9', '#12081f'],
  ['Vikram', 'Thriller', 'Tamil', 174, 8.3, 'trending', '2022-06-03', 'A special agent investigates a series of masked killings.', ['Kamal Haasan', 'Vijay Sethupathi', 'Fahadh Faasil'], '#a82020', '#180303'],
  ['Interstellar', 'Sci-Fi', 'English', 169, 8.7, 'trending', '2014-11-07', 'Explorers travel through a wormhole to find humanity a new home.', ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'], '#3a6ea5', '#050b14'],
  ['Demo Premiere: Midnight Reel', 'Thriller', 'English', 122, 7.5, 'soon', '2027-01-15', 'Demo entry for testing the Coming Soon section.', ['Demo Cast A', 'Demo Cast B'], '#555', '#0d0d0d'],
  ['Demo Premiere: Monsoon Road', 'Drama', 'Tamil', 138, 7.8, 'soon', '2027-02-05', 'Demo entry for testing the Coming Soon section.', ['Demo Cast C', 'Demo Cast D'], '#2f7d5b', '#04130d']
];
const movies = M.map((m, i) => ({
  id: i + 1, title: m[0], genre: m[1], language: m[2], duration: m[3], rating: m[4], status: m[5], releaseDate: m[6],
  synopsis: m[7], cast: m[8], colorA: m[9], colorB: m[10], featured: i === 0,
  trailerUrl: yt(m[0]), trailerVerified: false // demo: YouTube search link, replace with a verified official trailer URL
}));

const cityRows = [['Chennai', 'Tamil Nadu', 1], ['Bengaluru', 'Karnataka', 1], ['Hyderabad', 'Telangana', 1], ['Mumbai', 'Maharashtra', 1], ['Delhi', 'Delhi', 1], ['Coimbatore', 'Tamil Nadu', 1], ['Madurai', 'Tamil Nadu', 0], ['Tiruchirappalli', 'Tamil Nadu', 0], ['Vellore', 'Tamil Nadu', 0]];
const cities = cityRows.map((c, i) => ({ id: i + 1, name: c[0], state: c[1], popular: !!c[2] }));

const T = {
  1: [['PVR INOX, VR Chennai', 'Anna Nagar', 'VR Mall, Anna Nagar, Chennai'], ['AGS Cinemas', 'OMR', 'Navalur, OMR, Chennai'], ['Sample Cinemas Velachery', 'Velachery', 'Velachery Main Road, Chennai']],
  2: [['PVR Orion Mall', 'Rajajinagar', 'Orion Mall, Dr Rajkumar Rd, Bengaluru'], ['Sample Multiplex Koramangala', 'Koramangala', 'Koramangala, Bengaluru']],
  3: [['AMB Cinemas', 'Gachibowli', 'Gachibowli, Hyderabad'], ['Sample Screens Kukatpally', 'Kukatpally', 'Kukatpally, Hyderabad']],
  4: [['Sample Cinemas Andheri', 'Andheri', 'Andheri West, Mumbai'], ['Sample IMAX Wadala', 'Wadala', 'Wadala, Mumbai']],
  5: [['Sample Cinemas Saket', 'Saket', 'Saket, Delhi'], ['Sample Cinemas Rajouri', 'Rajouri Garden', 'Rajouri Garden, Delhi']],
  6: [['Sample Cinemas Brookefields', 'Brookefields', 'Brookefields, Coimbatore'], ['Sample Cinemas Peelamedu', 'Peelamedu', 'Peelamedu, Coimbatore']],
  7: [['Sample Cinemas Madurai Central', 'Goripalayam', 'Goripalayam, Madurai']],
  8: [['Sample Cinemas Trichy Main', 'Thillai Nagar', 'Thillai Nagar, Tiruchirappalli']],
  9: [['Sample Cinemas Vellore Fort', 'Katpadi', 'Katpadi, Vellore']]
};
const FAC = [['Dolby Atmos', 'Recliners', 'Food Court', 'Parking'], ['Online Food Ordering', 'Wheelchair Access', 'Parking'], ['Dolby Atmos', 'Parking', 'Food Court']];
const theatres = [];
let tid = 1;
Object.entries(T).forEach(([cid, list]) => list.forEach((t, k) => theatres.push({ id: tid++, cityId: +cid, name: t[0], area: t[1], address: t[2], format: k === 0 ? 'Premium Multiplex' : 'Multiplex', facilities: FAC[k % 3], demo: true })));

// Screen layouts differ by theatre/screen.
function layout(rows, perRow, aisles, premiumFrom, reclinerRows) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    const fromBack = rows - 1 - r;
    let category = 'standard';
    if (reclinerRows && fromBack < reclinerRows) category = 'recliner';
    else if (r >= premiumFrom) category = 'premium';
    out.push({ label: String.fromCharCode(65 + r), seats: perRow, category });
  }
  return { rows: out, aisleAfter: aisles };
}
const screens = [];
let sid = 1;
theatres.forEach((t, i) => {
  const variants = [
    { name: 'Screen 1', format: '2D', ...layout(8, 12, [6], 3, 0) },
    { name: 'Screen 2', format: i % 2 ? '3D' : 'Dolby Atmos', ...layout(7, 10, [5], 3, 2) }
  ];
  if (i % 3 === 0) variants.push({ name: 'Screen 3', format: 'IMAX', ...layout(10, 14, [4, 10], 4, 0) });
  variants.forEach((v) => screens.push({ id: sid++, theatreId: t.id, name: v.name, format: v.format, rows: v.rows, aisleAfter: v.aisleAfter }));
});

const PRICE = { standard: 180, premium: 280, recliner: 450 };
const times = ['10:30', '14:00', '18:30', '21:45'];
const shows = [];
let shid = 1, seed = 7;
const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const live = movies.filter((m) => m.status !== 'soon');
const today = new Date();
for (let d = 0; d < 4; d++) {
  const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
  const date = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  screens.forEach((s, si) => {
    const th = theatres.find((t) => t.id === s.theatreId);
    const picks = [live[si % live.length], live[(si + 3) % live.length]];
    times.forEach((time, ti) => {
      const mv = picks[ti % 2];
      const ids = [];
      s.rows.forEach((r) => { for (let n = 1; n <= r.seats; n++) ids.push(r.label + n); });
      shows.push({ id: shid++, movieId: mv.id, screenId: s.id, theatreId: th.id, cityId: th.cityId, date, time, language: mv.language, format: s.format, priceMultiplier: s.format === 'IMAX' ? 1.5 : s.format === '3D' ? 1.2 : 1, prices: PRICE, baseOccupied: ids.filter(() => rnd() < 0.22) });
    });
  });
}
save('movies', movies); save('cities', cities); save('theatres', theatres); save('screens', screens); save('shows', shows);
if (!fs.existsSync(path.join(DATA, 'bookings.json'))) save('bookings', []);
console.log(`Seeded: ${movies.length} movies, ${cities.length} cities, ${theatres.length} theatres, ${screens.length} screens, ${shows.length} shows`);
}
module.exports = run;
if (require.main === module) run();
