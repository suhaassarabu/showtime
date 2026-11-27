// Thin wrapper over the REST API.
export const clientId = (() => {
  let id = localStorage.getItem('st_client');
  if (!id) { id = 'c-' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('st_client', id); }
  return id;
})();

async function req(path, opts = {}) {
  let res;
  try {
    res = await fetch('/api' + path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-client-id': clientId, ...(opts.headers || {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  } catch { throw new Error('Cannot reach the server. Is it running?'); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Request failed'); e.status = res.status; throw e; }
  return data;
}
const qs = (o) => { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')); return p.toString() ? '?' + p : ''; };

export const api = {
  cities: () => req('/cities'),
  movies: (o = {}) => req('/movies' + qs(o)),
  movie: (id) => req('/movies/' + id),
  theatres: (cityId) => req('/theatres' + qs({ cityId })),
  theatreShows: (id, o = {}) => req(`/theatres/${id}/shows` + qs(o)),
  shows: (o = {}) => req('/shows' + qs(o)),
  show: (id) => req('/shows/' + id),
  seats: (id) => req(`/shows/${id}/seats`),
  bookings: () => req('/bookings'),
  booking: (id) => req('/bookings/' + id),
  book: (body) => req('/bookings', { method: 'POST', body: { ...body, clientId } }),
  snacks: () => req('/snacks'),
  dining: (cityId, type) => req('/dining' + qs({ cityId, type })),
  reservations: () => req('/reservations'),
  reserve: (body) => req('/reservations', { method: 'POST', body: { ...body, clientId } }),
  cancelReservation: (id) => req('/reservations/' + id, { method: 'DELETE' }),
  cancel: (id) => req('/bookings/' + id, { method: 'DELETE' })
};
