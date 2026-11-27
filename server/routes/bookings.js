const router = require('express').Router();
const db = require('../utils/db');
const HttpError = require('../utils/httpError');
const { buildSeats } = require('../utils/seats');

const FEE_PER_TICKET = 30;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const showStart = (s) => new Date(`${s.date}T${s.time}:00`);
const view = (b, show) => ({ ...b, completed: show ? showStart(show) < new Date() : false });

router.get('/', async (req, res) => {
  const clientId = req.get('x-client-id') || req.query.clientId;
  let list = await db.read('bookings');
  if (clientId) list = list.filter((b) => b.clientId === clientId);
  const shows = await db.read('shows');
  res.json(list.map((b) => view(b, shows.find((s) => s.id === b.showId))).sort((a, c) => c.createdAt.localeCompare(a.createdAt)));
});
router.get('/:id', async (req, res) => {
  const b = (await db.read('bookings')).find((x) => x.id === req.params.id);
  if (!b) throw new HttpError(404, 'Booking not found');
  res.json(view(b, (await db.read('shows')).find((s) => s.id === b.showId)));
});

router.post('/', (req, res) => db.lock(async () => {
  const { showId, seats, customer, payment, clientId, snacks } = req.body || {};
  const errs = [];
  if (!Number.isInteger(showId)) errs.push('showId must be an integer');
  if (!Array.isArray(seats) || !seats.length) errs.push('seats must be a non-empty array');
  else if (seats.length > 8) errs.push('A maximum of 8 seats per booking is allowed');
  else if (new Set(seats).size !== seats.length) errs.push('Duplicate seats in request');
  if (!customer || typeof customer.name !== 'string' || customer.name.trim().length < 2) errs.push('customer.name is required');
  if (!customer || !EMAIL.test(customer.email || '')) errs.push('A valid customer.email is required');
  if (!payment || !['card', 'upi', 'wallet'].includes(payment.method)) errs.push('payment.method must be card, upi or wallet');
  if (!clientId) errs.push('clientId is required');
  if (errs.length) throw new HttpError(400, errs.join('; '));

  const show = (await db.read('shows')).find((s) => s.id === showId);
  if (!show) throw new HttpError(404, 'Show not found');
  if (showStart(show) < new Date()) throw new HttpError(409, 'This show has already started');

  const { screen, seats: all } = await buildSeats(show);
  const picked = [];
  for (const id of seats) {
    const seat = all.find((s) => s.id === id);
    if (!seat) throw new HttpError(400, `Seat ${id} does not exist in ${screen.name}`);
    if (seat.status !== 'available') throw new HttpError(409, `Seat ${id} is already booked`);
    picked.push(seat);
  }
  // Interval snacks: prices always come from the server menu.
  const menu = await db.read('snacks'), lines = [];
  if (snacks !== undefined) {
    if (!Array.isArray(snacks) || snacks.length > 20) throw new HttpError(400, 'snacks must be an array');
    let qtyTotal = 0;
    for (const sn of snacks) {
      const item = menu.find((m) => m.id === sn.id);
      if (!item) throw new HttpError(400, `Unknown snack ${sn.id}`);
      if (!Number.isInteger(sn.qty) || sn.qty < 1 || sn.qty > 10) throw new HttpError(400, 'Snack quantity must be 1 to 10');
      if (lines.some((l) => l.id === item.id)) throw new HttpError(400, 'Duplicate snack in order');
      qtyTotal += sn.qty; lines.push({ id: item.id, name: item.name, qty: sn.qty, price: item.price });
    }
    if (qtyTotal > 30) throw new HttpError(400, 'Too many snack items');
  }
  const snacksTotal = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const movie = (await db.read('movies')).find((m) => m.id === show.movieId);
  const iv = new Date(showStart(show).getTime() + Math.floor(movie.duration / 2) * 60000);
  const intervalTime = `${String(iv.getHours()).padStart(2, '0')}:${String(iv.getMinutes()).padStart(2, '0')}`;
  const amount = picked.reduce((a, s) => a + s.price, 0);
  const fee = FEE_PER_TICKET * picked.length;
  const bookings = await db.read('bookings');
  const booking = {
    id: 'ST' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    clientId, showId, movieId: show.movieId, theatreId: show.theatreId, cityId: show.cityId, screenId: show.screenId,
    seats: picked.map((s) => s.id), seatDetails: picked.map((s) => ({ id: s.id, category: s.category, price: s.price })),
    amount, fee, snacks: lines, snacksTotal, intervalTime, snackStatus: lines.length ? 'ordered' : 'none', total: amount + fee + snacksTotal,
    customer: { name: customer.name.trim(), email: customer.email.trim() },
    payment: { method: payment.method, simulated: true, status: 'paid (demo)' },
    status: 'confirmed', createdAt: new Date().toISOString()
  };
  bookings.push(booking);
  await db.write('bookings', bookings);
  res.status(201).json(booking);
}));

router.put('/:id', (req, res) => db.lock(async () => {
  const bookings = await db.read('bookings');
  const b = bookings.find((x) => x.id === req.params.id);
  if (!b) throw new HttpError(404, 'Booking not found');
  if (b.status === 'cancelled') throw new HttpError(409, 'Cancelled bookings cannot be edited');
  const c = req.body && req.body.customer;
  if (!c || typeof c.name !== 'string' || c.name.trim().length < 2 || !EMAIL.test(c.email || '')) throw new HttpError(400, 'Valid customer name and email are required');
  b.customer = { name: c.name.trim(), email: c.email.trim() };
  await db.write('bookings', bookings);
  res.json(b);
}));

router.delete('/:id', (req, res) => db.lock(async () => {
  const bookings = await db.read('bookings');
  const b = bookings.find((x) => x.id === req.params.id);
  if (!b) throw new HttpError(404, 'Booking not found');
  if (b.status === 'cancelled') throw new HttpError(409, 'Booking is already cancelled');
  const show = (await db.read('shows')).find((s) => s.id === b.showId);
  if (show && showStart(show) < new Date()) throw new HttpError(409, 'Completed bookings cannot be cancelled');
  // Seat availability is derived from confirmed bookings, so cancelling frees the seats.
  if (b.snacks && b.snacks.length) b.snackStatus = 'cancelled';
  b.status = 'cancelled'; b.cancelledAt = new Date().toISOString();
  await db.write('bookings', bookings);
  res.json(b);
}));
module.exports = router;
