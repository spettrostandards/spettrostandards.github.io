import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
const { $, $$ } = U;

const st = { view: 'livello', lv: 13, sort: 'gioco', q: '', kind: 'c' };
const status = (pb, i, cut) => (!pb ? '' : pb.lv <= i ? `<span class="good">${U.icon('ok')}</span>` : pb.ms != null ? `<span class="gap">−${C.fmtGap(pb.ms - cut, false)}</span>` : '');

function byLevel(cat) {
  const i = st.lv, s = store.view, q = C.norm(st.q);
  let rows = TRACKS.map((t) => {
    const cc = C.cutsFor(t.id, cat, 'c')[i], cl = C.cutsFor(t.id, cat, 'l')[i], pc = C.getPB(s, t.id, cat, 'c'), pl = C.getPB(s, t.id, cat, 'l');
    const rc = C.rarity(C.stdKey(t.id, cat, 'c'), i), rl = C.rarity(C.stdKey(t.id, cat, 'l'), i);
    const g = (p, c) => (!p || p.lv <= i || p.ms == null ? Infinity : (p.ms - c) / p.ms);
    return { t, cc, cl, pc, pl, rc, rl, gap: Math.min(g(pc, cc), g(pl, cl)) };
  });
  if (q) rows = rows.filter((r) => C.norm([r.t.a, r.t.en, r.t.it, r.t.con, C.CUPS[r.t.cup].it, C.CUPS[r.t.cup].en].join(' ')).includes(q));
  if (st.sort === 'vicini') rows.sort((a, b) => a.gap - b.gap); else if (st.sort === 'rari') rows.sort((a, b) => a.rc.pct - b.rc.pct);
  const done = C.summary(s, cat).upTo[i];
  let cup = -1;
  return `<div class="sum"><strong style="--c:${U.tierColor(i)}">${C.LEVELS[i].name}</strong><p>${done ? `You have done <b>${done} of 64</b>.` : 'The time shown is enough: match it and the standard is yours.'} ${i === 0 ? 'It is the highest level there is.' : ''}</p></div>
    <table class="std"><thead><tr><th scope="col">Track</th><th scope="col">Course</th><th scope="col">Lap</th><th scope="col" class="w">Players, course</th><th scope="col" class="w">Players, lap</th></tr></thead><tbody>${rows.map((r) => {
    const h = st.sort === 'gioco' && r.t.cup !== cup ? `<tr class="cuprow"><th colspan="5" scope="rowgroup">${U.cupIcon(r.t.cup)}${C.CUPS[r.t.cup].en}</th></tr>` : ''; cup = r.t.cup;
    return `${h}<tr><th scope="row"><a href="#track-${r.t.id}">${U.tn(r.t)}</a><small>${r.t.a}</small></th><td class="t${r.pc?.lv <= i ? ' ok' : ''}" style="--c:${U.tierColor(i)}">${C.fmt(r.cc)}${status(r.pc, i, r.cc)}</td><td class="t${r.pl?.lv <= i ? ' ok' : ''}" style="--c:${U.tierColor(i)}">${C.fmt(r.cl)}${status(r.pl, i, r.cl)}</td><td class="w">${P.pct(r.rc)}</td><td class="w">${P.pct(r.rl)}</td></tr>`;
  }).join('') || `<tr><td colspan="5" class="none">No track matches “${U.esc(st.q)}”.</td></tr>`}</tbody></table>`;
}
function full(cat) {
  const k = st.kind, s = store.view;
  return `<p class="lead">Every ${k === 'c' ? 'course' : 'lap'} cutoff. Scroll sideways to reach the lower levels. The filled cell is your level.</p><div class="scroll wide" tabindex="0" role="region" aria-label="Full table of the standards"><table class="board"><thead><tr><th scope="col">Track</th>${C.LEVELS.slice(0, 33).map((l) => `<th scope="col" style="--c:${U.tierColor(l.i)}">${l.name}</th>`).join('')}</tr></thead><tbody>${TRACKS.map((t) => { const cuts = C.cutsFor(t.id, cat, k), pb = C.getPB(s, t.id, cat, k); return `<tr><th scope="row"><a href="#track-${t.id}">${t.a}</a></th>${cuts.map((c, i) => `<td class="${pb ? (pb.lv === i ? 'here' : pb.lv < i ? 'ok' : '') : ''}" style="--c:${U.tierColor(i)}">${C.fmt(c)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}

export default {
  title: 'Standards',
  render(el, arg) {
    if (arg) { const l = C.LEVELS.find((x) => x.code.toLowerCase() === arg); if (l && l.i < 33) { st.lv = l.i; st.view = 'livello'; } }
    const cat = () => store.prefs.cat;
    el.innerHTML = `${U.head('Standards', '33 levels for 32 tracks, for the whole course and for the single lap. The cutoffs come from the Mario Kart Wii Players\' Page.')}
      <div class="bar-f">${U.seg('view', [['livello', 'By level'], ['pista', 'By track'], ['tutto', 'Full table']], st.view, 'View')}</div><div id="sd-f"></div><div id="sd-b"></div>`;
    const f = $('#sd-f', el), b = $('#sd-b', el);
    const filters = () => {
      f.innerHTML = st.view === 'livello' ? `<div class="lvp">${U.levelPicker(st.lv, U.catPick(cat()))}</div><div class="bar-f"><label class="fi">${U.icon('cerca')}<span class="vh">Filter the tracks</span><input id="sd-q" type="search" placeholder="Filter the tracks" value="${U.esc(st.q)}" autocomplete="off"></label>${U.pick('sd-sort', [['gioco', 'In order'], ['vicini', 'Closest'], ['rari', 'Rarest']], st.sort, 'Sort')}</div>`
        : st.view === 'pista' ? `<div class="bar-f"><label class="sel"><span class="vh">Track</span><select id="sd-track">${U.trackOptions(store.prefs.track)}</select>${U.icon('giu')}</label><a class="btn" href="#track-${store.prefs.track}" id="sd-open">Open the track</a>${U.catPick(cat())}</div>` : `<div class="bar-f">${U.kindSeg(st.kind)}${U.catPick(cat())}</div>`;
    };
    const body = () => { b.innerHTML = st.view === 'livello' ? byLevel(cat()) : st.view === 'pista' ? P.ladder(store.prefs.track, cat()) : full(cat()); };
    filters(); body();
    el.onclick = (e) => {
      const x = e.target.closest('button'); if (!x) return;
      if (x.dataset.tier != null) { const s = C.LEVELS[st.lv].s || 'A'; st.lv = U.levelFrom(+x.dataset.tier, s); filters(); body(); } else if (x.dataset.seg === 'letter') { st.lv = U.levelFrom(C.LEVELS[st.lv].t, x.dataset.v); U.press(f, 'letter', x.dataset.v); body(); } else if (x.dataset.seg === 'view') { st.view = x.dataset.v; U.press(el, 'view', st.view); filters(); body(); } else if (x.dataset.seg === 'kind') { st.kind = x.dataset.v; U.press(f, 'kind', st.kind); body(); }
    };
    U.onCat(el, (c) => { pref({ cat: c }); body(); });
    el.oninput = (e) => { if (e.target.id === 'sd-q') { st.q = e.target.value; body(); } };
    el.onchange = (e) => { if (e.target.id === 'sd-sort') { st.sort = e.target.value; body(); } else if (e.target.id === 'sd-track') { pref({ track: e.target.value }); $('#sd-open', f).href = `#track-${e.target.value}`; body(); } };
    return { update: () => { body(); return true; } };
  },
};
