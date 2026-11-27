const db = require('./db');

// Full seat list for a show: layout from screen, status from base-occupied + confirmed bookings.
async function buildSeats(show) {
  const [screens, bookings] = await Promise.all([db.read('screens'), db.read('bookings')]);
  const screen = screens.find((s) => s.id === show.screenId);
  const taken = new Set(show.baseOccupied);
  bookings.filter((b) => b.showId === show.id && b.status === 'confirmed').forEach((b) => b.seats.forEach((s) => taken.add(s)));
  const seats = [];
  screen.rows.forEach((row, ri) => {
    for (let n = 1; n <= row.seats; n++) {
      const id = row.label + n;
      seats.push({ id, row: row.label, rowIndex: ri, number: n, category: row.category, price: Math.round(show.prices[row.category] * show.priceMultiplier), status: taken.has(id) ? 'booked' : 'available' });
    }
  });
  return { screen, seats };
}
module.exports = { buildSeats };
