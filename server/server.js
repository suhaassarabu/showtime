const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('./utils/db');
const seed = require('./utils/seed');
const logger = require('./middleware/logger');
const { notFound, handler } = require('./middleware/errorHandler');

const D = path.join(__dirname, 'data');
if (!fs.existsSync(path.join(D, 'shows.json'))) seed();
if (!fs.existsSync(path.join(D, 'snacks.json'))) require('./utils/seedExtras');

// Demo shows cover 4 days. When only today (or nothing) is left, regenerate them.
// Old bookings point at old show IDs, so they are cleared with the reseed.
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let lastCheck = 0;
async function ensureFresh() {
  if (Date.now() - lastCheck < 60000) return;
  lastCheck = Date.now();
  await db.lock(async () => {
    const shows = await db.read('shows');
    const latest = shows.reduce((m, s) => (s.date > m ? s.date : m), '');
    if (latest <= ymd(new Date())) {
      seed();
      await db.write('bookings', []);
      console.log('Shows expired: regenerated demo shows and cleared bookings.');
    }
  });
}

// Express 4 does not forward async errors; wrap every route handler.
const wrap = (router) => {
  router.stack.forEach((l) => { if (l.route) l.route.stack.forEach((h) => { const f = h.handle; h.handle = (req, res, next) => Promise.resolve(f(req, res, next)).catch(next); }); });
  return router;
};
const catalog = require('./routes/catalog');
const extras = require('./routes/extras');
const app = express();
app.use(logger);
app.use(express.json());
app.use('/api', (req, res, next) => ensureFresh().then(() => next(), next));
app.use('/api/movies', wrap(require('./routes/movies')));
app.use('/api/cities', wrap(catalog.cities));
app.use('/api/theatres', wrap(catalog.theatres));
app.use('/api/shows', wrap(catalog.shows));
app.use('/api/snacks', wrap(extras.snacks));
app.use('/api/dining', wrap(extras.dining));
app.use('/api/reservations', wrap(extras.reservations));
app.use('/api/bookings', wrap(require('./routes/bookings')));
app.use('/api', notFound);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(handler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ShowTime running at http://localhost:${PORT}`));
