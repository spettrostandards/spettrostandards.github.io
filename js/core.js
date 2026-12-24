// Motore di Spettro: tempi, standard, medie, obiettivi, ricerca, importazione, codice amico.
// Nessun accesso alla pagina qui dentro: si prova con Node (test/core.test.mjs).
import { TRACKS, STD, COUNTS } from './data.js?v=22a1184d';

/* ---------- livelli ---------- */

// c = colore; i vicini restano distinguibili anche con daltonismo (scarto OKLab >= 13)
export const TIERS = [
  { id: 'god', n: 'God', it: 'dio', c: '#FFFFFF' },
  { id: 'myth', n: 'Myth', it: 'mito', c: '#FF7BFD' },
  { id: 'legend', n: 'Legend', it: 'leggenda', c: '#FF3B3B' },
  { id: 'king', n: 'King', it: 're', c: '#FF9B5A' },
  { id: 'hero', n: 'Hero', it: 'eroe', c: '#F7E602' },
  { id: 'expert', n: 'Expert', it: 'esperto', c: '#1DB50E' },
  { id: 'intermediate', n: 'Intermediate', it: 'intermedio', c: '#1EF7E5' },
  { id: 'apprentice', n: 'Apprentice', it: 'apprendista', c: '#19AFFE' },
  { id: 'beginner', n: 'Beginner', it: 'principiante', c: '#8068FF' },
  { id: 'newbie', n: 'Newbie', it: 'novizio', c: '#7A828E' },
];

// 34 livelli: 0 = God, 1..32 = Myth A ... Beginner D, 33 = Newbie. L'indice e' anche il punteggio.
export const LEVELS = [];
TIERS.forEach((t, ti) => {
  if (ti === 0) LEVELS.push({ i: 0, t: 0, s: '', name: 'God', code: 'GD' });
  else if (ti === 9) LEVELS.push({ i: 33, t: 9, s: '', name: 'Newbie', code: 'NW' });
  else 'ABCD'.split('').forEach((s) => LEVELS.push({ i: LEVELS.length, t: ti, s, name: `${t.n} ${s}`, code: t.n[0] + s }));
});
export const NEWBIE = 33;

export const CUPS = [
  { id: 'fungo', it: 'Trofeo Fungo', en: 'Mushroom Cup' }, { id: 'fiore', it: 'Trofeo Fiore', en: 'Flower Cup' },
  { id: 'stella', it: 'Trofeo Stella', en: 'Star Cup' }, { id: 'speciale', it: 'Trofeo Speciale', en: 'Special Cup' },
  { id: 'guscio', it: 'Trofeo Guscio', en: 'Shell Cup' }, { id: 'banana', it: 'Trofeo Banana', en: 'Banana Cup' },
  { id: 'foglia', it: 'Trofeo Foglia', en: 'Leaf Cup' }, { id: 'fulmine', it: 'Trofeo Fulmine', en: 'Lightning Cup' },
];

export const CATS = [
  { id: 0, n: 'No-Shortcut', short: 'NSC', d: 'The main category. No wallclips, no driving out of bounds, no respawning to cut the track.' },
  { id: 1, n: 'Shortcut', short: 'SC', d: 'Everything is allowed, except laps that skip a key checkpoint.' },
  { id: 2, n: 'Unrestricted', short: 'UNR', d: 'Anything goes, even glitches that count a lap after skipping part of it.' },
];

export const KINDS = [{ id: 'c', n: 'Course', long: 'Course (3 laps)' }, { id: 'l', n: 'Lap', long: 'Best lap' }];

export const trackById = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
TRACKS.forEach((t, i) => { t.i = i; });

export const stdKey = (id, cat, kind) => {
  for (let c = cat; c >= 0; c--) if (STD[`${id}-${c}${kind}`]) return `${id}-${c}${kind}`;
  return null;
};
export const cutsFor = (id, cat, kind) => STD[stdKey(id, cat, kind)];

/** Indice del livello di un tempo: il primo la cui soglia non e' superata. */
export function levelOf(cuts, ms) {
  let lo = 0, hi = cuts.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ms <= cuts[m]) hi = m; else lo = m + 1; }
  return lo;
}

/* ---------- tempi ---------- */

/** Legge un tempo scritto in quasi qualunque modo: 1:12.345, 1'12"345, 1.12.345, 112345, 28,345. */
export function parseTime(input) {
  if (input == null) return null;
  const s = String(input).trim().replace(/[’‘`´]/g, "'").replace(/[“”″]/g, '"').replace(/''/g, '"');
  if (!s || /[^\d\s:.,'"]/.test(s)) return null;
  const g = s.split(/[^\d]+/).filter(Boolean);
  if (!g.length || g.length > 3) return null;
  const frac = (x) => (x.length > 3 ? null : Number(x.padEnd(3, '0')));
  let m = 0, sec, f;
  if (g.length === 1) {
    const d = g[0];
    if (d.length < 4 || d.length > 7) return null;
    f = Number(d.slice(-3)); sec = Number(d.slice(-5, -3)); m = Number(d.slice(0, -5) || 0);
  } else if (g.length === 2) {
    const sep = s.match(/[^\d\s]+|\s+/)[0];
    if (/[:']/.test(sep)) {
      m = Number(g[0]);
      if (g[1].length === 5) { sec = Number(g[1].slice(0, 2)); f = Number(g[1].slice(2)); } else { sec = Number(g[1]); f = 0; }
    } else { sec = Number(g[0]); f = frac(g[1]); }
  } else { m = Number(g[0]); sec = Number(g[1]); f = frac(g[2]); }
  if (f == null || sec > 59 || m > 9) return null;
  const ms = m * 60000 + sec * 1000 + f;
  return ms > 0 ? ms : null;
}

const digitsOf = (s) => String(s).replace(/\D/g, '');
const layout = (d) => (d.length < 4 ? d : d.length < 6 ? `${d.slice(0, -3)}.${d.slice(-3)}` : `${d.slice(0, -5)}:${d.slice(-5, -3)}.${d.slice(-3)}`);
/** Che cosa mostrare mentre si scrive un tempo. Con le sole cifre i due punti e il punto si mettono da soli:
    112345 diventa 1:12.345. Se qualcuno scrive i separatori a mano (hand) li rispetta e completa il resto.
    raw = il campo dopo il tasto, prev = il campo prima del tasto. */
export function typeTime(raw, prev = '', hand = false) {
  const s = String(raw).replace(/^\D+/, ''), d = digitsOf(s), pd = digitsOf(prev);
  if (!d) return { v: '', hand: false };
  if (!hand && /\d\D/.test(s)) hand = (d === pd && String(raw).length > prev.length) || d.length - pd.length > 1;
  const [, a, s1, b, s2, c] = s.match(/^(\d+)(\D*)(\d*)(\D*)(\d*)/);
  if (hand && s1) {
    if (s2) return { v: `${a}:${b.slice(0, 2)}.${c.slice(0, 3)}`, hand };
    // nessun tempo del gioco dura da 1 a 3 secondi: 1, 2 o 3 seguiti da un separatore sono minuti, anche con la virgola
    if (/[:']/.test(s1) || b.length > 3 || /^[123]$/.test(a)) return { v: b.length > 2 ? `${a}:${b.slice(0, 2)}.${b.slice(2, 5)}` : `${a}:${b}`, hand };
    return { v: `${a}.${b.slice(0, 3)}`, hand };
  }
  let x = d;
  while (x.length > 6 && x[0] === '0') x = x.slice(1);
  return { v: x.length > 6 ? (pd.length === 6 ? prev : layout(x.slice(0, 6))) : layout(x), hand: false };
}

export function fmt(ms, { min = false } = {}) {
  if (ms == null) return '–';
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), f = String(ms % 1000).padStart(3, '0');
  if (ms >= 3600000) return `${Math.floor(ms / 3600000)}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}.${f}`;
  return m || min ? `${m}:${String(s).padStart(2, '0')}.${f}` : `${s}.${f}`;
}
/** Distacco con segno: +0.512 oppure −1:02.000 */
export function fmtGap(ms, sign = true) {
  const a = Math.abs(ms), t = a >= 60000 ? fmt(a) : (a / 1000).toFixed(3);
  return sign ? (ms > 0 ? '+' : ms < 0 ? '−' : '±') + t : t;
}

/** Il tempo e' credibile per quella pista e quel tipo? Serve a fermare gli errori di battitura. */
export function plausible(id, cat, kind, ms) {
  const cuts = cutsFor(id, cat, kind);
  const t = trackById[id];
  const floor = kind === 'c' ? (t.wr[cat] || t.wr[2] && cat === 1 && t.wr[2] || t.wr[0])[0] * 0.97 : cat ? 3000 : cuts[0] * 0.9;
  if (ms < floor) return 'fast';
  if (ms > cuts[32] * 2.2) return 'slow';
  return 'ok';
}

/* ---------- posizione sullo spettro ---------- */

const Z0 = 0.055, ZW = 0.1075; // zona Newbie, larghezza di ognuna delle 8 fasce; God prende il resto
/** Posizione 0..1 di un tempo: ogni fascia occupa lo stesso spazio, dentro la fascia conta il tempo. */
export function pos(cuts, ms, wrMs) {
  if (ms > cuts[32]) return Math.max(0.006, Z0 * (1 - Math.min(1, (ms - cuts[32]) / (cuts[32] * 0.25))));
  if (ms <= cuts[0]) {
    const w = wrMs && wrMs < cuts[0] ? wrMs : cuts[0] * 0.985;
    return Z0 + ZW * 8 + (1 - Z0 - ZW * 8) * Math.min(1, 0.08 + 0.72 * (cuts[0] - ms) / (cuts[0] - w));
  }
  const lv = levelOf(cuts, ms), tier = LEVELS[lv].t; // 1..8
  const slow = cuts[tier * 4], fast = cuts[(tier - 1) * 4];
  return Z0 + ZW * (8 - tier) + ZW * (slow - ms) / (slow - fast);
}
export const posOfCut = (cuts, i) => (i === 0 ? Z0 + ZW * 8 : pos(cuts, cuts[i]));
/** Posizione di un livello (anche medio, con la virgola) su una scala a passi uguali. */
export const posOfLevel = (x) => {
  if (x >= 33) return Z0 * 0.5;
  if (x >= 32) return Z0 * 0.5 + (33 - x) * Z0 * 0.5;
  const full = Z0 + ZW * 8;
  return full - (x / 32) * (full - Z0) + (x < 0.5 ? (0.5 - x) * (1 - full) : 0);
};
export const ZONES = { z0: Z0, zw: ZW };

/* ---------- stato del giocatore ---------- */

export const emptyState = () => ({ v: 1, profile: {}, tracks: {}, ghosts: {}, goals: [], rivals: [], friends: [], sessions: [] });

export const slot = (cat, kind) => `${cat}${kind}`;

/** Miglior record valido per una categoria: un tempo Normale vale anche in Illimitata. */
export function getPB(state, id, cat, kind) {
  const pb = state.tracks[id]?.pb;
  if (!pb) return null;
  let best = null, decl = null;
  for (let c = 0; c <= cat; c++) {
    const r = pb[slot(c, kind)];
    if (!r) continue;
    if (r.ms != null) { if (!best || r.ms < best.ms) best = { ...r, cat: c }; } else if (r.lv != null && (!decl || r.lv < decl.lv)) decl = { ...r, cat: c };
  }
  if (best) {
    const lv = levelOf(cutsFor(id, cat, kind), best.ms);
    return decl && decl.lv < lv && decl.cat === cat ? { ...decl, decl: true } : { ...best, lv };
  }
  return decl ? { ...decl, decl: true } : null;
}

export const RECORDS = TRACKS.flatMap((t) => [{ id: t.id, kind: 'c' }, { id: t.id, kind: 'l' }]);

export function summary(state, cat = 0) {
  const byLevel = Array(34).fill(0), rows = [];
  let n = 0, sum = 0, sumC = 0, sumL = 0, total = 0, totalN = 0;
  for (const { id, kind } of RECORDS) {
    const pb = getPB(state, id, cat, kind), lv = pb ? pb.lv : NEWBIE;
    if (pb) n++;
    byLevel[lv]++;
    sum += lv; if (kind === 'c') sumC += lv; else sumL += lv;
    if (kind === 'c' && pb?.ms != null) { total += pb.ms; totalN++; }
    rows.push({ id, kind, pb, lv, has: !!pb });
  }
  const byTier = TIERS.map((_, t) => byLevel.reduce((a, c, i) => a + (LEVELS[i].t === t ? c : 0), 0));
  const upTo = []; byLevel.reduce((a, c, i) => (upTo[i] = a + c), 0);
  const mean = (which) => { const r = which === 'b' ? rows : rows.filter((x) => x.kind === which), h = r.filter((x) => x.has), add = (l) => l.reduce((a, x) => a + x.lv, 0); return { avg: add(r) / r.length, n: h.length, of: r.length, has: h.length ? add(h) / h.length : null }; };
  return { n, missing: 64 - n, avg: sum / 64, avgC: sumC / 32, avgL: sumL / 32, byLevel, byTier, upTo, total, totalN, rows,
    // la media si puo' guardare su tutto (b), solo sulle gare (c) o solo sui giri (l)
    by: { b: mean('b'), c: mean('c'), l: mean('l') },
    // media sui soli tempi inseriti: piu' utile a chi ha appena iniziato
    avgHas: n ? rows.reduce((a, r) => a + (r.has ? r.lv : 0), 0) / n : null };
}
export const levelName = (x) => LEVELS[Math.max(0, Math.min(33, Math.round(x)))];

/* ---------- rarita' e posizione stimata ---------- */

export function rarity(key, lv) {
  const c = COUNTS[key];
  if (lv >= NEWBIE) return { n: c[0], of: c[0], pct: 100 };
  return { n: c[lv + 1], of: c[0], pct: (100 * c[lv + 1]) / c[0] };
}
/** Posizione indicativa tra i giocatori dell'archivio, interpolata tra due soglie. */
export function estimateRank(id, cat, kind, ms) {
  const key = stdKey(id, cat, kind), cuts = STD[key], c = COUNTS[key], lv = levelOf(cuts, ms);
  if (lv >= NEWBIE) return { rank: c[33] + 1, of: c[0], tail: true };
  const slowN = c[lv + 1], fastN = lv ? c[lv] : 0, slow = cuts[lv], fast = lv ? cuts[lv - 1] : cuts[0] * 0.985;
  const f = Math.max(0, Math.min(1, (ms - fast) / (slow - fast)));
  return { rank: Math.max(1, Math.round(fastN + f * (slowN - fastN)) || 1), of: c[0] };
}

/* ---------- obiettivi ---------- */

export function nextTarget(cuts, ms) {
  const lv = levelOf(cuts, ms);
  if (lv === 0) return null;
  return { lv: lv - 1, cut: cuts[lv - 1], gap: ms - cuts[lv - 1], pct: (100 * (ms - cuts[lv - 1])) / ms };
}
/** Il primo livello della fascia sopra (es. da Hero B a King D). */
export function nextTier(cuts, ms) {
  const lv = levelOf(cuts, ms), t = LEVELS[lv].t;
  if (t === 0) return null;
  const target = t === 9 ? 32 : (t - 1) * 4;
  return { lv: target, cut: cuts[target], gap: ms - cuts[target], pct: (100 * (ms - cuts[target])) / ms };
}

export function suggestions(state, cat = 0, mode = 'near') {
  const out = [];
  for (const { id, kind } of RECORDS) {
    const pb = getPB(state, id, cat, kind);
    if (!pb || pb.ms == null) continue;
    const cuts = cutsFor(id, cat, kind), n = (mode === 'tier' ? nextTier : nextTarget)(cuts, pb.ms);
    if (n) out.push({ id, kind, ms: pb.ms, from: pb.lv, ...n });
  }
  return out.sort((a, b) => a.pct - b.pct || a.gap - b.gap);
}
export const missing = (state, cat = 0) => RECORDS.filter((r) => !getPB(state, r.id, cat, r.kind));

/** Piano per portare la media a un certo valore. La fatica di ogni gradino viene dall'archivio:
    quanti di quelli che stanno a un livello arrivano anche al successivo. Sceglie sempre il gradino piu' leggero. */
export function plan(state, cat, targetAvg) {
  const cur = RECORDS.map(({ id, kind }) => {
    const pb = getPB(state, id, cat, kind), cuts = cutsFor(id, cat, kind), lv = pb ? pb.lv : NEWBIE;
    const span = pb?.ms != null && lv > 0 && lv < 33 ? cuts[lv] - cuts[lv - 1] : 0;
    return { id, kind, cuts, n: COUNTS[stdKey(id, cat, kind)], start: pb?.ms ?? null, from: lv, lv, part: span ? Math.max(0.05, (pb.ms - cuts[lv - 1]) / span) : 1 };
  });
  const cost = (r) => Math.log(((r.lv === NEWBIE ? r.n[0] : r.n[r.lv + 1]) + 1) / (r.n[r.lv] + 1)) * (r.lv === r.from ? r.part : 1) + 0.004;
  let sum = cur.reduce((a, r) => a + r.lv, 0);
  const goal = targetAvg * 64;
  while (sum > goal + 1e-9) {
    let best = null, bc = Infinity;
    for (const r of cur) if (r.lv) { const c = cost(r); if (c < bc) { bc = c; best = r; } }
    if (!best) break;
    best.lv--; sum--;
  }
  const steps = cur.filter((r) => r.lv < r.from).map((r) => ({ id: r.id, kind: r.kind, from: r.from, to: r.lv, cut: r.cuts[r.lv], ms: r.start, gap: r.start == null ? null : r.start - r.cuts[r.lv], pct: r.start == null ? null : (100 * (r.start - r.cuts[r.lv])) / r.start }));
  steps.sort((a, b) => (a.pct ?? 99) - (b.pct ?? 99));
  return { steps, reached: sum / 64, ok: sum <= goal + 1e-9 };
}

/* ---------- storico ---------- */

export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };

export function allHistory(state) {
  const out = [];
  for (const [id, t] of Object.entries(state.tracks)) if (trackById[id]) for (const h of t.h || []) out.push({ id, ...h });
  return out.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.t || 0) - (a.t || 0)));
}
/** Andamento della media nel tempo, ricostruito dallo storico. */
export function trend(state, cat = 0) {
  const h = allHistory(state).filter((x) => Number(x.k[0]) <= cat).reverse();
  const best = {}, pts = [];
  for (const e of h) {
    const kind = e.k[1], kk = e.id + kind, cuts = cutsFor(e.id, cat, kind);
    if (best[kk] == null || e.ms < best[kk].ms) best[kk] = { ms: e.ms, lv: levelOf(cuts, e.ms) };
    const sum = Object.values(best).reduce((a, r) => a + r.lv, 0), n = Object.keys(best).length;
    const p = { d: e.d, avg: (sum + (64 - n) * NEWBIE) / 64, n };
    if (pts.length && pts[pts.length - 1].d === e.d) pts[pts.length - 1] = p; else pts.push(p);
  }
  return pts;
}

/** Applica un tempo. Restituisce il nuovo stato della pista e che cosa e' successo. */
export function applyTime(track, cat, kind, rec, now = Date.now()) {
  const k = slot(cat, kind), t = { pb: { ...(track?.pb || {}) }, h: [...(track?.h || [])], note: track?.note || '' };
  const old = t.pb[k];
  if (!rec) { delete t.pb[k]; t.h = t.h.filter((x) => x.k !== k); return { track: t, what: old ? 'removed' : 'none', old }; }
  if (rec.lv != null && rec.ms == null) { t.pb[k] = { lv: rec.lv, d: rec.d }; return { track: t, what: 'declared', old }; }
  const { ms, ...meta } = rec, d = rec.d || dayOf(new Date(now));
  const same = old?.ms === ms;
  const better = old?.ms == null || ms < old.ms;
  t.pb[k] = { ...(same || !better ? { ...old, lv: undefined } : keepGear(old)), ...clean(meta), ms, d: same && !rec.d ? old.d : d };
  delete t.pb[k].lv;
  if (same) { t.h = t.h.map((x) => (x.k === k && x.ms === ms ? { ...x, d: t.pb[k].d } : x)); return { track: t, what: 'edited', old }; }
  // un tempo piu' lento del PB e' una correzione: via dallo storico quelli piu' veloci
  if (!better) t.h = t.h.filter((x) => x.k !== k || x.ms > ms);
  t.h.push({ k, ms, d, t: now });
  if (t.h.length > 600) t.h = t.h.slice(-600);
  return { track: t, what: better ? (old?.ms == null ? 'first' : 'improved') : 'corrected', old };
}
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null));
const keepGear = (o) => clean({ ch: o?.ch, ve: o?.ve });

/** Fonde due piste: PB migliore, unione degli storici, nota piu' lunga. */
export function mergeTrack(a, b) {
  if (!a) return b; if (!b) return a;
  const pb = { ...a.pb };
  for (const [k, r] of Object.entries(b.pb || {})) {
    const o = pb[k];
    if (!o || (r.ms != null && (o.ms == null || r.ms < o.ms)) || (r.ms == null && o.ms == null && r.lv < o.lv)) pb[k] = r;
  }
  const seen = new Set(), h = [];
  for (const e of [...(a.h || []), ...(b.h || [])]) { const s = `${e.k}|${e.ms}|${e.d}`; if (!seen.has(s)) { seen.add(s); h.push(e); } }
  h.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : (x.t || 0) - (y.t || 0)));
  return { pb, h, note: (a.note || '').length >= (b.note || '').length ? a.note || '' : b.note };
}
export function mergeStates(a, b) {
  const out = { ...emptyState(), ...a, profile: { ...b.profile, ...clean(a.profile || {}) }, tracks: { ...a.tracks }, ghosts: { ...a.ghosts } };
  for (const [id, t] of Object.entries(b.tracks || {})) out.tracks[id] = mergeTrack(out.tracks[id], t);
  for (const [id, g] of Object.entries(b.ghosts || {})) out.ghosts[id] = Math.max(out.ghosts[id] || 0, g);
  const by = (l, m) => { const s = new Set((l || []).map((x) => x.id)); return [...(l || []), ...(m || []).filter((x) => !s.has(x.id))]; };
  out.goals = by(a.goals, b.goals); out.rivals = by(a.rivals, b.rivals); out.friends = by(a.friends, b.friends); out.sessions = by(a.sessions, b.sessions);
  return out;
}
/** Nessun tempo e nessuno standard segnato. */
export const isEmpty = (s) => !Object.values(s.tracks).some((t) => Object.keys(t.pb || {}).length);
/** C'e' qualcosa da conservare, anche se non sono tempi. */
export const hasData = (s) => ['profile', 'tracks', 'ghosts', 'goals', 'rivals', 'friends', 'sessions'].some((k) => Object.keys(s[k] || {}).length > 0);

// controller salvati quando il sito era in italiano
const PADS = { 'Wiimote e Nunchuk': 'Wii Remote and Nunchuk', 'Controller GameCube': 'GameCube Controller', Altro: 'Other' };
/** Ripulisce dati arrivati da fuori (file, codice, cloud): tiene solo cio' che ha senso. */
export function sanitize(raw) {
  const s = emptyState(), str = (x, n) => (typeof x === 'string' ? x.slice(0, n) : undefined);
  const day = (x) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : undefined);
  const msOk = (x) => Number.isInteger(x) && x > 1000 && x < 1000000;
  if (!raw || typeof raw !== 'object') return s;
  const p = raw.profile || {};
  s.profile = clean({ nick: str(p.nick, 24), mii: str(p.mii, 10), fc: str(p.fc, 20), pad: PADS[p.pad] || str(p.pad, 40), main: str(p.main, 40), region: ['PAL', 'NTSC'].includes(p.region) ? p.region : undefined, names: p.names === 'it' ? 'it' : undefined, cat: [0, 1, 2].includes(p.cat) ? p.cat : undefined, pub: p.pub === true ? true : undefined, bio: cleanBio(p.bio) || undefined, card: p.card === 1 ? 1 : undefined });
  for (const [id, t] of Object.entries(raw.tracks || {})) {
    if (!trackById[id] || !t || typeof t !== 'object') continue;
    const pb = {}, h = [];
    for (const [k, r] of Object.entries(t.pb || {})) {
      if (!/^[012][cl]$/.test(k) || !r) continue;
      if (msOk(r.ms)) pb[k] = clean({ ms: r.ms, d: day(r.d), v: str(r.v, 300), ch: str(r.ch, 40), ve: str(r.ve, 40), n: str(r.n, 300) });
      else if (Number.isInteger(r.lv) && r.lv >= 0 && r.lv < 33) pb[k] = clean({ lv: r.lv, d: day(r.d) });
    }
    for (const e of Array.isArray(t.h) ? t.h.slice(-600) : []) if (e && /^[012][cl]$/.test(e.k) && msOk(e.ms) && day(e.d)) h.push({ k: e.k, ms: e.ms, d: e.d, t: Number(e.t) || 0 });
    const note = str(t.note, 2000) || '';
    if (Object.keys(pb).length || h.length || note) s.tracks[id] = { pb, h, note };
  }
  // spunte dei ghost di una versione passata: il sito non le mostra piu', ma non le cancella
  for (const [id, g] of Object.entries(raw.ghosts || {})) if (trackById[id] && (g === 1 || g === 2)) s.ghosts[id] = g;
  for (const g of Array.isArray(raw.goals) ? raw.goals.slice(0, 200) : []) if (g && trackById[g.track] && ['c', 'l'].includes(g.kind) && Number.isInteger(g.lv) && g.lv >= 0 && g.lv < 33) s.goals.push({ id: String(g.id).slice(0, 40), track: g.track, kind: g.kind, cat: [0, 1, 2].includes(g.cat) ? g.cat : 0, lv: g.lv, d: day(g.d), done: day(g.done) || null });
  for (const r of Array.isArray(raw.rivals) ? raw.rivals.slice(0, 50) : []) if (r && typeof r.code === 'string' && r.code.length < 4000) s.rivals.push({ id: String(r.id).slice(0, 40), name: str(r.name, 24) || 'Rival', code: r.code, d: day(r.d) });
  for (const f of Array.isArray(raw.friends) ? raw.friends.slice(0, 300) : []) if (f && typeof f.id === 'string' && /^[\w-]{1,128}$/.test(f.id) && !s.friends.some((x) => x.id === f.id)) s.friends.push({ id: f.id, name: str(f.name, 24) || 'Player', d: day(f.d) });
  for (const x of Array.isArray(raw.sessions) ? raw.sessions.slice(-80) : []) if (x && trackById[x.track] && Array.isArray(x.tries)) s.sessions.push({ id: String(x.id).slice(0, 40), track: x.track, cat: [0, 1, 2].includes(x.cat) ? x.cat : 0, kind: x.kind === 'l' ? 'l' : 'c', lv: Number.isInteger(x.lv) ? x.lv : null, d: day(x.d), t0: Number(x.t0) || 0, t1: Number(x.t1) || 0, resets: Number(x.resets) || 0, tries: x.tries.filter(msOk).slice(0, 400) });
  return s;
}

/* ---------- codice amico ---------- */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const toB64 = (b) => { let o = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); o += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '') + (i + 2 < b.length ? B64[n & 63] : ''); } return o; };
const fromB64 = (s) => { const o = []; for (let i = 0; i < s.length; i += 4) { const v = [...s.slice(i, i + 4)].map((c) => B64.indexOf(c)); if (v.some((x) => x < 0) || v.length === 1) return null; const n = (v[0] << 18) | (v[1] << 12) | ((v[2] || 0) << 6) | (v[3] || 0); o.push((n >> 16) & 255); if (v.length > 2) o.push((n >> 8) & 255); if (v.length > 3) o.push(n & 255); } return o; };
const crc = (b) => { let c = 0xffff; for (const x of b) { c ^= x << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c; };
const SLOTS = TRACKS.flatMap((t) => [0, 1, 2].flatMap((c) => ['c', 'l'].map((k) => [t.id, slot(c, k)])));

/** Tutti i PB in una riga di testo da mandare a un amico. */
export function encodeCode(state) {
  const name = [...new TextEncoder().encode((state.profile.nick || '').slice(0, 24))].slice(0, 60);
  const bits = new Uint8Array(24), recs = [];
  SLOTS.forEach(([id, k], i) => {
    const r = state.tracks[id]?.pb?.[k];
    if (!r) return;
    bits[i >> 3] |= 1 << (i & 7);
    const v = r.ms != null ? r.ms : 0x800000 | r.lv;
    recs.push((v >> 16) & 255, (v >> 8) & 255, v & 255);
  });
  const gh = new Uint8Array(8); // una volta qui c'erano i ghost: il posto resta, cosi' i codici vecchi si leggono ancora
  const body = [1, name.length, ...name, ...bits, ...gh, ...recs], c = crc(body);
  return 'SPETTRO-' + toB64([...body, c >> 8, c & 255]);
}
export function decodeCode(text) {
  const m = String(text || '').replace(/\s+/g, '').match(/SPETTRO-([A-Za-z0-9_-]+)/i);
  if (!m) return { error: 'This is not a Spettro code: it has to start with SPETTRO-' };
  const b = fromB64(m[1]);
  if (!b || b.length < 36) return { error: 'The code is incomplete: copy the whole thing again.' };
  const c = (b[b.length - 2] << 8) | b[b.length - 1], body = b.slice(0, -2);
  if (crc(body) !== c) return { error: 'The code is damaged or cut off: copy the whole thing again.' };
  if (body[0] !== 1) return { error: 'This code comes from a newer version of the site.' };
  let p = 2 + body[1];
  const nick = new TextDecoder().decode(new Uint8Array(body.slice(2, p)));
  const bits = body.slice(p, p + 24); p += 32;
  const s = emptyState(); s.profile.nick = nick;
  SLOTS.forEach(([id, k], i) => {
    if (!(bits[i >> 3] & (1 << (i & 7)))) return;
    const v = (body[p] << 16) | (body[p + 1] << 8) | body[p + 2]; p += 3;
    ((s.tracks[id] ||= { pb: {}, h: [], note: '' }).pb)[k] = v & 0x800000 ? { lv: v & 63 } : { ms: v };
  });
  return { state: sanitize(s) };
}

/* ---------- profilo pubblico: nome utente, bio e tempi in una riga ---------- */

const NAME_OK = /^[\p{L}\p{N}_.-]+$/u, RESERVED = ['admin', 'administrator', 'moderator', 'spettro', 'nintendo', 'support'];
/** Come si confrontano e si cercano i nomi: senza differenza tra maiuscole e minuscole. */
export const userKey = (s) => String(s ?? '').normalize('NFC').trim().toLowerCase();
/** Vuoto se il nome utente va bene, altrimenti che cosa non va. */
export function nameError(s) {
  const n = String(s ?? '').normalize('NFC').trim(), len = [...n].length;
  if (len && !NAME_OK.test(n)) return /\s/.test(n) ? 'No spaces: use a dot, a dash or an underscore' : 'Only letters, numbers, dots, dashes and underscores';
  if (len < 3) return 'At least 3 characters';
  if (len > 20) return 'At most 20 characters';
  if (!/[\p{L}\p{N}]/u.test(n)) return 'Use at least one letter or number';
  if (RESERVED.includes(userKey(n))) return 'This name is not available';
  return '';
}
/** Il nome utente piu' vicino a un testo libero, da proporre. */
export const nameFrom = (s) => [...String(s ?? '').normalize('NFC').trim().replace(/\s+/g, '_')].filter((c) => NAME_OK.test(c)).slice(0, 20).join('');
export const BIO_MAX = 160;
/** Bio su una riga, senza caratteri invisibili che cambiano verso o nascondono il testo, ne' accenti impilati che escono dalla riga. */
export const cleanBio = (s) => (typeof s === 'string' ? [...s.slice(0, 2000).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, BIO_MAX).join('').trim() : '');

/** Il codice amico piu' la bio, dopo un punto: chi legge solo il codice la ignora. */
export function encodeCard(state) {
  const bio = cleanBio(state.profile.bio);
  return encodeCode(state) + (bio ? '.' + toB64([...new TextEncoder().encode(JSON.stringify({ b: bio }))]) : '');
}
export function decodeCard(text) {
  const d = decodeCode(text); if (d.error) return d;
  const m = String(text).match(/\.([A-Za-z0-9_-]{4,1600})$/); let x = null;
  if (m) { try { x = JSON.parse(new TextDecoder().decode(new Uint8Array(fromB64(m[1]) || []))); } catch { /* bio rovinata: resta vuota */ } }
  return { state: d.state, bio: cleanBio(x?.b) };
}

/* ---------- giocatori virtuali per i confronti ---------- */

const virtual = (nick, f) => {
  const s = emptyState(); s.profile.nick = nick;
  for (const t of TRACKS) { const pb = {}; for (const k of ['c', 'l']) { const ms = f(t, k); if (ms) pb[slot(0, k)] = { ms }; } s.tracks[t.id] = { pb, h: [], note: '' }; }
  return s;
};
export const virtualPlayers = {
  wr: () => virtual('World records', (t, k) => (k === 'c' ? t.wr[0][0] : null)),
  livello: (lv) => virtual(`All ${LEVELS[lv].name}`, (t, k) => STD[`${t.id}-0${k}`][lv]),
  /** Giocatore inventato, sempre uguale: serve solo a far vedere il sito pieno. */
  esempio: () => {
    let r = 20261224; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    return virtual('Sample player', (t, k) => {
      const cuts = STD[`${t.id}-0${k}`], lv = Math.max(1, Math.min(31, Math.round(15 + (t.cup - 3.5) * 0.7 + (rnd() - 0.5) * 11 - (k === 'l' ? 1 : 0))));
      return Math.round(cuts[lv] - (cuts[lv] - cuts[lv - 1]) * rnd() * 0.9);
    });
  },
};

/* ---------- nomi e ricerca ---------- */

export const trackName = (t, lang = 'en') => (t.con ? t.con + ' ' : '') + t[lang];
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9.,:" ]+/g, ' ').replace(/\s+/g, ' ').trim();

// soprannomi usati da chi gioca, oltre a sigle e nomi ufficiali
const ALIAS = { dks: ['dksc', 'dk summit', 'snowboard', 'dk snowboard cross'], rmc3: ['smc3', 'mc3'], rbc3: ['bc3', 'gba bc3'], rbc: ['n64 bc', 'bc64'], rmc: ['gcn mc'], rds: ['delfino'], rdkm: ['dkm', 'dk mountain'], rdkjp: ['dkjp', 'jungle parkway'], rgv2: ['gv2', 'ghost valley'], rws: ['ws', 'waluigi'], rdh: ['dh', 'desert hills'], rpg: ['pg', 'peach gardens'], rpb: ['pb peach', 'peach beach'], ryf: ['yf', 'yoshi falls'], rmr: ['mario raceway'], rsl: ['sl', 'sherbet'], rsgb: ['sgb', 'shy guy'], rr: ['rainbow', 'arcobaleno'], bc: ['bowser', 'bowser castle'], cm: ['coconut', 'cocco'], wgm: ['gold mine', 'miniera'], gv: ['volcano', 'vulcano', 'grumble'], mt: ['maple', 'aceri'], kc: ['koopa cape'], ddr: ['ruins', 'rovine'], mh: ['highway', 'autostrada'], tf: ['factory', 'fabbrica'], mg: ['gorge', 'gola'], mmm: ['moo moo', 'prateria'], lc: ['luigi'], dc: ['daisy'], mc: ['mario circuit', 'circuito di mario'] };
const TRACK_TERMS = TRACKS.map((t) => ({ t, terms: [t.a, t.en, t.it, trackName(t, 'en'), trackName(t, 'it'), ...(ALIAS[t.id] || [])].map(norm) }));

/** Trova la pista citata in un testo. Restituisce anche il testo senza il nome. */
export function findTrack(text) {
  const q = ` ${norm(text)} `;
  let best = null;
  for (const { t, terms } of TRACK_TERMS) for (const w of terms) {
    const at = q.indexOf(` ${w} `);
    if (at >= 0 && (!best || w.length > best.w.length)) best = { t, w, rest: (q.slice(0, at) + ' ' + q.slice(at + w.length + 2)).trim() };
  }
  return best;
}
const TIER_WORDS = TIERS.flatMap((t, i) => [[t.id, i], [t.it, i], [norm(t.n), i]]);
const PLURAL = { gods: 0, myths: 1, legends: 2, kings: 3, heroes: 4, experts: 5, intermediates: 6, apprentices: 7, beginners: 8, newbies: 9, miti: 1, leggende: 2, eroi: 4, esperti: 5, intermedi: 6, apprendisti: 7, principianti: 8, novizi: 9, int: 6, app: 7, beg: 8, exp: 5, leg: 2 };

export function findLevel(text) {
  const w = norm(text).split(' ');
  for (let i = 0; i < w.length; i++) {
    const hit = TIER_WORDS.find(([x]) => x === w[i]) || (w[i] in PLURAL ? [w[i], PLURAL[w[i]]] : null);
    if (!hit) continue;
    const t = hit[1], s = 'abcd'.indexOf(w[i + 1] && w[i + 1].length === 1 ? w[i + 1] : '-');
    if (t === 0) return { tier: 0, lv: 0, used: [w[i]] };
    if (t === 9) return { tier: 9, lv: 33, used: [w[i]] };
    return { tier: t, lv: s >= 0 ? 1 + (t - 1) * 4 + s : null, used: s >= 0 ? [w[i], w[i + 1]] : [w[i]] };
  }
  return null;
}

export const PAGES = [
  // titolo e parole che portano alla pagina; le italiane in fondo non si vedono, ma chi le scrive trova lo stesso
  ['dashboard', 'Dashboard', 'home start summary average spectrogram plancia'], ['standards', 'Standards', 'cutoffs times table levels tiers list soglie'],
  ['tracks', 'Tracks', 'courses circuits cups list piste'], ['pb', 'My PBs', 'personal best records times enter mine tempi'],
  ['checklist', 'Checklist', 'ticks done to do completion spunte'],
  ['goals', 'Goals', 'next targets plan challenge obiettivi'], ['calculator', 'Calculator', 'pace laps splits convert time average calcolatore'],
  ['training', 'Training', 'session attempts practice consistency allenamento'], ['stats', 'Statistics', 'charts distribution trend weak strong points statistiche'],
  ['history', 'History', 'log diary dates past storico'], ['trophies', 'Trophies', 'medals achievements trofei'],
  ['friends', 'Friends', 'players users people search add find username profile leaderboard ranking amici utenti giocatori classifica'], ['rivals', 'Rivals', 'compare code challenge versus gap rivali'], ['card', 'Player card', 'image share picture carta'],
  ['coach', 'Coach', 'advice ai claude help'], ['import', 'Import and export', 'csv photo backup paste file json importa'],
  ['guide', 'Guide', 'help how it works explanation categories sources faq guida'], ['profile', 'Profile', 'account google name username bio public mii friend code settings profilo'],
];

/** Ricerca unica: piste, soglie, tempi da valutare, livelli, pagine. */
export function search(q, state, { cat = 0, lang = 'en', pages = PAGES } = {}) {
  const raw = String(q || '').trim(), n = norm(raw), out = [];
  if (!n) return out;
  const tk = findTrack(raw);
  let rest = tk ? tk.rest : n;
  const lv = findLevel(rest);
  if (lv) for (const u of lv.used) rest = (' ' + rest + ' ').replace(` ${u} `, ' ').trim();
  const kind = /\b(giro|lap|flap)\b/.test(rest) ? 'l' : /\b(course|race|total|3lap|gara|corsa)\b/.test(rest) ? 'c' : null;
  let time = null;
  for (const tok of rest.split(' ')) if (/\d/.test(tok)) { time = parseTime(tok); if (time) break; }
  const nm = (t) => trackName(t, lang);
  if (tk && time) {
    for (const k of kind ? [kind] : ['c', 'l']) {
      const cuts = cutsFor(tk.t.id, cat, k), p = plausible(tk.t.id, cat, k, time);
      if (p === 'fast' || (p === 'slow' && !kind) || (!kind && k === 'l' && time > cuts[32] * 1.5)) continue;
      const l = levelOf(cuts, time);
      out.push({ type: 'eval', id: tk.t.id, kind: k, ms: time, lv: l, title: `${fmt(time)} is ${LEVELS[l].name}`, sub: `${nm(tk.t)}, ${k === 'c' ? 'course' : 'lap'}`, go: `track-${tk.t.id}` });
    }
  }
  if (tk && lv && lv.lv !== 33) {
    const list = lv.lv != null ? [lv.lv] : [0, 1, 2, 3].map((s) => 1 + (lv.tier - 1) * 4 + s);
    for (const l of list) for (const k of kind ? [kind] : ['c', 'l']) {
      const c = cutsFor(tk.t.id, cat, k)[l], pb = getPB(state, tk.t.id, cat, k);
      out.push({ type: 'cut', id: tk.t.id, kind: k, lv: l, ms: c, title: `${LEVELS[l].name}: ${fmt(c)}`, sub: `${nm(tk.t)}, ${k === 'c' ? 'course' : 'lap'}`, done: pb ? pb.lv <= l : false, go: `track-${tk.t.id}` });
    }
  }
  if (tk && !out.length) {
    out.push({ type: 'track', id: tk.t.id, title: nm(tk.t), sub: `${tk.t.a} · ${CUPS[tk.t.cup].en}`, go: `track-${tk.t.id}` });
  }
  if (!tk && lv) {
    const list = lv.lv != null ? [lv.lv] : [0, 1, 2, 3].map((s) => 1 + (lv.tier - 1) * 4 + s);
    const sm = summary(state, cat);
    for (const l of list) if (l < 33) out.push({ type: 'level', lv: l, title: `${LEVELS[l].name} standard`, sub: `Cutoffs for all 32 tracks · ${sm.upTo[l]} of 64 done`, go: `standards-${LEVELS[l].code.toLowerCase()}` });
  }
  // corrispondenze parziali: nomi di piste e pagine
  const words = n.split(' ').filter(Boolean), seen = new Set(out.filter((o) => o.id).map((o) => o.id));
  if (!lv || tk) for (const { t, terms } of TRACK_TERMS) {
    if (seen.has(t.id) || (tk && tk.t.id === t.id)) continue;
    const hay = terms.join(' ');
    if (words.every((w) => w.length > 1 && (' ' + hay).includes(' ' + w))) out.push({ type: 'track', id: t.id, title: nm(t), sub: `${t.a} · ${CUPS[t.cup].en}`, go: `track-${t.id}` });
  }
  CUPS.forEach((c, i) => { if (words.every((w) => w.length > 2 && norm(c.it + ' ' + c.en).includes(w))) for (const t of TRACKS) if (t.cup === i && !seen.has(t.id)) out.push({ type: 'track', id: t.id, title: nm(t), sub: `${t.a} · ${c.en}`, go: `track-${t.id}` }); });
  for (const [id, title, kw] of pages) if (words.every((w) => w.length > 2 && (' ' + norm(title + ' ' + kw)).includes(' ' + w))) out.push({ type: 'page', title, sub: 'Page', go: id });
  return out.slice(0, 24);
}

/* ---------- importazione ---------- */

const TIME_RE = /(?<![\d:.'"])(?:\d{1,2}\s*[:']\s*)?\d{1,2}\s*[."',:]\s*\d{3}(?!\d)/g;

/** Legge un elenco incollato: righe con pista e tempi, tabelle CSV, copia di un profilo del Players' Page. */
export function parseBulk(text, cat = 0) {
  const found = [], bad = [];
  let last = null;
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const src = line.replace(/[’‘`´]/g, "'").replace(/[“”″]/g, '"');
    const times = (src.match(TIME_RE) || []).map((x) => parseTime(x.replace(/\s+/g, ''))).filter(Boolean);
    const tk = findTrack(src.replace(TIME_RE, ' ').replace(/[;,|/\t]+/g, ' '));
    if (tk) last = tk.t;
    if (!times.length) { if (!tk && /\d/.test(line)) bad.push(line.trim()); continue; }
    if (!last) { bad.push(line.trim()); continue; }
    const c = /\b(unrestricted|unres|illimitata|glitch|ultra)\b/i.test(src) ? 2 : /\b(sc|shortcuts?|scorciatoi[ae])\b/i.test(src) && !/\b(no|non)[- ]?(sc|shortcuts?)\b/i.test(src) ? 1 : /\b(no|non)[- ]?(sc|shortcuts?)\b/i.test(src) ? 0 : cat;
    const cc = cutsFor(last.id, c, 'c'), cl = cutsFor(last.id, c, 'l');
    const near = (ms, cuts) => (ms > cuts[32] * 1.6 ? ms / cuts[32] : ms < cuts[0] * 0.9 ? cuts[0] / ms : 1);
    const kindOf = (ms) => (near(ms, cc) <= near(ms, cl) ? 'c' : 'l');
    const got = {};
    for (const ms of times) {
      const hint = times.length === 1 ? (/\b(flap|lap|giro)\b/i.test(src) ? 'l' : /\b(course|race|total|gara|3lap)\b/i.test(src) ? 'c' : null) : null;
      const k = hint || kindOf(ms);
      if (plausible(last.id, c, k, ms) !== 'ok') { bad.push(line.trim()); continue; }
      if (!got[k] || ms < got[k]) got[k] = ms;
    }
    for (const [k, ms] of Object.entries(got)) found.push({ id: last.id, cat: c, kind: k, ms });
  }
  // se la stessa casella compare due volte tiene il tempo migliore
  const map = new Map();
  for (const f of found) { const k = `${f.id}${f.cat}${f.kind}`; if (!map.has(k) || f.ms < map.get(k).ms) map.set(k, f); }
  return { items: [...map.values()], bad: [...new Set(bad)] };
}

export function toCSV(state) {
  const rows = [['track', 'abbreviation', 'category', 'course', 'course standard', 'course date', 'lap', 'lap standard', 'lap date']];
  for (const t of TRACKS) for (const c of [0, 1, 2]) {
    const pb = state.tracks[t.id]?.pb || {}, a = pb[slot(c, 'c')], b = pb[slot(c, 'l')];
    if (!a && !b) continue;
    const f = (r, k) => (r ? [r.ms != null ? fmt(r.ms) : '', LEVELS[r.ms != null ? levelOf(cutsFor(t.id, c, k), r.ms) : r.lv].name, r.d || ''] : ['', '', '']);
    rows.push([trackName(t, 'en'), t.a, CATS[c].n, ...f(a, 'c'), ...f(b, 'l')]);
  }
  // una cella che inizia con = + - @ verrebbe letta come formula da Excel
  return rows.map((r) => r.map((x) => { x = String(x).replace(/^([=+\-@])/, "'$1"); return /[";\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(';')).join('\r\n');
}

/* ---------- trofei ---------- */

export function achievements(state, cat = 0) {
  const s = summary(state, cat), h = allHistory(state), out = [];
  const add = (group, id, name, desc, have, need, tier) => out.push({ group, id, name, desc, have: Math.min(have, need), need, done: have >= need, tier });
  const lvOf = Object.fromEntries(s.rows.map((r) => [r.id + r.kind, r.lv]));
  add('First steps', 'uno', 'First light', 'Save your first time', s.n, 1, 8);
  add('First steps', 'dieci', 'Ten lines', 'Have 10 times saved', s.n, 10, 7);
  add('First steps', 'gare', 'World tour', 'Have a course time on all 32 tracks', s.rows.filter((r) => r.kind === 'c' && r.has).length, 32, 6);
  add('First steps', 'tutti', 'Full spectrum', 'Have a course and a lap time on all 32 tracks', s.n, 64, 5);
  TIERS.slice(0, 9).map((t, i) => i).reverse().forEach((ti) => {
    const last = ti === 0 ? 0 : ti * 4;
    add('Tiers', `primo-${TIERS[ti].id}`, `First ${TIERS[ti].n}`, `Reach ${LEVELS[last].name} on one record`, s.upTo[last], 1, ti);
  });
  for (const ti of [8, 7, 6, 5, 4, 3, 2, 1, 0]) {
    const last = ti === 0 ? 0 : ti * 4;
    add('Collections', `meta-${TIERS[ti].id}`, `Half ${TIERS[ti].n}`, `32 records at ${LEVELS[last].name}${ti ? ' or better' : ''}`, s.upTo[last], 32, ti);
    add('Collections', `tutto-${TIERS[ti].id}`, `All ${TIERS[ti].n}`, `All 64 records at ${LEVELS[last].name}${ti ? ' or better' : ''}`, s.upTo[last], 64, ti);
  }
  CUPS.forEach((c, i) => {
    const ts = TRACKS.filter((t) => t.cup === i), n = ts.reduce((a, t) => a + (lvOf[t.id + 'c'] <= 20) + (lvOf[t.id + 'l'] <= 20), 0);
    add('Cups', `coppa-${c.id}`, `Expert ${c.en}`, `Course and lap at Expert D or better on every ${c.en} track`, n, 8, 5);
  });
  const days = new Set(h.map((x) => x.d)), ses = state.sessions || [], tries = ses.reduce((a, x) => a + x.tries.length, 0);
  add('Consistency', 'giorni7', 'Seven days', 'Set a PB on 7 different days', days.size, 7, 7);
  add('Consistency', 'giorni30', 'Thirty days', 'Set a PB on 30 different days', days.size, 30, 4);
  add('Consistency', 'pb100', 'A hundred PBs', 'Log 100 PBs in your history', h.length, 100, 3);
  add('Consistency', 'tentativi', 'A thousand attempts', 'Log 1,000 attempts in training', tries, 1000, 2);
  // un miglioramento di almeno una fascia intera sulla stessa casella
  let jump = 0; const first = {};
  for (const e of [...h].reverse()) { const k = e.id + e.k, l = levelOf(cutsFor(e.id, Number(e.k[0]), e.k[1]), e.ms); if (first[k] == null) first[k] = l; else jump = Math.max(jump, first[k] - l); }
  add('Consistency', 'salto', 'Tier jump', 'Climb 4 levels on the same record', jump, 4, 6);
  const bal = s.n === 64 ? Math.abs(s.avgC - s.avgL) : 99;
  add('Consistency', 'equilibrio', 'In balance', 'With every time entered, course and lap averages less than one level apart', bal < 1 ? 1 : 0, 1, 4);
  return out;
}

/* ---------- allenamento ---------- */

export function sessionStats(tries, target) {
  const n = tries.length;
  if (!n) return { n: 0 };
  const s = [...tries].sort((a, b) => a - b), avg = s.reduce((a, b) => a + b, 0) / n;
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const sd = n > 1 ? Math.sqrt(s.reduce((a, b) => a + (b - avg) ** 2, 0) / (n - 1)) : 0;
  return { n, best: s[0], avg: Math.round(avg), med: Math.round(med), sd: Math.round(sd), hit: target ? s.filter((x) => x <= target).length : 0 };
}
