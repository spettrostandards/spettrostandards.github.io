import * as C from '../core.js?v=22a1184d';
import { store, act, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import { readTime, saveTime, confirmBox } from '../dialogs.js?v=22a1184d';
const { $ } = U;
const KEY = 'spettro.ses';
const keep = (s) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* niente */ } };
let ses = null; try { ses = C.sanitize({ sessions: [JSON.parse(localStorage.getItem(KEY))] }).sessions[0] || null; } catch { /* niente */ }
const mins = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

/** Un punto per tentativo, con la riga del bersaglio e quella del PB. */
function chart(s, target, pb) {
  const tr = s.tries; if (tr.length < 2) return '';
  const W = U.chartW(), H = 230, L = 74, R = 14, T = 14, B = 26, lo = Math.min(...tr, target, pb || 9e9), srt = [...tr].sort((a, b) => a - b), hiT = srt[Math.min(srt.length - 1, Math.floor(srt.length * 0.92))], hi = Math.max(hiT, target, pb || 0), pad = Math.max(40, (hi - lo) * 0.1), a = lo - pad, b = hi + pad;
  const X = (i) => L + ((i + 0.5) / tr.length) * (W - L - R), Y = (v) => T + ((Math.min(v, b) - a) / (b - a)) * (H - T - B), cuts = C.cutsFor(s.track, s.cat, s.kind);
  const ref = (v, name) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--mut)" stroke-width="1.500" stroke-dasharray="6 4"/><text x="${W - R}" y="${Y(v) - 6}" text-anchor="end">${name} ${C.fmt(v)}</text>`;
  const showPb = pb && Math.abs(Y(pb) - Y(target)) > 20;
  return `<figure class="ch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr.length} attempts, best ${C.fmt(srt[0])}">${ref(target, C.LEVELS[s.lv]?.name || 'Target')}${showPb ? ref(pb, 'PB') : ''}${tr.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${v === srt[0] ? 6.5 : 4.5}" fill="${U.tierColor(C.levelOf(cuts, v))}" stroke="#07080B" stroke-width="2"><title>Attempt ${i + 1}: ${C.fmt(v)}</title></circle>`).join('')}<text x="${L - 8}" y="${Y(srt[0]) + 4}" text-anchor="end">${C.fmt(srt[0])}</text><text x="${L}" y="${H - 6}">1</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${tr.length} attempts</text></svg></figure>`;
}
const stats = (s, target) => { const x = C.sessionStats(s.tries, target); return `<dl class="kpi"><div><dt>Attempts</dt><dd>${x.n}${s.resets ? `<small>+${s.resets} reset</small>` : ''}</dd></div><div><dt>Best</dt><dd>${C.fmt(x.best)}</dd></div><div><dt>Average</dt><dd>${C.fmt(x.avg)}</dd></div><div><dt>Consistency</dt><dd>${x.n > 1 ? `±${(x.sd / 1000).toFixed(3)}` : '–'}</dd></div><div><dt>On target</dt><dd>${x.hit ?? 0}${x.n ? `<small>${Math.round((100 * (x.hit || 0)) / x.n)}%</small>` : ''}</dd></div></dl>`; };

export default {
  title: 'Training',
  render(el, arg) {
    const want = arg ? arg.split('-') : null;
    const f = { id: store.prefs.track, kind: store.prefs.kind, cat: store.prefs.cat, lv: null };
    if (want && C.trackById[want[0]]) { f.id = want[0]; if (want[1] === 'c' || want[1] === 'l') f.kind = want[1]; if (want[2] && +want[2] < 33) f.lv = +want[2]; }
    const auto = () => { const pb = C.getPB(store.view, f.id, f.cat, f.kind); return pb ? Math.max(0, pb.lv - 1) : 28; };
    const setup = () => {
      if (!C.trackById[f.id].cats.includes(f.cat)) f.cat = 0;
      const lv = f.lv ?? auto(), cut = C.cutsFor(f.id, f.cat, f.kind)[lv], pb = C.getPB(store.view, f.id, f.cat, f.kind);
      return `<section class="setup"><h2>New session</h2><div class="two"><label class="f"><span>Track</span><select id="al-t">${U.trackOptions(f.id)}</select></label><label class="f"><span>Target</span><select id="al-l">${U.levelOptions(lv)}</select></label></div><div class="bar-f">${U.kindSeg(f.kind)}${U.catSeg(f.cat, C.trackById[f.id].cats)}</div><p class="res">${U.lv(lv)} <b>${C.fmt(cut)}</b><small>${pb?.ms ? (pb.ms <= cut ? 'your PB is already under it' : `you start from ${C.fmt(pb.ms)}, ${C.fmtGap(pb.ms - cut, false)} to go`) : 'you have no time here yet'}</small></p><div class="row"><button type="button" class="pri" data-go>Start</button></div></section>`;
    };
    const past = () => {
      const l = [...(store.view.sessions || [])].reverse();
      return l.length ? `<section><h2>Past sessions</h2><ul class="lst ses">${l.slice(0, 40).map((s) => { const x = C.sessionStats(s.tries), cuts = C.cutsFor(s.track, s.cat, s.kind); return `<li><a href="#track-${s.track}"><b>${U.tn(C.trackById[s.track])}</b><small>${s.kind === 'c' ? 'Course' : 'Lap'}, ${U.ago(s.d)}, ${mins(s.t1 - s.t0)}, ${U.plural(x.n, 'attempt', 'attempts')}</small></a><span class="n">${C.fmt(x.best)}<small>average ${C.fmt(x.avg)}</small></span>${x.best ? U.tile(C.levelOf(cuts, x.best)) : ''}<button type="button" class="ib" data-sdel="${s.id}" aria-label="Delete the session">${U.icon('x')}</button></li>`; }).join('')}</ul></section>` : '';
    };
    const live = () => {
      const t = C.trackById[ses.track], cuts = C.cutsFor(ses.track, ses.cat, ses.kind), target = cuts[ses.lv], pb = C.getPB(store.view, ses.track, ses.cat, ses.kind);
      return `<section class="live" style="--c:${U.tierColor(ses.lv)}"><p>${U.tn(t)}, ${ses.kind === 'c' ? 'course' : 'lap'}${ses.cat ? `, ${U.catName(ses.cat)}` : ''}</p><p class="tgt">${U.lv(ses.lv)} <b>${C.fmt(target)}</b></p><form id="al-f" novalidate><label class="vh" for="al-i">Attempt time</label><input id="al-i" class="huge" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="0:00.000" maxlength="10"><button class="pri">Log it</button></form><div id="al-m" aria-live="polite"></div>
        <div class="row"><button type="button" class="btn" data-reset>Reset the run</button><button type="button" class="btn" data-end>End the session</button></div></section>
        ${ses.tries.length || ses.resets ? stats(ses, target) : '<p class="lead">Type the time of each attempt and press Log it. If you beat your PB, it is saved for you.</p>'}${chart(ses, target, pb?.ms)}
        ${ses.tries.length ? `<ol class="tries" reversed>${ses.tries.map((v, i) => [v, i]).reverse().slice(0, 60).map(([v, i]) => `<li><b>${C.fmt(v)}</b><span class="${v <= target ? 'good' : 'gap'}">${C.fmtGap(v - target)}</span>${U.lv(C.levelOf(cuts, v))}<button type="button" class="ib" data-tdel="${i}" aria-label="Remove attempt ${i + 1}">${U.icon('x')}</button></li>`).join('')}</ol>` : ''}`;
    };
    const draw = (focus) => { el.innerHTML = `${U.head('Training', ses ? `Session open for ${mins(Date.now() - ses.t0)}` : 'One track, one target, many attempts. The site keeps count and shows how consistent you are.')}${ses ? live() : setup() + past()}`; if (focus) $('#al-i', el)?.focus(); };
    if (ses && want && (ses.track !== f.id || ses.kind !== f.kind)) U.toast('You already have a session open: end it to change track');
    draw();
    el.onsubmit = (e) => {
      e.preventDefault();
      const i = $('#al-i', el), r = readTime(i, ses.track, ses.cat, ses.kind);
      if (!r.ms) { $('#al-m', el).innerHTML = `<p class="err">${r.err || 'Enter a time'}</p>`; i.focus(); return; }
      ses.tries.push(r.ms); ses.t1 = Date.now(); keep(ses);
      const pb = store.demo ? null : C.getPB(store.state, ses.track, ses.cat, ses.kind);
      if (!store.demo && (!pb?.ms || r.ms < pb.ms)) { const x = saveTime(ses.track, ses.cat, ses.kind, { ms: r.ms }, { quiet: !!pb && false }); if (x.what === 'improved' && x.from && x.to.lv === x.from.lv) U.toast(`New PB: ${C.fmt(r.ms)}, ${C.fmtGap(r.ms - x.from.ms)}`, { undo: x.undo }); }
      draw(true);
    };
    el.onchange = (e) => { if (e.target.id === 'al-t') { f.id = e.target.value; f.lv = null; pref({ track: f.id }); draw(); } else if (e.target.id === 'al-l') { f.lv = +e.target.value; draw(); } };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seg === 'kind') { f.kind = b.dataset.v; f.lv = null; draw(); } else if (b.dataset.seg === 'cat') { f.cat = +b.dataset.v; f.lv = null; draw(); } else if (b.dataset.go != null) { ses = { id: 's' + Date.now().toString(36), track: f.id, cat: f.cat, kind: f.kind, lv: f.lv ?? auto(), d: C.dayOf(), t0: Date.now(), t1: Date.now(), resets: 0, tries: [] }; keep(ses); draw(true); } else if (b.dataset.reset != null) { ses.resets++; keep(ses); draw(true); } else if (b.dataset.tdel != null) { const [v] = ses.tries.splice(+b.dataset.tdel, 1); keep(ses); draw(); U.toast(`Removed ${C.fmt(v)}`); } else if (b.dataset.end != null) {
        if (ses.tries.length) { const s = { ...ses, t1: Date.now() }; act({ type: 'session.save', session: s }); const x = C.sessionStats(s.tries); U.toast(`Session saved: ${U.plural(x.n, 'attempt', 'attempts')}, best ${C.fmt(x.best)}`); }
        ses = null; keep(null); if (location.hash.startsWith('#training-')) history.replaceState(null, '', '#training'); f.lv = null; draw();
      } else if (b.dataset.sdel && await confirmBox('Delete the session?', 'The PBs you set during it stay.', 'Delete', true)) act({ type: 'session.del', id: b.dataset.sdel });
    };
    return { update: () => { if (ses) return true; draw(); return true; } };
  },
};
