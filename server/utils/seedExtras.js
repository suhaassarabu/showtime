// Snacks menu, dining and hotel listings, reservations store. Sample data only.
const fs = require('fs');
const path = require('path');
const DATA = path.join(__dirname, '..', 'data');
const save = (n, d) => fs.writeFileSync(path.join(DATA, n + '.json'), JSON.stringify(d, null, 2));

const S = [
  ['Combos', 'Combo 1', 'Large popcorn and 2 soft drinks', 480, 1], ['Combos', 'Couple Combo', 'Large popcorn, 2 drinks and nachos', 650, 1],
  ['Popcorn', 'Salted Popcorn (Regular)', 'Classic salted', 180, 1], ['Popcorn', 'Salted Popcorn (Large)', 'Classic salted, large tub', 260, 1],
  ['Popcorn', 'Caramel Popcorn', 'Sweet caramel coating', 220, 1], ['Popcorn', 'Cheese Popcorn', 'Cheddar seasoning', 230, 1],
  ['Snacks', 'Nachos with Salsa', 'Corn chips with tomato salsa', 220, 1], ['Snacks', 'French Fries', 'Crispy salted fries', 150, 1],
  ['Snacks', 'Veg Puff', 'Baked puff with spiced filling', 110, 1], ['Snacks', 'Samosa (2 pcs)', 'Served with chutney', 100, 1],
  ['Snacks', 'Chicken Popcorn Bites', 'Crumb-fried chicken bites', 260, 0],
  ['Beverages', 'Soft Drink (Large)', 'Chilled cola', 120, 1], ['Beverages', 'Cold Coffee', 'Iced milk coffee', 170, 1],
  ['Beverages', 'Masala Chai', 'Hot spiced tea', 90, 1], ['Beverages', 'Packaged Water', '500 ml', 60, 1]
];
const snacks = S.map((s, i) => ({ id: 'sn' + (i + 1), category: s[0], name: s[1], description: s[2], price: s[3], veg: !!s[4] }));

const theatres = JSON.parse(fs.readFileSync(path.join(DATA, 'theatres.json')));
const dining = []; let id = 1;
const seen = new Set();
theatres.forEach((t) => {
  if (seen.has(t.cityId)) return; seen.add(t.cityId);
  const a = t.area;
  dining.push({ id: 'd' + id++, cityId: t.cityId, type: 'restaurant', name: `${a} Spice Kitchen`, area: a, cuisine: 'South Indian', price: 600, note: 'Quick table service. Good for a meal before the show.' });
  dining.push({ id: 'd' + id++, cityId: t.cityId, type: 'restaurant', name: `The ${a} Grill`, area: a, cuisine: 'North Indian and grills', price: 1000, note: 'Dinner after the late show.' });
  dining.push({ id: 'd' + id++, cityId: t.cityId, type: 'hotel', name: `${a} Stay Inn`, area: a, cuisine: '3-star', price: 2800, note: 'Rooms close to the cinema. Breakfast included.' });
  dining.push({ id: 'd' + id++, cityId: t.cityId, type: 'hotel', name: `${a} Grand Suites`, area: a, cuisine: '5-star', price: 5600, note: 'Suites with city views. Breakfast included.' });
});
save('snacks', snacks); save('dining', dining);
if (!fs.existsSync(path.join(DATA, 'reservations.json'))) save('reservations', []);
console.log(`Extras seeded: ${snacks.length} snacks, ${dining.length} dining/hotel listings`);
