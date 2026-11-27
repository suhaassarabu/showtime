import { api } from './api.js';
import { $, $$, esc, inr, fmtDate, fmtTime, isPast, dur, icons, poster, toast, modal, closeOverlay, confirmBox, loader, empty, demoCode } from './ui.js';
import { recommend, viewScore } from './recommend.js';

const state = { city: JSON.parse(localStorage.getItem('st_city') || 'null'), cities: [] };
let cleanup = null;
const app = $('#app');
const user = () => JSON.parse(localStorage.getItem('st_user') || 'null');
const GENRES = ['Action', 'Animation', 'Drama', 'Sci-Fi', 'Thriller'];

/* ---------- nav ---------- */
function renderNav() {
  const h = location.hash.slice(1).split('?')[0] || '/';
  const on = (p) => (p === '/' ? h === '/' : h.startsWith(p)) ? 'on' : '';
  $('#nav').innerHTML = `<div class="wrap">
    <a class="logo" href="#/" aria-label="ShowTime home">${icons.ticket}<span>ShowTime</span></a>
    <nav class="links" aria-label="Main"><a class="${on('/')}" href="#/">Home</a><a class="${on('/movies')}" href="#/movies">Movies</a><a class="${on('/cinemas')}" href="#/cinemas">Cinemas</a><a class="${on('/dining')}" href="#/dining">Dining &amp; Stay</a><a class="${on('/bookings')}" href="#/bookings">My Bookings</a></nav>
    <span class="sp"></span>
    <form class="nsearch" id="nsearch" role="search">${icons.search}<input name="q" placeholder="Search movies" aria-label="Search movies"></form>
    <button class="pill" id="citybtn" aria-label="Change city">${icons.pin}<span class="cn">${esc(state.city?.name || 'Select city')}</span></button>
    <div class="menu" id="umenu"><button class="pill" id="ubtn" aria-haspopup="true" aria-label="Profile menu">${icons.user}</button>
      <div class="dd"><div class="small muted" style="padding:8px 12px">${esc(user()?.name || 'Guest')}</div><a href="#/bookings">My Bookings</a><button data-city>Change city</button><button data-clear>Clear saved details</button></div></div>
    <button class="burger" id="burger" aria-label="Menu">${icons.menu}</button></div>`;
  $('#nsearch').onsubmit = (e) => { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); location.hash = '#/movies' + (q ? '?q=' + encodeURIComponent(q) : ''); };
  $('#citybtn').onclick = () => openCity(false);
  $('#ubtn').onclick = (e) => { e.stopPropagation(); $('#umenu').classList.toggle('open'); };
  $('[data-city]').onclick = () => { $('#umenu').classList.remove('open'); openCity(false); };
  $('[data-clear]').onclick = () => { localStorage.removeItem('st_user'); $('#umenu').classList.remove('open'); renderNav(); toast('Saved details cleared', 'ok'); };
  $('#burger').onclick = () => $('#nav').classList.toggle('open');
}
document.addEventListener('click', (e) => { if (!e.target.closest('#umenu')) $('#umenu')?.classList.remove('open'); if (e.target.closest('.links a')) $('#nav').classList.remove('open'); });

/* ---------- city selector ---------- */
function openCity(forced) {
  const list = (q = '') => state.cities.filter((c) => (c.name + ' ' + c.state).toLowerCase().includes(q.toLowerCase()));
  const btn = (c, big) => `<button class="city ${state.city?.id === c.id ? 'on' : ''}" data-id="${c.id}"><span>${esc(c.name)}<small>${esc(c.state)}</small></span>${state.city?.id === c.id ? icons.check : ''}</button>`;
  const m = modal(`${forced ? '<img class="m-logo" src="assets/logo.png" alt="ShowTime">' : ''}
    <h2>${forced ? 'Where are you watching?' : 'Change city'}</h2>
    <p class="muted small">Cinemas and showtimes follow your city. Listings are sample data, not live availability.</p>
    <input class="field" id="cq" style="width:100%;margin-top:14px" placeholder="Search cities" aria-label="Search cities">
    <p class="small muted" style="margin-top:16px">Popular cities</p><div class="cities" id="pop">${state.cities.filter((c) => c.popular).map(btn).join('')}</div>
    <p class="small muted">All cities</p><div class="clist" id="all"></div>
    ${forced ? '' : '<div class="m-foot"><button class="btn" data-x>Close</button></div>'}`, { closable: !forced });
  const draw = (q) => { const l = list(q); $('#all', m).innerHTML = l.map(btn).join('') || '<p class="muted" style="padding:14px">No city matches your search.</p>'; };
  draw('');
  $('#cq', m).oninput = (e) => draw(e.target.value);
  m.onclick = (e) => {
    const b = e.target.closest('.city'); if (b) { state.city = state.cities.find((c) => c.id === +b.dataset.id); localStorage.setItem('st_city', JSON.stringify(state.city)); closeOverlay(); renderNav(); route(); toast('City set to ' + state.city.name, 'ok'); }
    if (e.target.closest('[data-x]')) closeOverlay();
  };
}

/* ---------- cards ---------- */
const card = (m) => `<article class="card"><a href="#/movie/${m.id}" aria-label="${esc(m.title)}"><div class="poster" style="background-image:${poster(m)}"><span class="rate">${m.rating.toFixed(1)}</span></div></a>
  <div><h3>${esc(m.title)}</h3><div class="small muted">${esc(m.genre)} · ${esc(m.language)}</div><div class="small dim">${m.status === 'soon' ? 'Releases ' : 'Released '}${new Date(m.releaseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
  <a class="btn sm" href="#/movie/${m.id}">View Details</a></article>`;
const section = (t, list) => list.length ? `<section class="sec"><div class="sec-h"><h2>${t}</h2></div><div class="grid">${list.map(card).join('')}</div></section>` : '';
const trailerBtn = (m, cls = '') => `<a class="btn ${cls}" href="${esc(m.trailerUrl)}" target="_blank" rel="noopener noreferrer">Watch Official Trailer</a>`;
const backdrop = (m) => `<div class="hero-bg" style="background:${m.backdrop ? `url('${m.backdrop}') center/cover` : `radial-gradient(ellipse at 75% 30%,${m.colorA} 0%,${m.colorB} 55%,#050505 100%)`}"></div><div class="hero-ghost" aria-hidden="true">${m.backdrop ? '' : esc(m.title.split(':')[0])}</div>`;
const foot = '<footer class="foot"><div class="wrap">ShowTime is a demo project. Movies, cinemas, showtimes and prices are sample data. Payments are simulated and no money is charged.<br>Designed and developed by Suhaas Sarabu</div></footer>';

/* ---------- views ---------- */
async function home() {
  const movies = await api.movies();
  const f = movies.find((m) => m.featured) || movies[0];
  app.innerHTML = `<section class="hero">${backdrop(f)}<div class="wrap"><h1>${esc(f.title)}</h1>
    <div class="meta"><span class="tag">${esc(f.genre)}</span><span>${dur(f.duration)}</span><span><b>${f.rating.toFixed(1)}</b> / 10</span><span>${esc(f.language)}</span></div>
    <p>${esc(f.synopsis)}</p><div class="row-btns"><a class="btn primary" href="#/book/${f.id}">Book Tickets</a>${trailerBtn(f)}</div></div></section>
    <div class="wrap">${section('Now Showing', movies.filter((m) => m.status === 'now'))}${section('Trending Movies', movies.filter((m) => m.status === 'trending'))}${section('Recommended for You', movies.filter((m) => m.rating >= 8).sort((a, b) => b.rating - a.rating))}${section('Coming Soon', movies.filter((m) => m.status === 'soon'))}</div>${foot}`;
}

async function moviesPage(q) {
  const params = new URLSearchParams(q); let text = params.get('q') || '', genre = params.get('genre') || '';
  const all = await api.movies();
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>Movies</h1></div>
    <div class="toolbar"><input class="field" id="mq" placeholder="Search by title" value="${esc(text)}" aria-label="Search by title" style="width:min(320px,100%)"><div id="gen" style="display:flex;gap:8px;flex-wrap:wrap"></div></div><div id="res"></div></div>${foot}`;
  const draw = () => {
    $('#gen').innerHTML = ['', ...GENRES].map((g) => `<button class="chip ${g === genre ? 'on' : ''}" data-g="${g}">${g || 'All'}</button>`).join('');
    const l = all.filter((m) => m.title.toLowerCase().includes(text.toLowerCase()) && (!genre || m.genre === genre));
    $('#res').innerHTML = l.length ? `<div class="grid">${l.map(card).join('')}</div>` : empty('No movies found', 'Try a different title or clear the genre filter.', '<button class="btn sm" id="clr">Clear filters</button>');
    $('#clr')?.addEventListener('click', () => { text = ''; genre = ''; $('#mq').value = ''; draw(); });
  };
  $('#mq').oninput = (e) => { text = e.target.value; draw(); };
  $('#gen').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { genre = b.dataset.g; draw(); } };
  draw();
}

const showCard = (s) => { const past = isPast(s), out = s.availableSeats === 0, low = s.availableSeats / s.totalSeats < 0.25;
  return `<a class="show ${past || out ? 'off' : ''} ${low ? 'low' : ''}" href="#/seats/${s.id}" ${past || out ? 'aria-disabled="true" tabindex="-1"' : ''}><b>${fmtTime(s.time)}</b><div class="sub">${esc(s.format)} · ${esc(s.language)} · ${esc(s.screenName)}</div><div class="sub">${out ? 'Sold out' : past ? 'Show started' : s.availableSeats + ' seats left'}</div><div class="sub">${inr(s.minPrice)}${s.maxPrice > s.minPrice ? ' – ' + inr(s.maxPrice) : ''}</div></a>`; };

async function movieDetail(id) {
  const m = await api.movie(id);
  const shows = state.city ? await api.shows({ movieId: id, cityId: state.city.id }) : [];
  const theatres = state.city ? await api.theatres(state.city.id) : [];
  const upcoming = shows.filter((s) => !isPast(s));
  const date = upcoming[0]?.date;
  const today = upcoming.filter((s) => s.date === date);
  const groups = theatres.map((t) => ({ t, s: today.filter((s) => s.theatreId === t.id) })).filter((g) => g.s.length);
  app.innerHTML = `<section class="detail">${backdrop(m)}<div class="wrap"><div class="poster" style="background-image:${poster(m)}"></div><div>
    <h1>${esc(m.title)}</h1><div class="meta"><span class="tag">${esc(m.genre)}</span><span>${esc(m.language)}</span><span>${dur(m.duration)}</span><span><b>${m.rating.toFixed(1)}</b> / 10</span><span>${new Date(m.releaseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
    <p style="max-width:60ch;color:#c9c9ce">${esc(m.synopsis)}</p><div class="cast">${m.cast.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
    <div class="row-btns">${m.status === 'soon' ? '' : `<a class="btn primary" href="#/book/${m.id}">Book Tickets</a>`}${trailerBtn(m)}</div>
    ${m.trailerVerified ? '' : '<p class="note">Demo entry: the trailer button opens a YouTube search for this title. Replace trailerUrl in movies.json with a verified official link.</p>'}</div></div></section>
    <div class="wrap"><section class="sec"><div class="sec-h"><h2>Showtimes in ${esc(state.city?.name || 'your city')}</h2>${date ? `<span class="muted">${fmtDate(date)}</span>` : ''}</div>
    ${groups.length ? groups.map((g) => `<div class="theatre"><div class="theatre-h"><div><h3>${esc(g.t.name)}</h3><div class="small muted">${esc(g.t.area)}</div></div></div><div class="shows">${g.s.map(showCard).join('')}</div></div>`).join('') + `<a class="btn" href="#/book/${m.id}">See other dates</a>` : empty(m.status === 'soon' ? 'Not open for booking yet' : 'No showtimes in ' + (state.city?.name || 'this city'), m.status === 'soon' ? 'Check back closer to the release date.' : 'Try another city.', '<button class="btn sm" id="chg">Change city</button>')}</section></div>${foot}`;
  $('#chg')?.addEventListener('click', () => openCity(false));
}

async function bookPage(movieId, q) {
  const movies = (await api.movies()).filter((m) => m.status !== 'soon');
  const m = movies.find((x) => x.id === +movieId) || (await api.movie(movieId));
  const all = (await api.shows({ movieId, cityId: state.city.id })).filter((s) => !isPast(s));
  const dates = [...new Set(all.map((s) => s.date))].sort();
  let date = new URLSearchParams(q).get('date'); if (!dates.includes(date)) date = dates[0];
  const theatres = await api.theatres(state.city.id);
  const groups = theatres.map((t) => ({ t, s: all.filter((s) => s.theatreId === t.id && s.date === date) })).filter((g) => g.s.length);
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>${esc(m.title)}</h1><p class="muted">${esc(m.genre)} · ${esc(m.language)} · ${dur(m.duration)} · ${esc(state.city.name)}</p></div>
    <div class="toolbar"><label class="small muted">Movie <select class="field" id="msel" style="margin-left:8px">${movies.map((x) => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label></div>
    ${dates.length ? `<div class="dates" role="tablist">${dates.map((d) => { const dt = new Date(d + 'T00:00:00'); return `<a class="date ${d === date ? 'on' : ''}" href="#/book/${m.id}?date=${d}"><small>${dt.toLocaleDateString('en-IN', { weekday: 'short' })}</small>${dt.getDate()} ${dt.toLocaleDateString('en-IN', { month: 'short' })}</a>`; }).join('')}</div>
    <div style="margin-top:24px">${groups.map((g) => `<div class="theatre"><div class="theatre-h"><div><h3>${esc(g.t.name)}</h3><div class="small muted">${esc(g.t.area)} · ${esc(g.t.address)}</div><div class="fac">${g.t.facilities.map((f) => `<span class="tag">${esc(f)}</span>`).join('')}</div></div></div><div class="shows">${g.s.map(showCard).join('')}</div></div>`).join('')}</div>`
      : empty('No upcoming shows', `${m.title} has no showtimes in ${state.city.name} right now.`, '<a class="btn sm" href="#/movies">Browse movies</a>')}</div>${foot}`;
  $('#msel').onchange = (e) => (location.hash = '#/book/' + e.target.value);
}

async function cinemas() {
  const theatres = await api.theatres(state.city.id);
  const movies = await api.movies();
  const today = new Date(); const d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const blocks = await Promise.all(theatres.map(async (t) => ({ t, s: (await api.theatreShows(t.id, { date: d })).filter((s) => !isPast(s)) })));
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>Cinemas in ${esc(state.city.name)}</h1><p class="muted">Showtimes for today. Sample data.</p></div><div style="margin-top:24px">
    ${blocks.length ? blocks.map(({ t, s }) => { const by = [...new Set(s.map((x) => x.movieId))];
      return `<div class="theatre"><div class="theatre-h"><div><h3>${esc(t.name)}</h3><div class="small muted">${esc(t.area)} · ${esc(t.address)}</div><div class="fac"><span class="tag">${esc(t.format)}</span>${t.facilities.map((f) => `<span class="tag">${esc(f)}</span>`).join('')}</div></div></div>
      ${by.length ? by.map((mid) => { const mv = movies.find((x) => x.id === mid); return `<div style="margin-top:14px"><a href="#/movie/${mid}"><b>${esc(mv.title)}</b></a> <span class="small muted">${esc(mv.language)}</span><div class="shows" style="margin-top:8px">${s.filter((x) => x.movieId === mid).map(showCard).join('')}</div></div>`; }).join('') : '<p class="muted small" style="margin-top:12px">No more shows today.</p>'}</div>`; }).join('') : empty('No cinemas listed', 'There are no sample cinemas for this city.')}</div></div>${foot}`;
}

/* ---------- 3D seat page ---------- */
const SEL_KEY = 'st_sel';
const selStore = { get: (id) => { const s = JSON.parse(sessionStorage.getItem(SEL_KEY) || 'null'); return s && s.showId === id ? s.seats : []; }, set: (id, seats) => sessionStorage.setItem(SEL_KEY, JSON.stringify({ showId: id, seats })) };

class FlatMap { // WebGL fallback with the same interface as Auditorium
  constructor(parent, cb) { this.el = document.createElement('div'); parent.appendChild(this.el); this.cb = cb; this.st = { selected: new Set(), recommended: new Set() }; }
  load(screen, seats) { this.screen = screen; this.seats = seats; this.draw(); }
  setState(s) { this.st = s; this.draw(); }
  draw() {
    this.el.className = 'fallback'; this.el.innerHTML = `<div><p class="small muted" style="text-align:center;margin-bottom:12px">3D view is not available on this device. Showing a simple seat map.</p><div class="scr"></div>${this.screen.rows.map((r, ri) => `<div class="frow"><span class="l">${r.label}</span>${this.seats.filter((s) => s.rowIndex === ri).map((s) => `${this.screen.aisleAfter.includes(s.number - 1) ? '<span class="fgap"></span>' : ''}<button class="fs ${s.status === 'booked' ? 'booked' : this.st.selected.has(s.id) ? 'selected' : this.st.recommended.has(s.id) ? 'recommended' : s.category}" data-id="${s.id}" aria-label="Seat ${s.id}, ${s.category}, ${s.status === 'booked' ? 'booked' : this.st.selected.has(s.id) ? 'selected' : 'available'}">${s.number}</button>`).join('')}</div>`).join('')}</div>`;
    this.el.onclick = (e) => { const b = e.target.closest('.fs'); if (b) this.cb.onSeatClick(this.seats.find((s) => s.id === b.dataset.id)); };
  }
  overview() {} focusRow() {} viewSeat() {} setRow() {} neighbor() { return null; } dispose() { this.el.remove(); }
}

async function seatsPage(showId) {
  const [show, data] = await Promise.all([api.show(showId), api.seats(showId)]);
  if (isPast(show)) { app.innerHTML = `<div class="wrap">${empty('This show has started', 'Pick another showtime.', `<a class="btn sm" href="#/book/${show.movieId}">Choose another show</a>`)}</div>`; return; }
  const { screen, seats } = data, byId = new Map(seats.map((s) => [s.id, s]));
  let selected = selStore.get(+showId).filter((id) => byId.get(id)?.status === 'available');
  let recs = [], count = 2, curSeat = null, pinA = null, pinB = null, rec = null, mode = 'overview';
  const MAX = 8;

  app.innerHTML = `<div class="seatpage"><div class="stage" id="stage"><div class="tools" id="tools"><button class="btn on" data-v="overview">Overview</button><button class="btn" data-v="reset">Reset view</button></div>
    <div class="dpad" id="dpad" aria-label="Move between seats"><button class="u" data-d="forward" aria-label="Seat in row ahead">&#9650;</button><button class="l" data-d="left" aria-label="Seat to the left">&#9664;</button><button class="d" data-d="back" aria-label="Seat in row behind">&#9660;</button><button class="r" data-d="right" aria-label="Seat to the right">&#9654;</button></div>
    <div class="rowbar" id="rowbar" aria-label="Rows"></div><div class="tip" id="tip" hidden></div></div>
    <aside class="panel" id="panel"></aside></div>`;
  const stage = $('#stage');
  const cb = {
    onSeatClick: (s) => clickSeat(s),
    onHover: (s, x, y) => { const t = $('#tip'); if (!s) { t.hidden = true; return; } const r = stage.getBoundingClientRect(); t.hidden = false; t.style.left = x - r.left + 'px'; t.style.top = y - r.top + 'px'; t.textContent = `${s.id} · ${s.category} · ${s.status === 'booked' ? 'Booked' : inr(s.price)}`; },
    onError: () => { toast('3D view failed on this device. Showing a simple seat map.', 'err'); view.dispose(); view = new FlatMap(stage, cb); view.load(screen, seats, show.movie); sync(); },
    onModeChange: (m) => { mode = m; $$('#tools [data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === 'overview' && m === 'overview')); }
  };
  let view;
  try { view = new (await import('./auditorium.js')).Auditorium(stage, cb); } catch (e) { console.warn('3D unavailable:', e); view = new FlatMap(stage, cb); }
  view.load(screen, seats, show.movie);
  $('#rowbar').innerHTML = screen.rows.map((r, i) => `<button class="chip" data-r="${i}" aria-label="Go to row ${r.label}">${r.label}</button>`).join('');

  const sync = () => { view.setState({ selected, recommended: recs }); panel(); selStore.set(+showId, selected); };
  const flyTo = (id) => { curSeat = id; view.viewSeat(id); panel(); };
  function clickSeat(s) {
    if (s.status === 'booked') { toast(`Seat ${s.id} is already booked. You can still preview its view.`, 'err'); flyTo(s.id); return; }
    if (selected.includes(s.id)) { if (curSeat === s.id) { selected = selected.filter((x) => x !== s.id); curSeat = null; view.focusRow(s.rowIndex); } else flyTo(s.id); sync(); return; }
    if (selected.length >= MAX) { toast(`You can select up to ${MAX} seats.`, 'err'); return; }
    selected.push(s.id); recs = recs.filter((x) => x !== s.id); sync(); flyTo(s.id);
  }
  const total = () => selected.reduce((a, id) => a + byId.get(id).price, 0);
  function panel() {
    const cur = curSeat && byId.get(curSeat);
    $('#panel').innerHTML = `
      <div class="pmovie"><div class="poster" style="background-image:${poster(show.movie)}"></div><div><h3 style="font:600 1.05rem var(--disp);color:var(--tx)">${esc(show.movie.title)}</h3><div class="small muted">${esc(show.theatre.name)}</div><div class="small muted">${esc(show.screenName)} · ${esc(show.format)}</div><div class="small muted">${fmtDate(show.date)}, ${fmtTime(show.time)}</div></div></div>
      <div><h3>Find my best seat</h3><div class="box"><div style="display:flex;align-items:center;justify-content:space-between"><span class="small muted">Seats needed</span><div class="stepper"><button data-c="-1" aria-label="Fewer seats">−</button><span aria-live="polite">${count}</span><button data-c="1" aria-label="More seats">+</button></div></div>
        <div class="recs"><button class="btn sm" data-k="best">Best View</button><button class="btn sm" data-k="pair">Best Pair</button><button class="btn sm" data-k="budget">Budget Pick</button><button class="btn sm" data-k="premium">Premium Pick</button></div>
        ${rec ? `<div class="reason"><span class="score">${rec.label} · score ${rec.score}/100</span><br>${esc(rec.reason)} ${inr(rec.price)} total.<div class="row-btns" style="margin-top:10px"><button class="btn sm" data-p="${rec.ids[0]}">Preview view</button><button class="btn sm primary" data-add>Select ${rec.ids.length > 1 ? 'seats' : 'seat'}</button></div></div>` : ''}
        <p class="note">Score is an approximation from the simulated layout (centre alignment and distance), not a measured view.</p></div></div>
      <div><h3>Seat view</h3><div class="box">${cur ? `<b>${cur.id}</b> <span class="muted">· ${cur.category} · ${cur.status === 'booked' ? 'Booked' : inr(cur.price)}</span><div class="small muted" style="margin-top:4px">Approximate view score ${viewScore(cur, screen).score}/100 · ${viewScore(cur, screen).text}</div>
        <div class="row-btns" style="margin-top:10px"><button class="btn sm ${pinA === cur.id ? 'on' : ''}" data-pin="A">Set as A</button><button class="btn sm" data-pin="B">Set as B</button></div>` : '<span class="muted small">Click any seat in the auditorium to see the approximate view from it. Drag to look around.</span>'}
        ${pinA || pinB ? `<div class="row-btns" style="margin-top:10px"><span class="small muted">Compare</span>${pinA ? `<button class="chip ${curSeat === pinA ? 'on' : ''}" data-go="${pinA}">A: ${pinA}</button>` : ''}${pinB ? `<button class="chip ${curSeat === pinB ? 'on' : ''}" data-go="${pinB}">B: ${pinB}</button>` : ''}</div>` : ''}</div></div>
      <div><h3>Selected seats</h3>${selected.length ? selected.map((id) => { const s = byId.get(id); return `<div class="sel-item"><span><b>${id}</b> <span class="small muted">${s.category}</span></span><span>${inr(s.price)} <button data-rm="${id}" aria-label="Remove seat ${id}">Remove</button></span></div>`; }).join('') : '<p class="muted small">No seats selected yet.</p>'}</div>
      <div><h3>Legend</h3><div class="legend"><span><i style="background:#5d626b"></i>Available</span><span><i style="background:#e5453b"></i>Selected</span><span><i style="background:#1d1d20;border:1px solid #38383c"></i>Occupied</span><span><i style="background:#a4832f"></i>Premium</span><span><i style="background:#74508a"></i>Recliner</span><span><i style="background:#3fb98b"></i>Recommended</span></div></div>
      <div class="sticky-foot"><div class="total"><span>Total</span><span>${inr(total())}</span></div><button class="btn primary" style="width:100%" id="go" ${selected.length ? '' : 'disabled'}>Continue to checkout</button></div>`;
  }
  const move = (dir) => { if (!curSeat) { toast('Click a seat first.'); return; } const n = view.neighbor(curSeat, dir); if (n) flyTo(n); };
  $('#panel').onclick = (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.c) { count = Math.min(6, Math.max(1, count + +t.dataset.c)); panel(); }
    else if (t.dataset.k) { const r = recommend(t.dataset.k, seats, screen, count); if (!r) { toast('No matching seats are available for that request.', 'err'); return; } rec = r; recs = r.ids; sync(); view.viewSeat(r.ids[0]); curSeat = r.ids[0]; panel(); }
    else if (t.dataset.p) flyTo(t.dataset.p);
    else if (t.hasAttribute('data-add')) { const add = rec.ids.filter((id) => !selected.includes(id)); if (selected.length + add.length > MAX) { toast(`You can select up to ${MAX} seats.`, 'err'); return; } selected.push(...add); recs = []; rec = null; sync(); toast('Seats added', 'ok'); }
    else if (t.dataset.rm) { selected = selected.filter((x) => x !== t.dataset.rm); sync(); }
    else if (t.dataset.pin) { if (t.dataset.pin === 'A') pinA = curSeat; else pinB = curSeat; panel(); }
    else if (t.dataset.go) flyTo(t.dataset.go);
    else if (t.id === 'go') { selStore.set(+showId, selected); location.hash = '#/checkout/' + showId; }
  };
  $('#tools').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; curSeat = null; view.overview(); panel(); };
  $('#rowbar').onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) { curSeat = null; view.focusRow(+b.dataset.r); panel(); } };
  $('#dpad').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) move(b.dataset.d); };
  const key = (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'forward', ArrowDown: 'back' }[e.key]; if (m && curSeat && mode === 'seat') { e.preventDefault(); move(m); } if (e.key === 'Escape' && $('#overlay').hidden && curSeat) { curSeat = null; view.overview(); panel(); } };
  window.addEventListener('keydown', key);
  cleanup = () => { window.removeEventListener('keydown', key); view.dispose(); };
  sync();
}

/* ---------- checkout ---------- */
const intervalAt = (show) => new Date(new Date(`${show.date}T${show.time}:00`).getTime() + Math.floor(show.movie.duration / 2) * 60000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
async function checkout(showId) {
  const [show, data, menu] = await Promise.all([api.show(showId), api.seats(showId), api.snacks()]);
  const ids = selStore.get(+showId);
  const picked = ids.map((id) => data.seats.find((s) => s.id === id)).filter((s) => s && s.status === 'available');
  if (!picked.length) { app.innerHTML = `<div class="wrap">${empty('No seats selected', 'Choose your seats in the auditorium first.', `<a class="btn sm primary" href="#/seats/${showId}">Choose seats</a>`)}</div>`; return; }
  const amount = picked.reduce((a, s) => a + s.price, 0), fee = picked.length * 30, saved = user() || {};
  const cart = {}; let method = 'card';
  const snackSum = () => Object.entries(cart).reduce((a, [id, q]) => a + q * menu.find((m) => m.id === id).price, 0);
  const cats = [...new Set(menu.map((m) => m.category))];
  const snackHtml = cats.map((c) => `<div><p class="small muted" style="margin:14px 0 2px">${esc(c)}</p>${menu.filter((m) => m.category === c).map((m) => `<div class="snack"><div><b>${esc(m.name)}</b><span class="vd ${m.veg ? 'v' : 'n'}" title="${m.veg ? 'Veg' : 'Non-veg'}"></span><div class="small muted">${esc(m.description)}</div></div><div class="qty"><span>${inr(m.price)}</span><div class="stepper"><button type="button" data-s="${m.id}" data-d="-1" aria-label="Remove one ${esc(m.name)}">−</button><span id="q-${m.id}" aria-live="polite">0</span><button type="button" data-s="${m.id}" data-d="1" aria-label="Add one ${esc(m.name)}">+</button></div></div></div>`).join('')}</div>`).join('');
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>Checkout</h1></div><div class="two"><form class="form" id="f" novalidate>
    <h2>Your details</h2><label>Full name<input class="field" name="name" value="${esc(saved.name || '')}" autocomplete="name" required></label><label>Email for the ticket<input class="field" name="email" type="email" value="${esc(saved.email || '')}" autocomplete="email" required></label>
    <h2 style="margin-top:12px">Snacks for the interval</h2><p class="muted small">Optional. Order now and it is brought to your seat at the interval, around ${intervalAt(show)}. Interval time is an estimate.</p><div id="menu">${snackHtml}</div>
    <h2 style="margin-top:12px">Payment</h2><div class="demo">Demo payment. No real payment is processed and no card details are stored or sent.</div>
    <div class="tabs" id="pm">${[['card', 'Card'], ['upi', 'UPI'], ['wallet', 'Wallet']].map(([k, l]) => `<button type="button" class="chip ${k === 'card' ? 'on' : ''}" data-m="${k}">${l}</button>`).join('')}</div>
    <div id="pf"></div><p class="err" id="err" role="alert"></p><button class="btn primary" id="pay" type="submit"></button></form>
    <aside class="sum"><div class="pmovie"><div class="poster" style="background-image:${poster(show.movie)};width:60px;flex:none"></div><div><h3 style="font:600 1.05rem var(--disp)">${esc(show.movie.title)}</h3><div class="small muted">${esc(show.format)} · ${esc(show.language)}</div></div></div>
    <dl><dt>City</dt><dd>${esc(show.city.name)}</dd><dt>Theatre</dt><dd>${esc(show.theatre.name)}</dd><dt>Screen</dt><dd>${esc(show.screenName)}</dd><dt>Date</dt><dd>${fmtDate(show.date)}</dd><dt>Showtime</dt><dd>${fmtTime(show.time)}</dd><dt>Seats</dt><dd>${picked.map((s) => s.id).join(', ')}</dd></dl><hr>
    <div id="sv"></div><a class="small muted" href="#/seats/${showId}">Change seats</a></aside></div></div>${foot}`;
  const total = () => amount + fee + snackSum();
  const renderSum = () => { const sn = snackSum(); $('#sv').innerHTML = `<dl><dt>Tickets (${picked.length})</dt><dd>${inr(amount)}</dd><dt>Convenience fee</dt><dd>${inr(fee)}</dd>${sn ? `<dt>Interval snacks</dt><dd>${inr(sn)}</dd>` : ''}</dl><div class="total" style="margin:0"><span>Total</span><span>${inr(total())}</span></div>`; const b = $('#pay'); if (!b.disabled) b.textContent = `Pay ${inr(total())} (demo)`; };
  const fields = { card: '<label>Card number (demo)<input class="field" inputmode="numeric" placeholder="Any number, not stored"></label>', upi: '<label>UPI ID (demo)<input class="field" placeholder="name@bank, not stored"></label>', wallet: '<p class="muted small">Demo wallet. Nothing will be charged.</p>' };
  const pf = () => ($('#pf').innerHTML = fields[method]); pf(); renderSum();
  $('#menu').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; const id = b.dataset.s, q = Math.min(10, Math.max(0, (cart[id] || 0) + +b.dataset.d)); if (q) cart[id] = q; else delete cart[id]; $('#q-' + id).textContent = q; renderSum(); };
  $('#pm').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; method = b.dataset.m; $$('#pm .chip').forEach((c) => c.classList.toggle('on', c === b)); pf(); };
  $('#f').onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target), name = fd.get('name').trim(), email = fd.get('email').trim(), err = $('#err'); err.textContent = '';
    if (name.length < 2) { err.textContent = 'Enter your full name.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Enter a valid email address.'; return; }
    const btn = $('#pay'); btn.disabled = true; btn.textContent = 'Processing demo payment…';
    try {
      const b = await api.book({ showId: +showId, seats: picked.map((s) => s.id), snacks: Object.entries(cart).map(([id, qty]) => ({ id, qty })), customer: { name, email }, payment: { method } });
      localStorage.setItem('st_user', JSON.stringify({ name, email })); sessionStorage.removeItem(SEL_KEY); renderNav();
      location.hash = '#/ticket/' + b.id + '?new=1';
    } catch (ex) {
      btn.disabled = false; renderSum(); err.textContent = ex.message;
      if (ex.status === 409) { toast(ex.message, 'err'); setTimeout(() => (location.hash = '#/seats/' + showId), 1200); }
    }
  };
}

/* ---------- ticket + bookings ---------- */
async function ticketHtml(b) {
  const [show, movie, theatres] = await Promise.all([api.show(b.showId), api.movie(b.movieId), api.theatres()]);
  const th = theatres.find((t) => t.id === b.theatreId);
  return `<div class="ticket"><div class="poster" style="background-image:${poster(movie)}"></div><div class="t-main"><div class="t-brand">${icons.ticket} ShowTime</div><h2>${esc(movie.title)}</h2>
    <div class="t-grid"><div><small>Theatre</small>${esc(th.name)}</div><div><small>City</small>${esc(show.city.name)}</div><div><small>Screen</small>${esc(show.screenName)} · ${esc(show.format)}</div><div><small>Date</small>${fmtDate(show.date)}</div><div><small>Showtime</small>${fmtTime(show.time)}</div><div><small>Seats</small>${b.seats.map(esc).join(', ')}</div><div><small>Amount paid (demo)</small>${inr(b.total)}</div><div><small>Name</small>${esc(b.customer.name)}</div><div><small>Status</small><span class="${b.status === 'cancelled' ? 'cancelled-mark' : ''}">${b.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}</span></div></div>${b.snacks?.length ? `<div class="t-snacks"><small>Interval order${b.status === 'cancelled' ? ' (cancelled)' : ': delivered to your seat at about ' + fmtTime(b.intervalTime)}</small>${b.snacks.map((x) => `${x.qty} × ${esc(x.name)}`).join(', ')}</div>` : ''}</div>
    <div class="t-stub">${demoCode(b.id)}<div class="bid">${esc(b.id)}</div><div class="small dim">Demo code. Not a verifiable QR.</div></div></div>`;
}
async function ticketPage(id, q) {
  const b = await api.booking(id), isNew = new URLSearchParams(q).get('new');
  app.innerHTML = `<div class="wrap">${isNew ? `<div class="okbar">${icons.ok}<div><h2>Booking confirmed</h2><p class="muted">Booking ID ${esc(b.id)}. A demo payment was recorded. No money was charged.</p></div></div>` : '<div style="height:32px"></div>'}
    ${await ticketHtml(b)}<div class="row-btns no-print" style="justify-content:center;margin-top:24px"><button class="btn primary" id="pr">Print ticket</button><a class="btn" href="#/bookings">My Bookings</a><a class="btn" href="#/">Back to home</a></div></div>${foot}`;
  $('#pr').onclick = () => window.print();
}
async function bookingsPage() {
  const [list, resv, movies, theatres] = await Promise.all([api.bookings(), api.reservations(), api.movies(), api.theatres()]);
  const shows = new Map(); await Promise.all([...new Set(list.map((b) => b.showId))].map(async (id) => shows.set(id, await api.show(id))));
  const up = list.filter((b) => b.status === 'confirmed' && !b.completed), past = list.filter((b) => !(b.status === 'confirmed' && !b.completed));
  const row = (b) => { const m = movies.find((x) => x.id === b.movieId), s = shows.get(b.showId), t = theatres.find((x) => x.id === b.theatreId), n = (b.snacks || []).reduce((a, x) => a + x.qty, 0);
    return `<div class="bk"><div class="poster" style="background-image:${poster(m)}"></div><div><h3>${esc(m.title)}</h3><div class="small muted">${esc(t.name)} · ${esc(s.screenName)}</div><div class="small muted">${fmtDate(s.date)}, ${fmtTime(s.time)} · Seats ${b.seats.join(', ')} · ${inr(b.total)}</div>${n ? `<div class="small muted">${n} snack item${n > 1 ? 's' : ''} for the interval${b.status === 'cancelled' ? ' (cancelled)' : ''}</div>` : ''}<div style="margin-top:6px"><span class="status ${b.status}">${b.status === 'cancelled' ? 'Cancelled' : b.completed ? 'Completed' : 'Confirmed'}</span> <span class="small dim">${esc(b.id)}</span></div></div>
    <div class="acts"><a class="btn sm" href="#/ticket/${b.id}">View ticket</a>${b.status === 'confirmed' && !b.completed ? `<button class="btn sm" data-cancel="${b.id}">Cancel booking</button>` : ''}</div></div>`; };
  const today = new Date().toISOString().slice(0, 10);
  const rrow = (r) => `<div class="bk"><div class="dpos">${r.type === 'hotel' ? 'Stay' : 'Table'}</div><div><h3>${esc(r.placeName)}</h3><div class="small muted">${fmtDate(r.date)}${r.time ? ', ' + fmtTime(r.time) : ' · ' + r.nights + ' night' + (r.nights > 1 ? 's' : '')} · ${r.guests} guest${r.guests > 1 ? 's' : ''}${r.total ? ' · ' + inr(r.total) + ' at the property' : ''}</div><div style="margin-top:6px"><span class="status ${r.status}">${r.status === 'cancelled' ? 'Cancelled' : 'Confirmed (demo)'}</span> <span class="small dim">${esc(r.id)}</span></div></div><div class="acts">${r.status === 'confirmed' && r.date >= today ? `<button class="btn sm" data-rcancel="${r.id}">Cancel</button>` : ''}</div></div>`;
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>My Bookings</h1></div>
    <section class="sec"><div class="sec-h"><h2>Upcoming</h2></div>${up.length ? up.map(row).join('') : empty('No upcoming bookings', 'Book a movie and it will show up here.', '<a class="btn sm primary" href="#/movies">Browse movies</a>')}</section>
    <section class="sec"><div class="sec-h"><h2>Past and cancelled</h2></div>${past.length ? past.map(row).join('') : '<p class="muted">Nothing here yet.</p>'}</section>
    <section class="sec"><div class="sec-h"><h2>Dining and stays</h2></div>${resv.length ? resv.map(rrow).join('') : empty('No reservations', 'Reserve a table or a room near the cinema.', '<a class="btn sm" href="#/dining">Dining &amp; Stay</a>')}</section></div>${foot}`;
  app.onclick = async (e) => {
    const b = e.target.closest('[data-cancel],[data-rcancel]'); if (!b) return;
    if (!(await confirmBox('Cancel this booking?', 'This cannot be undone. Cancelled movie bookings release the seats and the snack order.', 'Cancel booking', 'Keep booking'))) return;
    try { if (b.dataset.cancel) await api.cancel(b.dataset.cancel); else await api.cancelReservation(b.dataset.rcancel); toast('Cancelled', 'ok'); bookingsPage(); } catch (ex) { toast(ex.message, 'err'); }
  };
}

/* ---------- dining and stay ---------- */
async function dining(q) {
  const type = new URLSearchParams(q).get('type') || '';
  const list = await api.dining(state.city.id, type);
  app.innerHTML = `<div class="wrap"><div class="page-h"><h1>Dining and stay in ${esc(state.city.name)}</h1><p class="muted">Reserve a table before the movie or a room after it. Sample listings and demo reservations.</p></div>
    <div class="toolbar">${[['', 'All'], ['restaurant', 'Restaurants'], ['hotel', 'Hotels']].map(([k, l]) => `<a class="chip ${k === type ? 'on' : ''}" href="#/dining${k ? '?type=' + k : ''}">${l}</a>`).join('')}</div>
    ${list.length ? `<div class="dgrid">${list.map((d) => `<div class="dine"><span class="tag" style="align-self:flex-start">${d.type === 'hotel' ? 'Hotel' : 'Restaurant'}</span><h3>${esc(d.name)}</h3><div class="small muted">${esc(d.area)} · ${esc(d.cuisine)}</div><p class="small">${esc(d.note)}</p><div class="dfoot"><span><b>${inr(d.price)}</b> <span class="small muted">${d.type === 'hotel' ? '/ night' : 'for two'}</span></span><button class="btn sm primary" data-r="${d.id}">${d.type === 'hotel' ? 'Book a room' : 'Reserve a table'}</button></div></div>`).join('')}</div>` : empty('Nothing listed yet', 'There are no sample listings for this city.')}</div>${foot}`;
  app.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) reserveModal(list.find((d) => d.id === b.dataset.r)); };
}
function reserveModal(d) {
  const hotel = d.type === 'hotel', u = user() || {}, ymd = (t) => new Date(t - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const m = modal(`<h2>${hotel ? 'Book a room' : 'Reserve a table'}</h2><p class="muted small">${esc(d.name)}, ${esc(d.area)}</p>
    <form class="form" id="rf" style="margin-top:14px" novalidate><label>Date<input class="field" type="date" name="date" min="${ymd(Date.now())}" max="${ymd(Date.now() + 60 * 864e5)}" value="${ymd(Date.now())}" required></label>
    ${hotel ? '<label>Nights<select class="field" name="nights">' + [1, 2, 3, 4, 5, 6, 7].map((n) => `<option>${n}</option>`).join('') + '</select></label>' : '<label>Time<select class="field" name="time">' + ['12:30', '13:30', '19:30', '20:30', '21:30'].map((t) => `<option value="${t}">${fmtTime(t)}</option>`).join('') + '</select></label>'}
    <label>Guests<select class="field" name="guests">${Array.from({ length: hotel ? 4 : 10 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
    <label>Name<input class="field" name="name" value="${esc(u.name || '')}" required></label><label>Phone (10 digits)<input class="field" name="phone" inputmode="numeric" maxlength="10" required></label>
    <div class="demo">Demo reservation. ${hotel ? 'Nothing is charged. The room price is shown for reference.' : 'No deposit is taken.'}</div><p class="err" id="rerr" role="alert"></p>
    <div class="m-foot"><button type="button" class="btn" data-x>Close</button><button class="btn primary" type="submit">Confirm reservation</button></div></form>`);
  m.querySelector('[data-x]').onclick = closeOverlay;
  m.querySelector('#rf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target), err = m.querySelector('#rerr'); err.textContent = '';
    try {
      const r = await api.reserve({ dineId: d.id, date: f.get('date'), guests: +f.get('guests'), ...(hotel ? { nights: +f.get('nights') } : { time: f.get('time') }), customer: { name: f.get('name'), phone: f.get('phone') } });
      closeOverlay(); toast(`Reserved at ${d.name}. Reference ${r.id}`, 'ok'); location.hash = '#/bookings';
    } catch (ex) { err.textContent = ex.message; }
  };
}

/* ---------- router ---------- */
async function route() {
  cleanup?.(); cleanup = null; app.onclick = null; closeOverlay();
  const [path, q = ''] = (location.hash.slice(1) || '/').split('?');
  const [view, arg] = path.split('/').filter(Boolean);
  renderNav(); window.scrollTo(0, 0);
  const needCity = ['cinemas', 'dining', 'book', 'seats'].includes(view);
  if (!state.city) { openCity(true); }
  app.innerHTML = loader();
  try {
    if (needCity && !state.city) { app.innerHTML = ''; return; }
    if (!view) await home();
    else if (view === 'movies') await moviesPage(q);
    else if (view === 'movie') await movieDetail(arg);
    else if (view === 'cinemas') await cinemas();
    else if (view === 'dining') await dining(q);
    else if (view === 'book') await bookPage(arg, q);
    else if (view === 'seats') await seatsPage(arg);
    else if (view === 'checkout') await checkout(arg);
    else if (view === 'ticket') await ticketPage(arg, q);
    else if (view === 'bookings') await bookingsPage();
    else app.innerHTML = `<div class="wrap">${empty('Page not found', 'That page does not exist.', '<a class="btn sm" href="#/">Go home</a>')}</div>`;
  } catch (e) {
    cleanup?.(); cleanup = null;
    app.innerHTML = `<div class="wrap" style="padding-top:48px">${empty(e.status === 404 ? 'Not found' : 'Something went wrong', e.message, '<button class="btn sm" id="retry">Try again</button>')}</div>`;
    $('#retry')?.addEventListener('click', route);
  }
}
window.addEventListener('hashchange', route);
(async () => {
  try { state.cities = await api.cities(); if (state.city && !state.cities.some((c) => c.id === state.city.id)) state.city = null; }
  catch (e) { app.innerHTML = `<div class="wrap">${empty('Cannot reach the server', e.message)}</div>`; return; }
  route();
})();
