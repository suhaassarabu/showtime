// Cities, theatres, shows (read-only).
const express = require('express');
const db = require('../utils/db');
const HttpError = require('../utils/httpError');
const { buildSeats } = require('../utils/seats');

async function decorate(list) {
  const [screens, bookings] = await Promise.all([db.read('screens'), db.read('bookings')]);
  return list.map((s) => {
    const screen = screens.find((x) => x.id === s.screenId);
    const total = screen.rows.reduce((a, r) => a + r.seats, 0);
    const taken = new Set(s.baseOccupied);
    bookings.filter((b) => b.showId === s.id && b.status === 'confirmed').forEach((b) => b.seats.forEach((x) => taken.add(x)));
    const { baseOccupied, ...rest } = s;
    const prices = Object.entries(s.prices).filter(([c]) => screen.rows.some((r) => r.category === c)).map(([, p]) => Math.round(p * s.priceMultiplier));
    return { ...rest, screenName: screen.name, totalSeats: total, availableSeats: total - taken.size, minPrice: Math.min(...prices), maxPrice: Math.max(...prices) };
  });
}

const cities = express.Router();
cities.get('/', async (req, res) => res.json(await db.read('cities')));

const theatres = express.Router();
theatres.get('/', async (req, res) => {
  let list = await db.read('theatres');
  if (req.query.cityId) list = list.filter((t) => t.cityId === +req.query.cityId);
  res.json(list);
});
theatres.get('/:id', async (req, res) => {
  const t = (await db.read('theatres')).find((x) => x.id === +req.params.id);
  if (!t) throw new HttpError(404, 'Theatre not found');
  res.json(t);
});
theatres.get('/:id/shows', async (req, res) => {
  const id = +req.params.id;
  if (!(await db.read('theatres')).some((t) => t.id === id)) throw new HttpError(404, 'Theatre not found');
  let list = (await db.read('shows')).filter((s) => s.theatreId === id);
  if (req.query.movieId) list = list.filter((s) => s.movieId === +req.query.movieId);
  if (req.query.date) list = list.filter((s) => s.date === req.query.date);
  res.json(await decorate(list));
});

const shows = express.Router();
shows.get('/', async (req, res) => {
  let list = await db.read('shows');
  const q = req.query;
  if (q.cityId) list = list.filter((s) => s.cityId === +q.cityId);
  if (q.theatreId) list = list.filter((s) => s.theatreId === +q.theatreId);
  if (q.movieId) list = list.filter((s) => s.movieId === +q.movieId);
  if (q.date) list = list.filter((s) => s.date === q.date);
  res.json(await decorate(list));
});
shows.get('/:id', async (req, res) => {
  const s = (await db.read('shows')).find((x) => x.id === +req.params.id);
  if (!s) throw new HttpError(404, 'Show not found');
  const [d] = await decorate([s]);
  const [movies, theatres, cities] = await Promise.all([db.read('movies'), db.read('theatres'), db.read('cities')]);
  res.json({ ...d, movie: movies.find((m) => m.id === s.movieId), theatre: theatres.find((t) => t.id === s.theatreId), city: cities.find((c) => c.id === s.cityId) });
});
shows.get('/:id/seats', async (req, res) => {
  const s = (await db.read('shows')).find((x) => x.id === +req.params.id);
  if (!s) throw new HttpError(404, 'Show not found');
  res.json(await buildSeats(s));
});
module.exports = { cities, theatres, shows };
