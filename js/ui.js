// Pezzi di interfaccia riusati da tutte le pagine: icone, strisce, spettro grande, etichette, date.
import * as C from './core.js?v=22a1184d';
import { TRACKS } from './data.js?v=22a1184d';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const num = (x, d = 0) => Number(x).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
/** 1st, 2nd, 3rd, 11th, 1,204th */
export const ord = (n) => { const v = n % 100; return num(n) + (v > 10 && v < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };

const P = {
  dashboard: '<path d="M4 13h7V4H4zM13 20h7v-9h-7zM13 4v4h7V4zM4 20h7v-4H4z"/>',
  standards: '<path d="M4 4v16M8 4v16M13 4v16M16 4v16M20 4v16"/>',
  tracks: '<path d="M7 4h7a5 5 0 0 1 0 10h-4a3 3 0 0 0 0 6h9"/><circle cx="5" cy="4" r="1.6"/><circle cx="20" cy="20" r="1.6"/>',
  pb: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l3 2M10 2.5h4M12 2.5v3"/>',
  checklist: '<path d="M4 6.5 6 8.5 9.5 4.5M4 16.5l2 2 3.5-4M13 6.5h7M13 16.5h7"/>',
  goals: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>',
  calculator: '<path d="M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16.5h2M14 16.5h2"/>',
  training: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>',
  trophies: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 5 4 5M17 6h3.500c0 3-1.500 5-4 5M12 15v3M8 20.500h8"/>',
  friends: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.4-4 2.700-5.500 6.500-5.500s6.100 1.500 6.500 5.500M15.500 5.200a3.500 3.500 0 0 1 0 6.600M17.500 14.300c2.400.6 3.700 2.200 4 5.200"/>',
  rivals: '<path d="M4 4l16 16M20 4 4 20M4 9V4h5M20 9V4h-5"/>',
  card: '<path d="M5 3h14v18H5zM8.500 7h7M8.500 17h7"/><circle cx="12" cy="12" r="2.200"/>',
  coach: '<path d="M4 5h16v11h-8l-5 4v-4H4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01"/>',
  import: '<path d="M8 4v12M4.500 12.500 8 16l3.500-3.500M16 20V8M12.500 11.500 16 8l3.500 3.500"/>',
  guide: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.5-5 3.500-7 8-7s7.500 2 8 7"/>',
  cerca: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5.500 5.500"/>',
  piu: '<path d="M12 4v16M4 12h16"/>', menu: '<path d="M4 6h16M4 12h16M4 18h10"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>',
  giu: '<path d="m6 9 6 6 6-6"/>', dx: '<path d="m9 5 7 7-7 7"/>', sx: '<path d="m15 5-7 7 7 7"/>', ok: '<path d="m4 12.500 5.500 5.500L20 6.500"/>',
  cestino: '<path d="M4 6.500h16M9 6V3.500h6V6M6.500 6.500 7.500 21h9l1-14.500M10 10.500v6M14 10.500v6"/>', copia: '<path d="M8 8h12v13H8zM16 8V3H4v13h4"/>',
  amico: '<circle cx="10" cy="8" r="4"/><path d="M2.500 20.500c.5-4.700 3-6.500 7.500-6.500 1.300 0 2.500.2 3.500.5M18 13v8M14 17h8"/>',
  scarica: '<path d="M12 3v12M7 10.500 12 15.500l5-5M4 20.500h16"/>', matita: '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>', caso: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18.500 4 21.500 7l-3 3M18.500 14l3 3-3 3"/>',
  pin: '<path d="M12 2.500 14.800 9l7 .6-5.300 4.600 1.600 6.800L12 17.300 5.900 21l1.600-6.800L2.200 9.600l7-.6z"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3.500-3.500a4 4 0 0 0-6-6L12 6M14 10a4 4 0 0 0-6 0L4.500 13.500a4 4 0 0 0 6 6L12 18"/>',
  nuvola: '<path d="M7 18.500a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.500 1.500 3.800 3.800 0 0 1-.5 7.500z"/>', telefono: '<path d="M7 2.500h10v19H7zM11 18.500h2"/>',
};
const G = {
  fungo: '<path d="M3 12.500a9 8.500 0 0 1 18 0zM9 12.500V18a3 3 0 0 0 6 0v-5.500"/>', fiore: '<circle cx="12" cy="12" r="2.300"/><path d="M12 9.700c-2.600-2.200-2-6.200 0-6.200s2.600 4 0 6.200M14.200 11.300c1.300-3.100 5.300-3.700 5.900-1.800s-3 3.700-5.900 1.800M13.400 13.900c3.400.3 5.100 3.900 3.500 5.100s-4.400-1.700-3.500-5.100M10.600 13.900c.8 3.300-2 6.200-3.600 5s.2-4.800 3.600-5M9.800 11.300c-2.900 1.900-6.400-.1-5.800-2s4.500-1.200 5.800 2"/>',
  stella: '<path d="m12 3 2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z"/>', speciale: '<path d="M4 18.500h16l1.200-10.300-5 3.800L12 5l-4.200 7-5-3.800z"/>',
  guscio: '<path d="M12 20.500 3.200 11a9 8 0 0 1 17.600 0zM12 20.500V4.500M12 20.500 7.500 5.500M12 20.500l4.500-15"/>', banana: '<path d="M5.500 3.500C5 13 10 19 20.500 18.500c-2.500 2.500-7 3-10.500 1C4.500 16.500 2.500 9.500 5.500 3.500z"/>',
  foglia: '<path d="M4.500 19.500C3 9.500 9.500 3.500 20.500 3.500c.5 11-6 17-16 16zM4.500 19.500 14 10"/>', fulmine: '<path d="M13.500 2.500 5 13.500h6l-1.500 8 9-11.500h-6z"/>',
};
export const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || G[n] || ''}</svg>`;
export const cupIcon = (i) => icon(C.CUPS[i].id, 'cup');

export const logo = () => `<svg class="logo" viewBox="0 0 34 24" aria-hidden="true">${[[2, 8, 8], [7, 7, 6], [12, 6, 4], [16, 4, 2], [21, 3, 3], [25, 2, 5], [29, 1, 1], [32, 0, 0]].map(([x, t, y]) => `<path d="M${x} ${y}v${24 - y * 2}" stroke="${C.TIERS[t].c}"/>`).join('')}</svg>`;

/* ---------- lingua dei nomi, date ---------- */

export const names = { lang: 'en' };
export const tn = (t) => esc(C.trackName(t, names.lang));
const MES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MESI = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const day = (s) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
export const month = (s) => { const [y, m] = s.split('-').map(Number); return `${MESI[m - 1]} ${y}`; };
export const ago = (s) => {
  const n = Math.round((C.parseDay(C.dayOf()) - C.parseDay(s)) / 864e5);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 31 ? `${n} days ago` : day(s);
};

/* ---------- livelli ---------- */

export const tierColor = (lv) => C.TIERS[C.LEVELS[lv].t].c;
export const lv = (i, { none = false, decl = false } = {}) => (none ? '<span class="lv none">No time</span>' : `<span class="lv${decl ? ' decl' : ''}" style="--c:${tierColor(i)}"${decl ? ' title="Standard marked by hand, without a time"' : ''}>${C.LEVELS[i].name}</span>`);
export const tile = (i, { none = false, decl = false, label = '' } = {}) => (none ? `<span class="tile none"${label ? ` aria-label="${label}, no time"` : ''}>·</span>` : `<span class="tile${decl ? ' decl' : ''}" style="--c:${tierColor(i)}"${label ? ` aria-label="${label}, ${C.LEVELS[i].name}"` : ''}>${C.LEVELS[i].code}</span>`);

/* ---------- strisce ---------- */

const cache = new Map();
function lines(cuts, glow) {
  const k = cuts[0] + '|' + cuts[32] + '|' + (glow ? 1 : 0);
  if (cache.has(k)) return cache.get(k);
  const { z0, zw } = C.ZONES;
  let s = '';
  // fondo di ogni fascia, dalla piu' lenta (sinistra) alla piu' veloce (destra)
  s += `<rect x="0" y="0" width="${z0 * 1000}" height="10" fill="${C.TIERS[9].c}" opacity=".10"/>`;
  for (let t = 8; t >= 1; t--) s += `<rect x="${(z0 + zw * (8 - t)) * 1000}" y="0" width="${zw * 1000}" height="10" fill="${C.TIERS[t].c}" opacity="${glow ? 0.3 : 0.42}"/>`;
  s += `<rect x="${(z0 + zw * 8) * 1000}" y="0" width="${(1 - z0 - zw * 8) * 1000}" height="10" fill="#fff" opacity="${glow ? 0.34 : 0.5}"/>`;
  for (let t = 8; t >= 0; t--) {
    const idx = t === 0 ? [0] : [0, 1, 2, 3].map((j) => 1 + (t - 1) * 4 + j);
    const at = idx.map((i) => (C.posOfCut(cuts, i) * 1000).toFixed(1));
    const d = at.map((x) => `M${x} 0V10`).join(''), main = `M${at[at.length - 1]} 0V10`;
    if (glow) s += `<path d="${d}" stroke="${C.TIERS[t].c}" stroke-width="13" opacity=".10"/><path d="${d}" stroke="${C.TIERS[t].c}" stroke-width="6" opacity=".22"/>`;
    s += `<path d="${d}" stroke="${C.TIERS[t].c}" stroke-width="${glow ? 2 : 1.2}"/>`;
    // la soglia d'ingresso della fascia (D) e' piu' marcata
    if (glow) s += `<path d="${main}" stroke="#fff" stroke-width="1.500" opacity=".85"/>`;
  }
  const out = `<svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
  cache.set(k, out);
  return out;
}

/** Striscia piccola: si accende da sinistra fino al tempo. */
export function strip(cuts, pb, { wr, marks = [], cls = '' } = {}) {
  const x = pb ? (pb.ms != null ? C.pos(cuts, pb.ms, wr) : C.posOfCut(cuts, pb.lv)) : 0;
  return `<span class="strip ${cls}">${lines(cuts, false)}<i class="off" style="left:${(x * 100).toFixed(2)}%"></i>${marks.map((m) => `<b class="mk ${m.cls || ''}" style="left:${(C.pos(cuts, m.ms, wr) * 100).toFixed(2)}%"></b>`).join('')}</span>`;
}

const SHORT = { god: 'God', myth: 'Myth', legend: 'Leg', king: 'King', hero: 'Hero', expert: 'Exp', intermediate: 'Int', apprentice: 'App', beginner: 'Beg', newbie: '' };
export const tierScale = () => `<div class="scale" aria-hidden="true">${[...C.TIERS].reverse().map((t) => `<span style="--c:${t.c}"><span class="full">${t.id === 'newbie' ? '' : t.n}</span><span class="abbr">${SHORT[t.id]}</span></span>`).join('')}</div>`;

/** Firma di un giocatore: una riga per ogni record, alta e colorata secondo il livello. which: b tutto, c gara, l giro. */
export function barcode(m, which = 'b', cls = '') {
  const r = which === 'b' ? m.rows : m.rows.filter((x) => x.kind === which), w = 1000 / r.length;
  return `<svg class="bc ${cls}" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${r.map((x, i) => { const h = x.has ? 30 + 70 * (1 - x.lv / 33) : 8; return `<rect x="${(i * w + w * 0.18).toFixed(1)}" y="${(100 - h).toFixed(1)}" width="${(w * 0.64).toFixed(1)}" height="${h.toFixed(1)}" fill="${x.has ? tierColor(x.lv) : '#2B333F'}"/>`; }).join('')}</svg>`;
}

/** Spettro grande con ago. marks: [{ms, label, cls}] */
export function spectrum(cuts, ms, { wr, marks = [], label = 'You', id = '' } = {}) {
  const x = ms ? C.pos(cuts, ms, wr) * 100 : 0;
  return `<div class="spec"${id ? ` id="${id}"` : ''} role="img" aria-label="Spectrum of the standards from slowest to fastest${ms ? `; a time of ${C.fmt(ms)} is ${C.LEVELS[C.levelOf(cuts, ms)].name}` : ''}">
    <div class="beam">${lines(cuts, true)}<i class="off" style="left:${x.toFixed(2)}%"></i>
      ${marks.map((m) => { const p = C.pos(cuts, m.ms, wr) * 100; return `<b class="flag ${m.cls || ''} ${p > 78 ? 'l' : ''}" style="left:${p.toFixed(2)}%"><span>${m.label}</span></b>`; }).join('')}
      <b class="needle ${x > 72 ? 'l' : ''}" style="left:${x.toFixed(2)}%"${ms ? '' : ' hidden'}><span>${label}</span></b></div>
    ${tierScale()}</div>`;
}
/** Sposta l'ago senza ridisegnare, cosi' scorre. */
export function moveNeedle(el, cuts, ms, { wr, label } = {}) {
  if (!el) return;
  const n = $('.needle', el), off = $('.off', el), x = ms ? C.pos(cuts, ms, wr) * 100 : 0;
  off.style.left = x + '%'; n.hidden = !ms; n.style.left = x + '%'; n.classList.toggle('l', x > 72);
  if (label != null) $('span', n).textContent = label;
}
/** Spettro della media: 34 passi uguali. */
export function avgSpectrum(avg, marks = []) {
  const { z0, zw } = C.ZONES, x = C.posOfLevel(avg) * 100;
  let s = `<rect x="0" y="0" width="${z0 * 1000}" height="10" fill="${C.TIERS[9].c}" opacity=".14"/>`;
  for (let t = 8; t >= 1; t--) s += `<rect x="${(z0 + zw * (8 - t)) * 1000}" y="0" width="${zw * 1000}" height="10" fill="${C.TIERS[t].c}" opacity=".5"/>`;
  s += `<rect x="${(z0 + zw * 8) * 1000}" y="0" width="${(1 - z0 - zw * 8) * 1000}" height="10" fill="#fff" opacity=".7"/>`;
  return `<div class="spec avg"><div class="beam"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${s}</svg><i class="off" style="left:${x.toFixed(2)}%"></i>${marks.map((m) => { const p = C.posOfLevel(m.lv) * 100; return `<b class="flag ${p > 78 ? 'l' : ''}" style="left:${p.toFixed(2)}%"><span>${m.label}</span></b>`; }).join('')}<b class="needle" style="left:${x.toFixed(2)}%"></b></div>${tierScale()}</div>`;
}

/* ---------- controlli ---------- */

export const seg = (name, opts, val, label) => `<div class="seg" role="group" aria-label="${label || name}">${opts.map(([v, t, title]) => `<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${String(v) === String(val)}"${title ? ` title="${esc(title)}"` : ''}>${t}</button>`).join('')}</div>`;
export const catSeg = (val, cats = [0, 1, 2]) => (cats.length < 2 ? '' : seg('cat', C.CATS.filter((c) => cats.includes(c.id)).map((c) => [c.id, c.n, c.d]), val, 'Category'));
/** Scelta di categoria compatta, per i filtri delle pagine. */
export const catPick = (val) => `<label class="sel sm"><span class="vh">Category</span><select data-cat>${C.CATS.map((c) => `<option value="${c.id}"${c.id === val ? ' selected' : ''}>${c.n}</option>`).join('')}</select>${icon('giu')}</label>`;
export const onCat = (el, fn) => el.addEventListener('change', (e) => { if (e.target.dataset.cat != null) fn(+e.target.value); });
/** Quali record contano nella media. */
export const AVG = { b: ['Both', 'Counting the course and the lap on every track'], c: ['Course', 'Counting only the full 3-lap times'], l: ['Lap', 'Counting only the single laps'] };
export const avgSeg = (val) => seg('avg', Object.entries(AVG).map(([k, [n, t]]) => [k, n, t]), val, 'Times to count in the average');
export const kindSeg = (val) => seg('kind', C.KINDS.map((k) => [k.id, k.n, k.long]), val, 'Course or lap');
export const press = (root, name, v) => $$(`[data-seg="${name}"]`, root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));

/** Lo spettro stesso fa da selettore: nove fasce, dalla piu' lenta alla piu' veloce. */
export const tierChips = (val) => `<div class="tiers" role="group" aria-label="Tier">${C.TIERS.slice(0, 9).map((t, i) => `<button type="button" data-tier="${i}" aria-pressed="${i === val}" aria-label="${t.n}" style="--c:${t.c}"><span class="full">${t.n}</span><span class="abbr">${SHORT[t.id]}</span></button>`).reverse().join('')}</div>`;
export const levelPicker = (l, extra = '') => { const t = C.LEVELS[l].t; return `${tierChips(t)}<div class="bar-f"><span class="letters"${t === 0 ? ' hidden' : ''}>${seg('letter', ['A', 'B', 'C', 'D'].map((s) => [s, s]), C.LEVELS[l].s, 'Letter')}</span>${extra}</div>`; };
export const pick = (id, opts, val, label) => `<label class="sel sm"><span class="vh">${label}</span><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select>${icon('giu')}</label>`;
export const levelFrom = (tier, s) => (tier === 0 ? 0 : 1 + (tier - 1) * 4 + Math.max(0, 'ABCD'.indexOf(s || 'D')));
export const levelOptions = (sel, from = 0, to = 32) => C.LEVELS.slice(from, to + 1).map((l) => `<option value="${l.i}"${l.i === sel ? ' selected' : ''}>${l.name}</option>`).join('');
export const trackOptions = (sel) => C.CUPS.map((c, i) => `<optgroup label="${c.en}">${TRACKS.filter((t) => t.cup === i).map((t) => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${tn(t)}</option>`).join('')}</optgroup>`).join('');

export const empty = (title, text, actions = '') => `<div class="empty"><div class="emptybeam">${lines(C.cutsFor('lc', 0, 'c'), false)}<i class="off" style="left:0"></i></div><h2>${title}</h2><p>${text}</p>${actions ? `<div class="row">${actions}</div>` : ''}</div>`;

/** Barre orizzontali: [{label, value, color, note, go}] */
export const bars = (rows, max) => `<div class="bars">${rows.map((r) => `<${r.go ? `a href="#${r.go}"` : 'div'} class="bar"><span class="bl">${r.label}</span><span class="bt"><i style="width:${Math.max(r.value ? 1.2 : 0, (100 * r.value) / max).toFixed(2)}%;--c:${r.color || 'var(--acc)'}"></i></span><span class="bv">${r.note ?? num(r.value)}</span></${r.go ? 'a' : 'div'}>`).join('')}</div>`;

/** Larghezza vera dei grafici, cosi' le scritte restano leggibili anche sul telefono. */
export const chartW = (half) => { const w = $('#main')?.clientWidth || 700; return Math.max(320, Math.min(760, half && innerWidth >= 900 ? (w - 48) / 2 : w)); };

export const head = (title, sub = '', right = '') => `<header class="ph"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="row">${right}</div>` : ''}</header>`;

export const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '');
export const catName = (c) => C.CATS[c].n;

/* ---------- campi dei tempi ---------- */

const isTime = (e) => e?.matches?.('input.time,input.huge');
/** Due punti e punto automatici in tutti i campi dei tempi: la tastiera numerica del telefono non ha i due punti. */
export function autoTime() {
  const seen = new WeakMap(), start = new WeakMap(); let before = null;
  const digits = (s) => s.replace(/\D/g, '').length;
  document.addEventListener('beforeinput', (e) => { before = isTime(e.target) ? [e.target, e.target.value] : null; }, true);
  document.addEventListener('input', (e) => {
    const i = e.target; if (!isTime(i)) return;
    const old = seen.get(i) || { v: '', hand: false }, prev = before?.[0] === i ? before[1] : old.v, raw = i.value, right = digits(raw.slice(i.selectionStart ?? raw.length));
    const r = C.typeTime(raw, prev, (old.hand && old.v === prev) || /paste|drop|replacement/i.test(e.inputType || ''));
    seen.set(i, r); before = null;
    if (r.v === raw) return;
    i.value = r.v;
    // il cursore resta dove era: stesso numero di cifre alla sua destra
    let p = r.v.length, n = right; while (p > 0 && n > 0) if (/\d/.test(r.v[--p])) n--;
    i.setSelectionRange(p, p);
  }, true);
  // alcuni browser non segnalano la modifica se il valore e' stato riscritto mentre si digitava: la segnalo io
  document.addEventListener('focusin', (e) => { if (isTime(e.target)) start.set(e.target, e.target.value); });
  document.addEventListener('change', (e) => { if (isTime(e.target)) start.set(e.target, e.target.value); });
  document.addEventListener('focusout', (e) => { const i = e.target; if (isTime(i) && start.has(i) && start.get(i) !== i.value) i.dispatchEvent(new Event('change', { bubbles: true })); });
}
export const DIGITS = 'Type only the digits: the colon and the dot go in by themselves.';

/* ---------- messaggi ---------- */

let toastTimer;
export function toast(msg, { undo, bad = false, ms = 5000 } = {}) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  el.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, ms);
  if (undo) $('button', el).onclick = () => { el.className = ''; undo(); };
}
export async function copy(text, okMsg = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(okMsg); return true; } catch {
    // ripiego: un campo selezionato da cui copiare a mano
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* niente */ }
    ta.remove(); toast(ok ? okMsg : 'Copying is blocked: select the text and copy it by hand', { bad: !ok }); return ok;
  }
}
