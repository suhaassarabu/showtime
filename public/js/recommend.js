// Approximate "view score" for the simulated auditorium. Not a scientific measurement.
// Score = 100 minus a penalty for sitting off the centre line and a penalty for
// being far from the ideal row (about 60% of the way back).
const IDEAL = 0.6;
export function viewScore(seat, screen) {
  const row = screen.rows[seat.rowIndex];
  const dx = Math.abs(((seat.number - 0.5) / row.seats - 0.5) * 2); // 0 centre .. 1 edge
  const frac = (seat.rowIndex + 0.5) / screen.rows.length;           // 0 front .. 1 back
  const dz = Math.abs(frac - IDEAL) / IDEAL;
  const score = Math.max(0, Math.round(100 - dx * 38 - dz * 42));
  const parts = [];
  parts.push(dx < 0.2 ? 'near the centre line' : dx < 0.55 ? 'slightly off-centre' : 'towards the side');
  parts.push(frac < 0.3 ? 'close to the screen' : frac < 0.75 ? 'in the middle rows' : 'at the back');
  return { score, text: parts.join(', ') };
}

// Groups of n adjacent available seats in one row (not across an aisle).
function groups(seats, screen, n) {
  const out = [];
  screen.rows.forEach((row, ri) => {
    const rs = seats.filter((s) => s.rowIndex === ri).sort((a, b) => a.number - b.number);
    for (let i = 0; i + n <= rs.length; i++) {
      const g = rs.slice(i, i + n);
      if (g.some((s) => s.status !== 'available')) continue;
      if (g.some((s, k) => k && s.number !== g[k - 1].number + 1)) continue;
      if (g.some((s, k) => k && screen.aisleAfter.includes(g[k - 1].number))) continue;
      out.push(g);
    }
  });
  return out;
}
function rate(g, screen) {
  const v = g.map((s) => viewScore(s, screen));
  return { seats: g, score: Math.round(v.reduce((a, x) => a + x.score, 0) / g.length), text: v[0].text, price: g.reduce((a, s) => a + s.price, 0) };
}

export function recommend(kind, seats, screen, count) {
  const n = kind === 'pair' ? 2 : count;
  let list = groups(seats, screen, n).map((g) => rate(g, screen));
  if (kind === 'premium') list = list.filter((r) => r.seats.every((s) => s.category !== 'standard'));
  if (!list.length) return null;
  let best;
  if (kind === 'budget') {
    const ok = list.filter((r) => r.score >= 60);
    const pool = ok.length ? ok : list;
    best = pool.sort((a, b) => a.price - b.price || b.score - a.score)[0];
  } else best = list.sort((a, b) => b.score - a.score)[0];
  const label = { best: 'Best View', pair: 'Best Pair', budget: 'Budget Pick', premium: 'Premium Pick' }[kind];
  const ids = best.seats.map((s) => s.id).join(', ');
  const why = kind === 'budget' ? `Lowest price among seats with a good view score. ${cap(best.text)}.` : `${cap(best.text)}.`;
  return { kind, label, ids: best.seats.map((s) => s.id), score: best.score, price: best.price, reason: `${ids}: ${why}` };
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
