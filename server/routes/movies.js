const router = require('express').Router();
const db = require('../utils/db');
const HttpError = require('../utils/httpError');

const FIELDS = ['title', 'genre', 'language', 'duration', 'rating', 'status', 'releaseDate', 'synopsis', 'cast', 'trailerUrl'];
function validate(b, partial) {
  const errs = [];
  if (!partial || b.title !== undefined) if (typeof b.title !== 'string' || !b.title.trim()) errs.push('title is required');
  if (!partial || b.genre !== undefined) if (typeof b.genre !== 'string' || !b.genre.trim()) errs.push('genre is required');
  if (b.duration !== undefined && !(Number(b.duration) > 0)) errs.push('duration must be a positive number');
  if (b.status !== undefined && !['now', 'soon', 'trending'].includes(b.status)) errs.push('status must be now, soon or trending');
  if (b.trailerUrl && !/^https:\/\//.test(b.trailerUrl)) errs.push('trailerUrl must be an https URL');
  if (errs.length) throw new HttpError(400, errs.join('; '));
}

router.get('/', async (req, res) => {
  let list = await db.read('movies');
  const { q, genre, status } = req.query;
  if (q) list = list.filter((m) => m.title.toLowerCase().includes(String(q).toLowerCase()));
  if (genre) list = list.filter((m) => m.genre.toLowerCase() === String(genre).toLowerCase());
  if (status) list = list.filter((m) => m.status === status);
  res.json(list);
});
router.get('/:id', async (req, res) => {
  const m = (await db.read('movies')).find((x) => x.id === +req.params.id);
  if (!m) throw new HttpError(404, 'Movie not found');
  res.json(m);
});
router.post('/', (req, res) => db.lock(async () => {
  validate(req.body || {}, false);
  const list = await db.read('movies');
  const m = { id: Math.max(0, ...list.map((x) => x.id)) + 1, language: 'English', duration: 120, rating: 0, status: 'now', releaseDate: '', synopsis: '', cast: [], colorA: '#555', colorB: '#111', trailerUrl: '', trailerVerified: false };
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) m[f] = req.body[f]; });
  list.push(m); await db.write('movies', list);
  res.status(201).json(m);
}));
router.put('/:id', (req, res) => db.lock(async () => {
  validate(req.body || {}, true);
  const list = await db.read('movies');
  const m = list.find((x) => x.id === +req.params.id);
  if (!m) throw new HttpError(404, 'Movie not found');
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) m[f] = req.body[f]; });
  await db.write('movies', list); res.json(m);
}));
router.delete('/:id', (req, res) => db.lock(async () => {
  const id = +req.params.id;
  if ((await db.read('shows')).some((s) => s.movieId === id)) throw new HttpError(409, 'Movie has scheduled shows and cannot be deleted');
  const list = await db.read('movies');
  if (!list.some((x) => x.id === id)) throw new HttpError(404, 'Movie not found');
  await db.write('movies', list.filter((x) => x.id !== id));
  res.status(204).end();
}));
module.exports = router;
