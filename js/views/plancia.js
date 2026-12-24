import * as C from '../core.js?v=22a1184d';
import { TRACKS, STD } from '../data.js?v=22a1184d';
import { store, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import { readTime, saveTime } from '../dialogs.js?v=22a1184d';
const { $ } = U;

// tempo mostrato a chi non ha ancora il suo: la soglia di Hero D, al centro dello spettro
const EX = 16;

/** Strumento "che standard vale": usato qui e nel calcolatore. */
export function tool(el, { title = 'What standard is your time worth?', level = 1 } = {}) {
  let { track: id, kind, cat } = store.prefs, ms = null, src = '';
  if (!C.trackById[id].cats.includes(cat)) cat = 0;
  const load = () => {
    const pb = C.getPB(store.view, id, cat, kind);
    if (pb?.ms) { ms = pb.ms; src = 'pb'; } else { ms = C.cutsFor(id, cat, kind)[EX]; src = 'example'; }
  };
  load();
  const marks = () => { const wr = P.wrOf(C.trackById[id], cat, kind); return wr ? [{ ms: wr, label: 'WR', cls: 'low' }] : []; };
  el.innerHTML = `<section class="tool"><h${level}>${title}</h${level}>
    <div class="tp"><label class="sel"><span class="vh">Track</span><select id="tl-track">${U.trackOptions(id)}</select>${U.icon('giu')}</label><span id="tl-kind">${U.kindSeg(kind)}</span><span id="tl-cat"></span></div>
    <div class="tr"><label class="vh" for="tl-time">Time</label><input id="tl-time" class="huge" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="10"><div id="tl-out" aria-live="polite"></div></div>
    <div id="tl-spec" class="bleed"></div>
    <div class="row" id="tl-act"></div></section>`;
  const inp = $('#tl-time', el), out = $('#tl-out', el);
  const cats = () => { const cs = C.trackById[id].cats.filter((c) => c === 0 || STD[`${id}-${c}${kind}`]); if (!cs.includes(cat)) cat = 0; $('#tl-cat', el).innerHTML = U.catSeg(cat, cs); };
  const draw = (rebuild, live) => {
    const t = C.trackById[id], cuts = C.cutsFor(id, cat, kind), wr = P.wrOf(t, cat, kind);
    if (rebuild) { cats(); inp.value = C.fmt(ms); $('#tl-spec', el).innerHTML = U.spectrum(C.cutsFor(id, cat, kind), ms, { wr, marks: marks(), label: src === 'pb' ? 'PB' : src === 'example' ? 'Example' : 'Time' }); }
    const r = readTime(inp, id, cat, kind, live), act = $('#tl-act', el), spec = $('.spec', el);
    if (!r.ms) { out.innerHTML = `<p class="${r.err ? 'err' : 'hint'}">${r.err || U.DIGITS}</p>`; U.moveNeedle(spec, cuts, null); act.innerHTML = ''; return; }
    ms = r.ms;
    const lv = C.levelOf(cuts, ms), n = C.nextTarget(cuts, ms), rk = C.estimateRank(id, cat, kind, ms), pb = C.getPB(store.view, id, cat, kind);
    out.innerHTML = `<b class="verdict" style="--c:${U.tierColor(lv)}">${C.LEVELS[lv].name}</b><p>${n ? `<b>${C.LEVELS[n.lv].name}</b> needs ${C.fmt(n.cut)}: <b>${C.fmtGap(n.gap, false)}</b> to go.` : 'There is nothing above this.'} ${rk.tail ? '' : `You would be around ${U.ord(rk.rank)} of ${U.num(rk.of)} players in the archive.`}</p>`;
    U.moveNeedle(spec, cuts, ms, { wr, label: src === 'pb' ? 'PB' : src === 'example' ? 'Example' : 'Time' });
    const better = !pb?.ms || ms < pb.ms;
    act.innerHTML = `${src === 'typed' && !store.demo ? `<button type="button" class="pri" id="tl-save">${pb?.ms ? (better ? 'Save the new PB' : 'Correct the PB') : 'Save as PB'}</button>` : ''}<a class="btn" href="#track-${id}">All about this track</a>${src === 'example' ? `<span class="hint">Example: the time that earns ${C.LEVELS[EX].name}. Type in yours.</span>` : ''}`;
  };
  el.onchange = (e) => { if (e.target.id === 'tl-track') { id = e.target.value; pref({ track: id }); load(); draw(true); } else if (e.target === inp) {
    // se il tempo va bene lo schermo e' gia' giusto: ridisegnare ora toglierebbe il pulsante Salva da sotto il dito
    if (C.parseTime(inp.value)) inp.value = C.fmt(C.parseTime(inp.value));
    if (readTime(inp, id, cat, kind).err) draw();
  } };
  inp.oninput = () => { src = 'typed'; draw(false, true); };
  inp.onfocus = () => inp.select();
  inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); };
  el.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.seg === 'kind') { kind = b.dataset.v; pref({ kind }); U.press(el, 'kind', kind); load(); draw(true); } else if (b.dataset.seg === 'cat') { cat = +b.dataset.v; load(); draw(true); } else if (b.id === 'tl-save') { saveTime(id, cat, kind, { ms }); src = 'pb'; draw(true); }
  };
  draw(true);
  return { refresh: () => { if (src !== 'typed') { load(); draw(true); } }, state: () => ({ id, kind, cat, ms, src }), restore: (s) => { if (s && C.trackById[s.id]) { id = s.id; kind = s.kind; cat = s.cat; ms = s.ms; src = s.src; $('#tl-track', el).value = id; U.press(el, 'kind', kind); draw(true); } } };
}

const PART = { b: 'Course and lap', c: 'Course', l: 'Lap' };
/** La media, con la scelta di che cosa contare. own: e' la mia, con il link per aggiungere i tempi che mancano. */
export function avgBlock(m, { title = 'Your average', own = true } = {}) {
  const w = store.prefs.avg, a = m.by[w], l = C.levelName(a.avg), miss = a.of - a.n;
  return `<div class="avgb"><div class="av1"><div class="avh"><p>${title}</p>${U.avgSeg(w)}</div><strong style="--c:${U.tierColor(l.i)};--n:${l.name.length}">${l.name}</strong><p class="hint">${U.num(a.avg, 2)} points: 0 is God, 33 is Newbie. ${U.AVG[w][1]}.</p></div>
    <dl>${Object.keys(PART).filter((k) => k !== w).map((k) => `<div><dt>${PART[k]}</dt><dd>${U.lv(C.levelName(m.by[k].avg).i)}<small>${U.num(m.by[k].avg, 2)}</small></dd></div>`).join('')}
    <div><dt>Times entered</dt><dd>${a.n} of ${a.of}${own && miss ? '<small><a href="#pb">fill in the rest</a></small>' : ''}</dd></div>${miss && a.has != null ? `<div><dt>On entered times</dt><dd>${U.lv(C.levelName(a.has).i)}<small>${U.num(a.has, 2)}</small></dd></div>` : !miss && w !== 'l' ? `<div><dt>Total of 32 courses</dt><dd>${C.fmt(m.total)}</dd></div>` : ''}</dl></div>`;
}

export default {
  title: 'Dashboard',
  render(el) {
    const s = store.view, cat = store.prefs.cat, has = !C.isEmpty(s), sm = C.summary(s, cat);
    const near = C.suggestions(s, cat).slice(0, 5), last = C.allHistory(s).slice(0, 5);
    el.innerHTML = `<div id="pl-tool"></div>
      ${has ? '<section id="pl-avg"></section>' : ''}
      <section class="sgs"><h2>${has ? 'Your spectrogram' : 'Your times light up the spectrogram'}</h2>
        <p class="lead">Every row is a track: course on top, lap below. The further right the light goes, the higher the standard.</p>
        ${P.spectrogram(s, cat)}${U.tierScale()}
        ${has ? '' : store.waiting ? P.noData('') : `<div class="row"><a class="pri" href="#pb">Enter your times</a>${P.demoBtn}</div>`}</section>
      ${near.length ? `<section class="cols"><div><h2>Closest targets</h2><ul class="tgs">${near.map((x) => P.targetRow(x, cat)).join('')}</ul><a class="more" href="#goals">All goals ${U.icon('dx')}</a></div>
        <div><h2>Your progress</h2>${U.bars([5, 4, 3, 2, 1, 0].map((t) => { const l = t === 0 ? 0 : t * 4; return { label: C.LEVELS[l].name, value: sm.upTo[l], color: C.TIERS[t].c, note: `${sm.upTo[l]}/64`, go: `checklist-${C.LEVELS[l].code.toLowerCase()}` }; }), 64)}<a class="more" href="#checklist">Open the checklist ${U.icon('dx')}</a>
        ${last.length ? `<h2>Latest PBs</h2><ul class="lst">${last.map((h) => { const t = C.trackById[h.id], k = h.k[1]; return `<li><a href="#track-${h.id}"><b>${U.tn(t)}</b><small>${k === 'c' ? 'Course' : 'Lap'}, ${U.ago(h.d)}</small></a><span class="n">${C.fmt(h.ms)}</span>${U.tile(C.levelOf(C.cutsFor(h.id, +h.k[0], k), h.ms))}</li>`; }).join('')}</ul>` : ''}</div></section>` : ''}
      <section class="jump"><h2>Where to next</h2><nav>${[['friends', 'Find your friends', 'Search a username and see all their times'], ['standards', 'Browse the standards', '33 levels, 32 tracks, course and lap'], ['checklist', 'Go through the checklist', 'See what is done and what is left'], ['training', 'Train', 'Log your attempts and watch your consistency'], ['rivals', 'Compare your times', 'With a friend, the world records or a whole standard'], ['card', 'Make your card', 'An image with your results']].map(([g, a, b]) => `<a href="#${g}">${U.icon(g)}<span><b>${a}</b><small>${b}</small></span></a>`).join('')}</nav></section>`;
    const avg = () => { if (has) $('#pl-avg', el).innerHTML = `${avgBlock(sm)}<div class="bleed">${U.avgSpectrum(sm.by[store.prefs.avg].avg)}</div>`; };
    avg();
    const t = tool($('#pl-tool', el));
    return { hot: () => ({ tool: t.state() }), restore: (x) => t.restore(x.tool), update: (w) => { if (w === 'avg') { avg(); return true; } if (w === 'data' && document.activeElement?.id === 'tl-time') return true; return false; } };
  },
};
