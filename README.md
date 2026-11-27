# ShowTime

Movie discovery and ticket booking with an interactive 3D auditorium (Three.js).
Demo data only. Payments are simulated. Seat views are approximate.

## Run
    npm install
    npm start          # http://localhost:3000
    npm run seed       # regenerate demo data (new 4-day show window)

Needs internet for Three.js (jsDelivr CDN) and Google Fonts.

## Structure
    server/   Express API (routes, middleware, utils, data/*.json)
    public/   index.html, css/main.css, js/ (app, api, ui, recommend, auditorium)

## Notes
- Shows cover 4 days from the seed date. Re-run `npm run seed` when they expire.
- Trailer URLs are YouTube search links (trailerVerified:false). Replace with verified official URLs in movies.json.
