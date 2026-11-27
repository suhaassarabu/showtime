// Snacks menu, dining/hotel listings and reservations.
const express = require('express');
const db = require('../utils/db');
const HttpError = require('../utils/httpError');

const snacks = express.Router();
snacks.get('/', async (req, res) => res.json(await db.read('snacks')));

const dining = express.Router();
dining.get('/', async (req, res) => {
  let l = await db.read('dining');
  if (req.query.cityId) l = l.filter((d) => d.cityId === +req.query.cityId);
  if (req.query.type) l = l.filter((d) => d.type === req.query.type);
  res.json(l);
});

const SLOTS = ['12:30', '13:30', '19:30', '20:30', '21:30'];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const reservations = express.Router();
reservations.get('/', async (req, res) => {
  const cid = req.get('x-client-id') || req.query.clientId;
  const l = (await db.read('reservations')).filter((r) => !cid || r.clientId === cid);
  res.json(l.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});
reservations.post('/', (req, res) => db.lock(async () => {
  const b = req.body || {}, errs = [];
  const place = (await db.read('dining')).find((d) => d.id === b.dineId);
  if (!place) throw new HttpError(404, 'Listing not found');
  const today = ymd(new Date()), max = ymd(new Date(Date.now() + 60 * 864e5));
  if (typeof b.date !== 'string' || b.date < today || b.date > max) errs.push('Choose a date within the next 60 days');
  if (!Number.isInteger(b.guests) || b.guests < 1 || b.guests > (place.type === 'hotel' ? 4 : 10)) errs.push('Invalid number of guests');
  if (place.type === 'restaurant' && !SLOTS.includes(b.time)) errs.push('Choose a valid time slot');
  if (place.type === 'hotel' && (!Number.isInteger(b.nights) || b.nights < 1 || b.nights > 7)) errs.push('Nights must be between 1 and 7');
  const c = b.customer || {};
  if (typeof c.name !== 'string' || c.name.trim().length < 2) errs.push('Name is required');
  if (!/^\d{10}$/.test(c.phone || '')) errs.push('Phone must be 10 digits');
  if (!b.clientId) errs.push('clientId is required');
  if (errs.length) throw new HttpError(400, errs.join('; '));
  const list = await db.read('reservations');
  const r = { id: 'RS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(), clientId: b.clientId, dineId: place.id, type: place.type, placeName: place.name, cityId: place.cityId, date: b.date, time: place.type === 'restaurant' ? b.time : null, nights: place.type === 'hotel' ? b.nights : null, guests: b.guests, total: place.type === 'hotel' ? place.price * b.nights : 0, customer: { name: c.name.trim(), phone: c.phone }, status: 'confirmed', demo: true, createdAt: new Date().toISOString() };
  list.push(r); await db.write('reservations', list);
  res.status(201).json(r);
}));
reservations.delete('/:id', (req, res) => db.lock(async () => {
  const list = await db.read('reservations');
  const r = list.find((x) => x.id === req.params.id);
  if (!r) throw new HttpError(404, 'Reservation not found');
  if (r.status === 'cancelled') throw new HttpError(409, 'Already cancelled');
  if (r.date < ymd(new Date())) throw new HttpError(409, 'Past reservations cannot be cancelled');
  r.status = 'cancelled'; r.cancelledAt = new Date().toISOString();
  await db.write('reservations', list); res.json(r);
}));
module.exports = { snacks, dining, reservations };
