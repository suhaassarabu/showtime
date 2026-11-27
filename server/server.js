const express = require('express');
const path = require('path');
const fs = require('fs');
const logger = require('./middleware/logger');
const { notFound, handler } = require('./middleware/errorHandler');

if (!fs.existsSync(path.join(__dirname, 'data', 'shows.json'))) require('./utils/seed');
if (!fs.existsSync(path.join(__dirname, 'data', 'snacks.json'))) require('./utils/seedExtras');
const _sh = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'shows.json')));
if (_sh.reduce((m, s) => (s.date > m ? s.date : m), '') < new Date().toISOString().slice(0, 10)) {
  require('./utils/seed');
  fs.writeFileSync(path.join(__dirname, 'data', 'bookings.json'), '[]');
}

// Express 4 does not forward async errors; wrap every route handler.
const wrap = (router) => {
  router.stack.forEach((l) => { if (l.route) l.route.stack.forEach((h) => { const f = h.handle; h.handle = (req, res, next) => Promise.resolve(f(req, res, next)).catch(next); }); });
  return router;
};
const catalog = require('./routes/catalog');
const app = express();
app.use(logger);
app.use(express.json());
app.use('/api/movies', wrap(require('./routes/movies')));
app.use('/api/cities', wrap(catalog.cities));
app.use('/api/theatres', wrap(catalog.theatres));
app.use('/api/shows', wrap(catalog.shows));
const extras = require('./routes/extras');
app.use('/api/snacks', wrap(extras.snacks));
app.use('/api/dining', wrap(extras.dining));
app.use('/api/reservations', wrap(extras.reservations));
app.use('/api/bookings', wrap(require('./routes/bookings')));
app.use('/api', notFound);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(handler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ShowTime running at http://localhost:${PORT}`));
