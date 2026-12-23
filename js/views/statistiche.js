import * as C from '../core.js?v=2a58e5ff';
import { TRACKS, STD, META } from '../data.js?v=2a58e5ff';
import { store, pref } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import * as P from '../parts.js?v=2a58e5ff';
import { avgBlock } from './plancia.js?v=2a58e5ff';
const { $ } = U;

function trendChart(pts) {
  if (pts.length < 2) return '<p class="none">The chart starts on the second day you log a PB.</p>';
  const W = U.chartW(), H = 260, L = 40, R = 96, T = 12, B = 28, x0 = +C.parseDay(pts[0].d), x1 = +C.parseDay(pts[pts.length - 1].d), X = (d) => L + ((+C.parseDay(d) - x0) / (x1 - x0 || 1)) * (W - L - R), Y = (v) => T + (v / 33) * (H - T - B);
  const bands = C.TIERS.slice(0, 9).map((t, i) => { const a = i === 0 ? 0 : 1 + (i - 1) * 4 - 0.5, b = i === 0 ? 0.5 : a + 4; return `<rect x="${L}" y="${Y(a).toFixed(1)}" width="${W - L - R}" height="${(Y(b) - Y(a) - 1).toFixed(1)}" fill="${t.c}" opacity=".12"/>${i ? `<text x="${W - R + 8}" y="${(Y((a + b) / 2) + 4).toFixed(1)}">${t.n}</text>` : ''}`; }).join('');
  let d = `M${X(pts[0].d).toFixed(1)} ${Y(pts[0].avg).toFixed(1)}`; for (const p of pts.slice(1)) d += `H${X(p.d).toFixed(1)}V${Y(p.avg).toFixed(1)}`;
  const e = pts[pts.length - 1];
  return `<figure class="ch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average from ${U.num(pts[0].avg, 1)} to ${U.num(e.avg, 1)}">${bands}<path d="${d}" fill="none" stroke="#fff" stroke-width="2"/>${pts.length < 40 ? pts.map((p) => `<circle cx="${X(p.d).toFixed(1)}" cy="${Y(p.avg).toFixed(1)}" r="4" fill="#fff" stroke="#07080B" stroke-width="2"><title>${U.day(p.d)}: ${U.num(p.avg, 2)}, ${p.n} times</title></circle>`).join('') : ''}<text x="${L - 6}" y="${Y(0) + 12}" text-anchor="end">0</text><text x="${L - 6}" y="${Y(33)}" text-anchor="end">33</text><text x="${L}" y="${H - 8}">${U.day(pts[0].d)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${U.day(e.d)}</text></svg></figure>`;
}

export default {
  title: 'Statistics',
  render(el) {
    el.innerHTML = `${U.head('Statistics', 'Where you are strong, where you lose time and how you are doing.')}<div class="bar-f">${U.catPick(store.prefs.cat)}</div><div id="st-b"></div>`;
    const draw = () => {
      const cat = store.prefs.cat, s = store.view, m = C.summary(s, cat), b = $('#st-b', el);
      if (!m.n) { b.innerHTML = P.noData('The charts need your times.'); return; }
      const mean = (rs) => { const h = rs.filter((r) => r.has); return h.length ? { v: h.reduce((a, r) => a + r.lv, 0) / h.length, n: h.length } : null; };
      const grp = (label, f, go) => { const x = mean(m.rows.filter((r) => f(C.trackById[r.id], r.kind))); return x ? { label, value: 33 - x.v, color: U.tierColor(C.levelName(x.v).i), note: C.levelName(x.v).name, go } : { label, value: 0, note: 'no time' }; };
      const has = m.rows.filter((r) => r.has).sort((a, c) => a.lv - c.lv), nm = (r) => `<li><a href="#track-${r.id}"><b>${U.tn(C.trackById[r.id])}</b><small>${r.kind === 'c' ? 'Course' : 'Lap'}${r.pb.ms ? ` ${C.fmt(r.pb.ms)}` : ''}</small></a>${U.lv(r.lv)}</li>`;
      const max = Math.max(...m.byTier), timed = m.rows.filter((r) => r.kind === 'c' && r.pb?.ms != null);
      const ratio = timed.length ? (100 * timed.reduce((a, r) => a + (C.trackById[r.id].wr[cat] || C.trackById[r.id].wr[0])[0] / r.pb.ms, 0)) / timed.length : null;
      const eqv = timed.length ? C.levelOf(Array.from({ length: 33 }, (_, i) => timed.reduce((a, r) => a + C.cutsFor(r.id, cat, 'c')[i], 0)), m.total) : null;
      const gapCL = m.rows.filter((r) => r.kind === 'c' && r.has).map((r) => ({ id: r.id, d: r.lv - (m.rows.find((x) => x.id === r.id && x.kind === 'l' && x.has)?.lv ?? r.lv) })).sort((a, c) => c.d - a.d);
      b.innerHTML = `${avgBlock(m)}
        <dl class="kpi"><div><dt>Total course time</dt><dd>${C.fmt(m.total)}<small>${timed.length} of 32 tracks</small></dd></div>${eqv != null ? `<div><dt>The total is worth</dt><dd>${U.lv(eqv)}<small>against the sum of the cutoffs</small></dd></div>` : ''}${ratio ? `<div><dt>World record ratio</dt><dd>${U.num(ratio, 2)}%<small>100% is the world record</small></dd></div>` : ''}<div><dt>God</dt><dd>${m.byTier[0]}<small>of 64</small></dd></div></dl>
        <section class="cols"><div><h2>Records per tier</h2>${U.bars(C.TIERS.map((t, i) => ({ label: t.n, value: m.byTier[i], color: t.c })).filter((x, i) => i < 9 || x.value), max)}</div>
        <div><h2>Average by cup</h2>${U.bars(C.CUPS.map((c, i) => grp(c.en.replace(' Cup', ''), (t) => t.cup === i)), 33)}</div></section>
        <section class="cols"><div><h2>Side by side</h2>${U.bars([grp('Course', (t, k) => k === 'c'), grp('Lap', (t, k) => k === 'l'), grp('Wii tracks', (t) => t.cup < 4), grp('Retro tracks', (t) => t.cup > 3), grp('Short tracks', (t) => STD[t.id + '-0c'][0] < 100000), grp('Long tracks', (t) => STD[t.id + '-0c'][0] >= 125000)], 33)}<p class="hint">Short: God is under 1:40. Long: God is over 2:05. Only boxes with a time count.</p></div>
        <div><h2>Where the course lags behind the lap</h2>${gapCL.filter((x) => x.d > 0).length ? `<ul class="lst">${gapCL.filter((x) => x.d > 0).slice(0, 5).map((x) => `<li><a href="#track-${x.id}"><b>${U.tn(C.trackById[x.id])}</b><small>the lap is already ${U.plural(x.d, 'level', 'levels')} higher</small></a></li>`).join('')}</ul><p class="hint">You have the pace here: now put three of them together.</p>` : '<p class="none">No track: your courses and laps go hand in hand.</p>'}</div></section>
        <section class="cols"><div><h2>Your best</h2><ul class="lst">${has.slice(0, 6).map(nm).join('')}</ul></div><div><h2>Furthest behind</h2><ul class="lst">${has.slice(-6).reverse().map(nm).join('')}</ul></div></section>
        <section><h2>Your average over time</h2><p class="lead">God is at the top. Empty boxes count as Newbie, so the curve climbs fast at the start.</p>${trendChart(C.trend(s, cat))}</section>`;
    };
    draw();
    U.onCat(el, (c) => { pref({ cat: c }); draw(); });
    return { update: () => { draw(); return true; } };
  },
};
