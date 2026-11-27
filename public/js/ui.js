// Shared UI helpers: escaping, formatting, posters, toasts, modals, icons.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const isPast = (s) => new Date(`${s.date}T${s.time}:00`) < new Date();
export const dur = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

export const icons = {
  pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  user: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 5 5 9-10"/></svg>',
  ticket: '<svg width="26" height="26" viewBox="0 0 32 32"><path d="M4 9h24v5a2.5 2.5 0 0 0 0 5v5H4v-5a2.5 2.5 0 0 0 0-5z" fill="#c8342c"/><path d="M20 9v15" stroke="#080808" stroke-width="1.5" stroke-dasharray="2 2"/></svg>',
  ok: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-7"/></svg>',
  menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};

// Demo posters are drawn from the movie's colours so no external images are needed.
export function poster(m) {
  if (m.poster) return `url('${m.poster}')`;
  const words = m.title.split(' '), lines = []; let cur = '';
  words.forEach((w) => { if ((cur + ' ' + w).trim().length > 11 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  lines.push(cur);
  const t = lines.slice(0, 4).map((l, i) => `<text x="150" y="${330 + i * 34}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="30" fill="#fff">${esc(l)}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.colorA}"/><stop offset="1" stop-color="${m.colorB}"/></linearGradient><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient></defs><rect width="300" height="450" fill="url(#g)"/><circle cx="150" cy="140" r="70" fill="#fff" opacity=".1"/><rect width="300" height="450" fill="url(#f)"/>${t}</svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}')`;
}

export function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; t.setAttribute('role', type === 'err' ? 'alert' : 'status');
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200);
}

const ov = () => $('#overlay');
export function closeOverlay() { ov().hidden = true; ov().innerHTML = ''; }
export function modal(html, { sm = false, closable = true } = {}) {
  const o = ov(); o.innerHTML = `<div class="modal ${sm ? 'sm' : ''}" role="dialog" aria-modal="true">${html}</div>`; o.hidden = false;
  o.onmousedown = (e) => { if (closable && e.target === o) closeOverlay(); };
  o.onkeydown = (e) => { if (closable && e.key === 'Escape') closeOverlay(); };
  const first = o.querySelector('input,button'); first?.focus();
  return o.firstChild;
}
export function confirmBox(title, text, yes = 'Confirm', no = 'Keep it') {
  return new Promise((res) => {
    const m = modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="m-foot"><button class="btn" data-n>${esc(no)}</button><button class="btn primary" data-y>${esc(yes)}</button></div>`, { sm: true });
    m.querySelector('[data-n]').onclick = () => { closeOverlay(); res(false); };
    m.querySelector('[data-y]').onclick = () => { closeOverlay(); res(true); };
    ov().onmousedown = (e) => { if (e.target === ov()) { closeOverlay(); res(false); } };
  });
}
export const loader = (t = 'Loading') => `<div class="loader" role="status"><div class="spin"></div><span>${esc(t)}</span></div>`;
export const empty = (h, p, action = '') => `<div class="empty"><h3>${esc(h)}</h3><p>${esc(p)}</p>${action ? `<p style="margin-top:16px">${action}</p>` : ''}</div>`;

// Demo code only: a pattern derived from the booking ID. It is not a scannable, verifiable QR code.
export function demoCode(text) {
  const N = 25; let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = h || 1;
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  const finder = (x, y) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
  let r = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let on;
    if (finder(x, y)) { const lx = x < 8 ? x : x - (N - 7), ly = y < 8 ? y : y - (N - 7); on = lx >= 0 && lx < 7 && ly >= 0 && ly < 7 && (lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx > 1 && lx < 5 && ly > 1 && ly < 5)); }
    else on = rnd() > 0.52;
    if (on) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="-1 -1 ${N + 2} ${N + 2}" aria-label="Demo ticket code" shape-rendering="crispEdges"><g fill="#000">${r}</g></svg>`;
}
