import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store, act, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import { openTime } from '../dialogs.js?v=22a1184d';
const { $ } = U;
const st = { tab: 'vicini', target: null, n: 12, dare: null };

export function pinGoal(spec) {
  const [track, kind, lv] = spec.split('|'), s = store.state;
  if (s.goals.some((g) => !g.done && g.track === track && g.kind === kind && g.lv === +lv)) { U.toast('It is already one of your goals'); return; }
  const id = `${track}${kind}${lv}-${Date.now().toString(36)}`;
  act({ type: 'goal.add', goal: { id, track, kind, cat: store.prefs.cat, lv: +lv, d: C.dayOf(), done: null } });
  U.toast(`Goal pinned: ${C.LEVELS[+lv].name}, ${C.trackName(C.trackById[track], U.names.lang)}`, { undo: () => act({ type: 'goal.del', id }) });
}
const goalRow = (g) => {
  const t = C.trackById[g.track], cut = C.cutsFor(g.track, g.cat, g.kind)[g.lv], pb = C.getPB(store.view, g.track, g.cat, g.kind);
  return `<li class="gl${g.done ? ' ok' : ''}" style="--c:${U.tierColor(g.lv)}"><a href="#track-${g.track}"><b>${C.LEVELS[g.lv].name}, ${U.tn(t)}</b><small>${g.kind === 'c' ? 'Course' : 'Lap'}: ${C.fmt(cut)}${g.done ? `, reached on ${U.day(g.done)}` : pb?.ms ? `, ${C.fmtGap(Math.max(0, pb.ms - cut), false)} to go` : ', no time'}</small></a>${g.done ? U.icon('ok') : `<a class="ib" href="#training-${g.track}-${g.kind}-${g.lv}" aria-label="Train">${U.icon('training')}</a>`}<button type="button" class="ib" data-gdel="${g.id}" aria-label="Remove the goal">${U.icon('x')}</button></li>`;
};
function pickDare(cat) {
  const s = store.view, all = C.suggestions(s, cat, Math.random() < 0.3 ? 'tier' : 'near');
  if (all.length) { const pool = all.slice(0, Math.max(8, Math.ceil(all.length / 2))); return pool[Math.floor(Math.random() * pool.length)]; }
  const t = TRACKS[Math.floor(Math.random() * 32)]; return { id: t.id, kind: 'c', lv: 24 + Math.floor(Math.random() * 6), from: 33, fresh: true };
}

export default {
  title: 'Goals',
  render(el) {
    const cat = () => store.prefs.cat;
    el.innerHTML = `${U.head('Goals', 'Where it pays to push right now, worked out from your times.')}<div id="ob-g"></div><div class="bar-f">${U.seg('tab', [['vicini', 'Closest'], ['fascia', 'Next tier'], ['mancanti', 'No time'], ['piano', 'Plan'], ['sfida', 'Challenge']], st.tab, 'What to show')}${U.catPick(cat())}</div><div id="ob-b"></div>`;
    const draw = () => {
      const s = store.view, gs = s.goals || [], open = gs.filter((g) => !g.done), done = gs.filter((g) => g.done).slice(-5);
      $('#ob-g', el).innerHTML = gs.length ? `<section><h2>Your goals<small>${open.length} open</small></h2><ul class="gls">${[...open, ...done].map(goalRow).join('')}</ul></section>` : '';
      const b = $('#ob-b', el), any = C.summary(s, cat()).rows.some((r) => r.pb?.ms);
      if (st.tab === 'sfida') {
        st.dare ||= pickDare(cat());
        const d = st.dare, t = C.trackById[d.id], cut = C.cutsFor(d.id, cat(), d.kind)[d.lv];
        b.innerHTML = `<div class="dare" style="--c:${U.tierColor(d.lv)}"><p>${U.tn(t)}, ${d.kind === 'c' ? 'course' : 'single lap'}</p><strong>${C.LEVELS[d.lv].name}</strong><p class="huge">${C.fmt(cut)}</p><p>${d.fresh ? 'A random track to start on.' : `You start from ${C.fmt(d.ms)}: take off ${C.fmtGap(d.gap, false)}.`}</p><div class="row"><a class="pri" href="#training-${d.id}-${d.kind}-${d.lv}">Accept the challenge</a><button type="button" class="btn" data-dare>${U.icon('caso')}Another one</button><button type="button" class="btn" data-pin="${d.id}|${d.kind}|${d.lv}">${U.icon('pin')}Pin it</button></div></div>`; return;
      }
      if (st.tab === 'mancanti') {
        const m = C.missing(s, cat());
        b.innerHTML = m.length ? `<p class="lead">${U.plural(m.length, 'empty box', 'empty boxes')}. An empty box counts as Newbie, 33 points: filling it is the quickest way to raise your average.</p><div class="miss">${TRACKS.filter((t) => m.some((x) => x.id === t.id)).map((t) => `<div><a href="#track-${t.id}">${U.tn(t)}</a>${m.filter((x) => x.id === t.id).map((x) => `<button type="button" class="btn" data-new="${t.id}|${x.kind}">${U.icon('piu')}${x.kind === 'c' ? 'Course' : 'Lap'}</button>`).join('')}</div>`).join('')}</div>` : '<p class="none">You have a time in all 64 boxes.</p>'; return;
      }
      if (!any) { b.innerHTML = P.noData('Add some of your times and the records closest to their next standard show up here.'); return; }
      if (st.tab === 'piano') {
        const sm = C.summary(s, cat()), curT = C.levelName(sm.avg).i;
        if (st.target == null || st.target >= curT) st.target = Math.max(0, Math.ceil((curT - 4) / 4) * 4);
        const p = C.plan(s, cat(), st.target);
        b.innerHTML = `<div class="bar-f"><label class="sel"><span class="vh">Average to reach</span><select id="ob-t">${U.levelOptions(st.target, 0, Math.max(0, curT - 1))}</select>${U.icon('giu')}</label></div><p class="lead">From an average of ${U.num(sm.avg, 2)} to ${C.LEVELS[st.target].name}: ${U.plural(p.steps.length, 'record', 'records')} to improve. The plan picks the steps that the most players in the archive have managed.</p><ul class="tgs">${p.steps.map((x) => (x.ms == null ? `<li class="tg" style="--c:${U.tierColor(x.to)}"><a href="#track-${x.id}"><b>${U.tn(C.trackById[x.id])}</b><small>${x.kind === 'c' ? 'Course' : 'Lap'}, ${x.from === 33 ? 'no time' : 'marked by hand'}: get to ${C.LEVELS[x.to].name}</small></a><span class="gp"><b>${C.fmt(x.cut)}</b><small>time to set</small></span><button type="button" class="ib" data-pin="${x.id}|${x.kind}|${x.to}" aria-label="Pin as a goal">${U.icon('pin')}</button></li>` : P.targetRow({ ...x, lv: x.to }, cat()))).join('')}</ul>`; return;
      }
      const list = C.suggestions(s, cat(), st.tab === 'fascia' ? 'tier' : 'near');
      b.innerHTML = list.length ? `<p class="lead">${st.tab === 'fascia' ? 'How much is left to get into the tier above, closest first.' : 'The records with the least left to their next standard, in proportion to the time.'}</p><ul class="tgs">${list.slice(0, st.n).map((x) => P.targetRow(x, cat())).join('')}</ul>${list.length > st.n ? '<button type="button" class="btn" data-more>Show all</button>' : ''}` : '<p class="none">All God. There is nothing left to reach.</p>';
    };
    draw();
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seg === 'tab') { st.tab = b.dataset.v; st.n = 12; U.press(el, 'tab', st.tab); draw(); } else if (b.dataset.more != null) { st.n = 99; draw(); } else if (b.dataset.dare != null) { st.dare = pickDare(cat()); draw(); } else if (b.dataset.new) { const [id, kind] = b.dataset.new.split('|'); openTime({ id, kind }); } else if (b.dataset.gdel) act({ type: 'goal.del', id: b.dataset.gdel });
    };
    U.onCat(el, (c) => { pref({ cat: c }); st.dare = null; draw(); });
    el.onchange = (e) => { if (e.target.id === 'ob-t') { st.target = +e.target.value; draw(); } };
    return { update: () => { draw(); return true; } };
  },
};
