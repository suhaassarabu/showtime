# ShowTime

**Experience your seat before you book it.**

ShowTime is a movie discovery and ticket booking web application with an interactive 3D cinema auditorium. Users pick a city, choose a movie and showtime, walk through a Three.js auditorium, preview the approximate view from any seat, pre-order interval snacks and book tickets.

> Demo project. Movies, cinemas, showtimes and prices are sample data. Payments are simulated and no money is charged. Seat views are approximate and based on a simulated auditorium layout.

---

## Website URl

https://showtime-fias.onrender.com/

---

## Features

**Discovery**
- Cinematic home page with a featured movie, Now Showing, Trending, Recommended and Coming Soon sections
- Movie search and genre filtering
- Movie details with cast, synopsis and a trailer button that opens in a new tab
- City selector with search and popular cities, saved in `localStorage`; theatres and showtimes follow the selected city

**3D auditorium (Three.js)**
- Procedural auditorium: screen, raked floor, walls, ceiling, aisles and lighting
- Seats drawn with a single instanced mesh for performance
- Camera modes: overview, row exploration, seat view, compare two seats, reset
- Smooth camera animation and raycaster seat picking
- Seat states: available, selected, booked, premium, recliner, recommended
- Seat layouts differ by theatre and screen
- Fallback to a flat seat map when WebGL is unavailable
- Touch controls and keyboard arrows for moving between seats

**Booking**
- Find My Best Seat: Best View, Best Pair, Budget Pick and Premium Pick, using an approximate view score (centre alignment and distance from the screen)
- Live price total and seat limit of 8 per booking
- Interval snack pre-order, delivered to the seat at about the middle of the film
- Simulated checkout, unique booking ID, printable digital ticket with a demo code
- My Bookings with upcoming, past and cancelled tabs; cancellation releases the seats and snack order
- Server-side protection against double booking

**Dining and stay**
- Restaurant table reservations and hotel room reservations per city
- Reservations appear in My Bookings and can be cancelled

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (ES modules) |
| 3D | Three.js r160 via CDN import map |
| Backend | Node.js, Express 4 |
| Storage | JSON files with atomic writes and a single-process write queue |

No frontend framework, no Bootstrap or Tailwind, no database server, no paid APIs.

---

## Project structure

```
showtime/
├── package.json
├── server/
│   ├── server.js              App setup, routes, auto-refresh of expired shows
│   ├── routes/
│   │   ├── movies.js          Movies CRUD
│   │   ├── catalog.js         Cities, theatres, shows, seats
│   │   ├── bookings.js        Booking, snacks, cancellation
│   │   └── extras.js          Snacks, dining, reservations
│   ├── middleware/
│   │   ├── logger.js          Request logging
│   │   └── errorHandler.js    404 and error responses
│   ├── utils/
│   │   ├── db.js              JSON read/write and write lock
│   │   ├── seats.js           Builds seat availability for a show
│   │   ├── seed.js            Generates movies, theatres, screens, shows
│   │   ├── seedExtras.js      Generates snacks and dining listings
│   │   └── httpError.js
│   └── data/                  JSON data files
└── public/
    ├── index.html
    ├── css/main.css           Design system and all page styles
    ├── assets/                Logo and images
    └── js/
        ├── app.js             Router and all page views
        ├── api.js             REST client
        ├── ui.js              Helpers, posters, modals, toasts
        ├── recommend.js       Best-seat scoring
        └── auditorium.js      Three.js scene, separate from booking logic
```

---

## Data relationships

```
City → Theatre → Screen → Show → Seats
                   │        └── Movie
                   └── seat layout (rows, categories, aisles)

Show → Booking → Seats + Snacks
City → Dining / Hotel → Reservation
```

Seat availability is derived, not stored: a seat is booked if it is in the show's base occupancy or in a confirmed booking. Cancelling a booking frees its seats automatically.

---

## Getting started

**Requirements:** Node.js 18 or newer, and an internet connection (Three.js and fonts load from CDNs).

```bash
git clone https://github.com/suhaassarabu/showtime.git
cd showtime
npm install
npm start
```

Open http://localhost:3000

To regenerate demo data:

```bash
npm run seed
```

Shows are generated for 4 days. When only today's shows remain, the server regenerates them automatically and clears old bookings.

---

## Demo ScreenShots

![alt text](image-1.png)

![alt text](image-2.png)

![alt text](image-3.png)

![alt text](image-4.png)

![alt text](image-5.png)

![alt text](image-6.png)

---

## REST API

| Resource | Endpoints |
|---|---|
| Movies | `GET /api/movies`, `GET /api/movies/:id`, `POST`, `PUT /:id`, `DELETE /:id` |
| Cities | `GET /api/cities` |
| Theatres | `GET /api/theatres?cityId=`, `GET /api/theatres/:id`, `GET /api/theatres/:id/shows` |
| Shows | `GET /api/shows?cityId=&movieId=&date=`, `GET /api/shows/:id`, `GET /api/shows/:id/seats` |
| Bookings | `GET /api/bookings`, `GET /api/bookings/:id`, `POST`, `PUT /:id`, `DELETE /:id` |
| Snacks | `GET /api/snacks` |
| Dining | `GET /api/dining?cityId=&type=` |
| Reservations | `GET /api/reservations`, `POST`, `DELETE /:id` |

Responses use standard status codes: 400 for validation errors, 404 for missing records, 409 for conflicts such as an already booked seat or cancelling a completed booking.

---

## Testing the main flows

1. Choose a city, open a movie, pick a showtime.
2. In the 3D view, click a seat and check the seat view and price total.
3. Try Best View and Best Pair.
4. Add snacks at checkout, pay with the demo payment, open the ticket.
5. Book the same seat from a second browser tab. The second attempt returns a conflict.
6. Cancel the booking in My Bookings and confirm the seat is free again.
7. Reserve a table or a room from Dining and Stay.

---

## Deployment

Works on any Node host. On Render: New Web Service, build command `npm install`, start command `npm start`, and set `TZ=Asia/Kolkata` so showtimes use Indian time. Data is stored in JSON files and resets when the host restarts, which is fine for a demo.

---

## Known limitations

- Single-process JSON storage. Not suitable for multiple server instances.
- No user accounts. Bookings are linked to a browser by a generated client ID.
- Posters are generated from colours unless image paths are added to `movies.json`.
- Trailer buttons open a YouTube search until verified links are set in `movies.json`.
- The ticket code is a demo pattern, not a scannable QR code.
- Payments, dining and hotel reservations are simulated.

---

## Possible next steps

- User accounts and sign-in
- A real database such as PostgreSQL or MongoDB
- Seat locking with a hold timer during checkout
- Real payment gateway and verifiable QR tickets
- Admin panel for movies and shows

---

## Author

Designed and developed by **Suhaas Sarabu**.