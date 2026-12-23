import * as C from '../core.js?v=2a58e5ff';
import { TRACKS, META, TOP } from '../data.js?v=2a58e5ff';
import { REGOLE } from '../regole.js?v=2a58e5ff';
import { store, pref, act } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import * as P from '../parts.js?v=2a58e5ff';
import { openTime, confirmBox, saveTime } from '../dialogs.js?v=2a58e5ff';
const { $, $$, esc } = U;

export const piste = {
  title: 'Tracks',
  render(el) {
    const cat = store.prefs.cat, s = store.view;
    let q = '';
    el.innerHTML = `${U.head('Tracks', 'All 32 tracks, cup by cup. The top strip is the course, the bottom one the lap.')}
      <div class="bar-f"><label class="fi">${U.icon('cerca')}<span class="vh">Filter the tracks</span><input id="pi-q" type="search" placeholder="Track name or cup" autocomplete="off"></label>${U.catPick(cat)}</div><div id="pi-b"></div>`;
    const draw = () => {
      const n = C.norm(q);
      $('#pi-b', el).innerHTML = C.CUPS.map((c, i) => {
        const ts = TRACKS.filter((t) => t.cup === i && (!n || C.norm([t.a, t.it, t.en, t.con, c.it, c.en].join(' ')).includes(n)));
        if (!ts.length) return '';
        const r = ts.flatMap((t) => ['c', 'l'].map((k) => C.getPB(store.view, t.id, store.prefs.cat, k))), has = r.filter(Boolean);
        return `<section class="cupb"><h2>${U.cupIcon(i)}${c.en}${has.length ? `<small>average ${C.levelName(has.reduce((a, x) => a + x.lv, 0) / has.length).name}</small>` : ''}</h2>${ts.map((t) => P.trackRow(t, store.prefs.cat)).join('')}</section>`;
      }).join('') || `<p class="none">No track matches “${esc(q)}”.</p>`;
    };
    draw();
    $('#pi-q', el).oninput = (e) => { q = e.target.value; draw(); };
    U.onCat(el, (c) => { pref({ cat: c }); draw(); });
    return { update: () => { draw(); return true; } };
  },
};

/** Grafico dei PB nel tempo: scende quando migliori. */
function pbChart(h, id, cat, kind) {
  const cuts = C.cutsFor(id, cat, kind), pts = [...h].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t));
  if (pts.length < 2) return '';
  const W = U.chartW(true), H = 220, L = 74, R = W > 440 ? 112 : 14, T = 16, B = 28, x0 = +C.parseDay(pts[0].d), x1 = Math.max(x0 + 864e5, +C.parseDay(pts[pts.length - 1].d));
  const lo = Math.min(...pts.map((p) => p.ms)), hi = Math.max(...pts.map((p) => p.ms)), pad = Math.max(60, (hi - lo) * 0.14), a = lo - pad, b = hi + pad;
  const X = (d) => L + ((+C.parseDay(d) - x0) / (x1 - x0)) * (W - L - R), Y = (ms) => T + ((ms - a) / (b - a)) * (H - T - B);
  const bands = []; for (let i = 0; i <= 32; i++) { const top = i ? cuts[i - 1] : 0, bot = cuts[i]; if (bot < a || top > b) continue; const y = Y(Math.max(a, top)), y2 = Y(Math.min(b, bot)); bands.push(`<rect x="${L}" y="${y.toFixed(1)}" width="${W - L - R}" height="${Math.max(0, y2 - y - 1).toFixed(1)}" fill="${U.tierColor(i)}" opacity=".13"/>${y2 - y > 15 && R > 20 ? `<text x="${W - R + 8}" y="${((y + y2) / 2 + 4).toFixed(1)}">${C.LEVELS[i].name}</text>` : ''}`); }
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.d).toFixed(1)} ${Y(p.ms).toFixed(1)}`).join('');
  return `<figure class="ch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your PBs over time, from ${C.fmt(pts[0].ms)} to ${C.fmt(pts[pts.length - 1].ms)}">${bands.join('')}<path d="${line}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>${pts.map((p) => `<circle cx="${X(p.d).toFixed(1)}" cy="${Y(p.ms).toFixed(1)}" r="4.500" fill="${U.tierColor(C.levelOf(cuts, p.ms))}" stroke="#07080B" stroke-width="2"><title>${C.fmt(p.ms)}, ${U.day(p.d)}</title></circle>`).join('')}<text x="${L - 8}" y="${Y(lo) + 4}" text-anchor="end">${C.fmt(lo)}</text>${Y(hi) - Y(lo) > 18 ? `<text x="${L - 8}" y="${Y(hi) + 4}" text-anchor="end">${C.fmt(hi)}</text>` : ''}<text x="${L}" y="${H - 8}">${U.day(pts[0].d)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${U.day(pts[pts.length - 1].d)}</text></svg></figure>`;
}

export const pista = {
  title: (arg) => (C.trackById[arg] ? C.trackName(C.trackById[arg], U.names.lang) : 'Track'),
  render(el, arg) {
    const t = C.trackById[arg];
    if (!t) { location.hash = 'tracks'; return {}; }
    let cat = t.cats.includes(store.prefs.cat) ? store.prefs.cat : 0, kind = store.prefs.kind;
    pref({ track: t.id });
    const prev = TRACKS[(t.i + 31) % 32], next = TRACKS[(t.i + 1) % 32];
    el.innerHTML = `<nav class="pn" aria-label="Nearby tracks"><a href="#track-${prev.id}">${U.icon('sx')}${prev.a}</a><a href="#tracks">${U.cupIcon(t.cup)}${C.CUPS[t.cup].en}</a><a href="#track-${next.id}">${next.a}${U.icon('dx')}</a></nav>
      <header class="ph"><div><h1>${U.tn(t)}</h1><p>${t.a} · ${t.con ? 'Retro track' : 'Wii track'}${U.names.lang === 'it' ? ` · ${esc(C.trackName(t, 'en'))}` : ''}</p></div></header><div class="bar-f">${U.kindSeg(kind)}${U.catSeg(cat, t.cats)}</div><div id="pt-b"></div>`;
    const draw = () => {
      const s = store.view, cuts = C.cutsFor(t.id, cat, kind), pb = C.getPB(s, t.id, cat, kind), wr = P.wrOf(t, cat, kind), gx = kind === 'c' ? t.gx.ms : Math.min(...t.gx.l), gn = kind === 'c' ? t.gn.ms : Math.min(...t.gn.l);
      const n = pb?.ms ? C.nextTarget(cuts, pb.ms) : null, nt = pb?.ms ? C.nextTier(cuts, pb.ms) : null, key = C.stdKey(t.id, cat, kind), rk = pb?.ms ? C.estimateRank(t.id, cat, kind, pb.ms) : null;
      const h = (s.tracks[t.id]?.h || []).filter((x) => x.k[1] === kind && +x.k[0] <= cat), url = U.safeUrl(pb?.v), k = kind === 'c' ? 'course' : 'lap';
      const marks = [{ ms: gx, label: 'Ghost', cls: 'low' }]; if (wr) marks.push({ ms: wr, label: 'WR', cls: 'low' });
      const own = +key.split('-')[1][0] === cat;
      $('#pt-b', el).innerHTML = `<section class="hero2"><div class="now">${pb ? `<p>Your ${kind === 'c' ? 'course time' : 'best lap'}</p><strong class="huge">${pb.ms ? C.fmt(pb.ms) : 'No time'}</strong><p><b class="verdict" style="--c:${U.tierColor(pb.lv)}">${C.LEVELS[pb.lv].name}</b></p><p class="hint">${[pb.d && `Set on ${U.day(pb.d)}`, pb.ch && esc(pb.ch), pb.ve && esc(pb.ve), pb.cat !== cat && `${U.catName(pb.cat)} category`].filter(Boolean).join(' · ')}</p>${pb.n ? `<p class="hint">${esc(pb.n)}</p>` : ''}` : `<p>No ${k} time yet</p><strong class="huge off">–:––.–––</strong><p class="hint">${C.fmt(cuts[32])} is enough for Beginner D.</p>`}
        <div class="row"><button type="button" class="pri" data-new>${pb ? 'New time' : 'Enter your time'}</button>${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${U.icon('link')}Video or ghost</a>` : ''}${pb && !store.demo && pb.cat === cat ? `<button type="button" class="ib" data-del aria-label="Remove this time">${U.icon('cestino')}</button>` : ''}</div></div>
        <dl class="facts">${n ? `<div><dt>Next standard</dt><dd>${U.lv(n.lv)}<b>${C.fmt(n.cut)}</b><small>${C.fmtGap(n.gap, false)} to go</small></dd></div>` : ''}${nt && nt.lv !== n?.lv ? `<div><dt>Next tier</dt><dd>${U.lv(nt.lv)}<b>${C.fmt(nt.cut)}</b><small>${C.fmtGap(nt.gap, false)} to go</small></dd></div>` : ''}${rk && !rk.tail ? `<div><dt>Estimated rank</dt><dd><b>${U.ord(rk.rank)}</b><small>of ${U.num(rk.of)} in the archive</small></dd></div>` : ''}
          <div><dt>God</dt><dd><b>${C.fmt(cuts[0])}</b><small>reached by ${P.pct(C.rarity(key, 0))}</small></dd></div>
          ${wr ? `<div><dt>World record</dt><dd><b>${C.fmt(wr)}</b><small>${U.day((t.wr[cat] || t.wr[0])[1])}</small></dd></div>` : `<div><dt>Best lap in the archive</dt><dd><b>${C.fmt(TOP[key])}</b><small>as of ${U.day(META.countsDate)}</small></dd></div>`}
          <div><dt>Expert Staff Ghost</dt><dd><b>${C.fmt(gx)}</b><small>worth ${C.LEVELS[C.levelOf(cuts, gx)].name}</small></dd></div></dl></section>
        <div class="bleed">${U.spectrum(cuts, pb?.ms ?? (pb ? cuts[pb.lv] : null), { wr, marks, label: 'You' })}</div>
        ${own ? '' : `<p class="note">The Players' Page has no separate ${U.catName(cat)} cutoffs here: the ${U.catName(+key.split('-')[1][0])} ones apply.</p>`}
        <section class="cols"><div><h2>All the cutoffs</h2>${P.ladder(t.id, cat)}</div><div>
          ${h.length ? `<h2>Your PBs over time</h2>${pbChart(h, t.id, cat, kind)}<ul class="lst">${[...h].sort((a, b) => a.ms - b.ms).slice(0, 30).map((x) => `<li><span><b>${C.fmt(x.ms)}</b><small>${U.day(x.d)}</small></span>${U.lv(C.levelOf(cuts, x.ms))}</li>`).join('')}</ul>` : ''}
          <h2>The pace to hold</h2><p class="lead">The average lap you need to reach each tier over the whole course.</p>${pace(t, cat, C.getPB(s, t.id, cat, 'l'))}
          <h2>Nintendo's ghosts</h2><table class="mini"><thead><tr><th scope="col">Ghost</th><th scope="col">Total</th><th scope="col">Laps</th></tr></thead><tbody><tr><th scope="row">Staff</th><td>${C.fmt(t.gn.ms)}</td><td>${t.gn.l.map((x) => C.fmt(x)).join(' · ')}</td></tr><tr><th scope="row">Expert</th><td>${C.fmt(t.gx.ms)}</td><td>${t.gx.l.map((x) => C.fmt(x)).join(' · ')}</td></tr></tbody></table><p class="hint">The Expert ghost uses ${t.gx.c} on the ${t.gx.v}${t.gx.u ? ` (${t.gx.u} in the American version)` : ''}${t.gx.au ? ', with automatic drift' : ''}. It unlocks at about ${C.fmt(t.un)}.</p>
          <h2>What is allowed here</h2>${rules(t)}
          <h2>Notes</h2><label class="vh" for="pt-n">Notes on this track</label><textarea id="pt-n" rows="5" maxlength="2000" placeholder="Lines, where to use your mushrooms, mistakes to avoid">${esc(s.tracks[t.id]?.note || '')}</textarea></div></section>`;
      const ta = $('#pt-n', el); ta.onchange = () => { act({ type: 'note', id: t.id, note: ta.value }); U.toast('Notes saved'); };
    };
    draw();
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seg === 'kind') { kind = b.dataset.v; pref({ kind }); U.press(el, 'kind', kind); draw(); } else if (b.dataset.seg === 'cat') { cat = +b.dataset.v; pref({ cat }); U.press(el, 'cat', cat); draw(); } else if (b.dataset.new != null) openTime({ id: t.id, cat, kind });
      else if (b.dataset.del != null && await confirmBox('Remove this time?', `Your ${kind === 'c' ? 'course' : 'lap'} PB on ${U.tn(t)} and its history will be deleted.`, 'Remove', true)) saveTime(t.id, cat, kind, null);
    };
    return { update: () => { if (document.activeElement?.id === 'pt-n') return true; draw(); return true; } };
  },
};
/** Regole in breve e link alla storia dei record, dove si guardano i video. */
function rules(t) {
  const r = REGOLE[t.id] || {}, l = [['n', 0], ['s', 1], ['u', 2]].filter(([k]) => r[k]).map(([k, c]) => `<div><dt>${U.catName(c)}</dt><dd>${r[k]}</dd></div>`).join('');
  const url = (f) => `https://www.mkwrs.com/mkwii/display.php?track=${encodeURIComponent(C.trackName(t, 'en')).replace(/%20/g, '+').replace(/'/g, '%27')}${t.wr[2] ? '&nsc=1' : ''}${f ? '&f=1' : ''}`;
  return `${l ? `<dl class="def">${l}</dl><p class="hint">In short. The rules on the Players' Page are the ones that count.</p>` : `<p class="lead">${t.wr[2] ? 'The Players\' Page lists no special techniques, but mkwrs keeps a separate record for shortcuts.' : 'No known shortcut can be done in real time here.'}</p>`}
    <div class="row"><a class="btn" href="${url(false).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${U.icon('link')}Record history, course</a><a class="btn" href="${url(true).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${U.icon('link')}Record history, lap</a></div>`;
}
function pace(t, cat, pl) {
  const cuts = C.cutsFor(t.id, cat, 'c');
  return `<table class="mini"><thead><tr><th scope="col">Tier</th><th scope="col">Course</th><th scope="col">Average lap</th></tr></thead><tbody>${[0, 4, 8, 12, 16, 20].map((i) => { const a = Math.floor(cuts[i] / 3); return `<tr><th scope="row">${U.lv(i)}</th><td>${C.fmt(cuts[i])}</td><td>${C.fmt(a)}</td></tr>`; }).join('')}</tbody></table>${pl?.ms ? `<p class="hint">Three laps like your best make ${C.fmt(pl.ms * 3)}, which is ${C.LEVELS[C.levelOf(cuts, pl.ms * 3)].name}.</p>` : ''}`;
}
