import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import { tool } from './plancia.js?v=22a1184d';
const { $ } = U;

/** Tempo che su un'altra pista vale esattamente lo stesso punto della scala. */
export function equivalent(from, to, ms) {
  const lv = C.levelOf(from, ms);
  if (lv >= 33) return null;
  if (lv === 0) return Math.round(to[0] * (ms / from[0]));
  const f = (ms - from[lv - 1]) / (from[lv] - from[lv - 1]);
  return Math.round(to[lv - 1] + f * (to[lv] - to[lv - 1]));
}

export default {
  title: 'Calculator',
  render(el) {
    el.innerHTML = `<div id="ca-t"></div>
      <section><h2>The same level on the other tracks</h2><p class="lead">The time you would need elsewhere to match the one above.</p><div id="ca-e"></div></section>
      <section class="cols"><div><h2>Laps and splits</h2><p class="lead">Enter the laps you have done and see what the rest of the run needs.</p>
        <div class="two"><label class="f"><span>Track</span><select id="cs-t">${U.trackOptions(store.prefs.track)}</select></label><label class="f"><span>Standard to get</span><select id="cs-l">${U.levelOptions(16)}</select></label></div>
        <div class="three">${[1, 2, 3].map((i) => `<label class="f"><span>Lap ${i}</span><input id="cs-${i}" class="time" inputmode="numeric" autocomplete="off" placeholder="–"></label>`).join('')}</div><div id="cs-o" aria-live="polite"></div></div>
      <div><h2>If you improved this record</h2><p class="lead">Try a level and see how your average changes.</p>
        <div class="two"><label class="f"><span>Track</span><select id="cm-t">${U.trackOptions(store.prefs.track)}</select></label><label class="f"><span>Record</span><select id="cm-k"><option value="c">Course</option><option value="l">Lap</option></select></label></div><label class="f"><span>New level</span><select id="cm-l">${U.levelOptions(12)}</select></label><div id="cm-o" aria-live="polite"></div></div></section>`;
    const t = tool($('#ca-t', el), { title: 'Calculator' });
    const eq = () => {
      const s = t.state(), from = C.cutsFor(s.id, s.cat, s.kind);
      if (!s.ms || C.levelOf(from, s.ms) > 32) { $('#ca-e', el).innerHTML = '<p class="none">Enter a time worth at least Beginner D.</p>'; return; }
      $('#ca-e', el).innerHTML = `<div class="eq">${TRACKS.filter((x) => x.id !== s.id).map((x) => { const to = C.cutsFor(x.id, 0, s.kind), ms = equivalent(from, to, s.ms), pb = C.getPB(store.view, x.id, 0, s.kind); return `<a href="#track-${x.id}"><span>${U.tn(x)}</span><b>${C.fmt(ms)}</b>${pb?.ms ? `<small class="${pb.ms <= ms ? 'good' : 'gap'}">${pb.ms <= ms ? 'ahead' : C.fmtGap(ms - pb.ms)}</small>` : ''}</a>`; }).join('')}</div>`;
    };
    const splits = () => {
      const id = $('#cs-t', el).value, lv = +$('#cs-l', el).value, cuts = C.cutsFor(id, 0, 'c'), cut = cuts[lv], ls = [1, 2, 3].map((i) => { const ms = C.parseTime($(`#cs-${i}`, el).value); return ms >= 10000 ? ms : null; }), got = ls.filter(Boolean), sum = got.reduce((a, b) => a + b, 0), left = 3 - got.length, o = $('#cs-o', el);
      if (!got.length) { o.innerHTML = `<p class="res">${U.lv(lv)} <b>${C.fmt(cut)}</b><small>an average of ${C.fmt(Math.floor(cut / 3))} per lap</small></p>`; return; }
      if (!left) { const l = C.levelOf(cuts, sum); o.innerHTML = `<p class="res">${U.lv(l)} <b>${C.fmt(sum)}</b><small>${sum <= cut ? `${C.fmtGap(cut - sum, false)} under ${C.LEVELS[lv].name}` : `${C.fmtGap(sum - cut, false)} short of ${C.LEVELS[lv].name}`}. With three laps like your best one: ${C.fmt(Math.min(...got) * 3)}</small></p>`; return; }
      const need = Math.floor((cut - sum) / left), god = C.cutsFor(id, 0, 'l')[0];
      o.innerHTML = `<p class="res">${U.lv(lv)} <b>${need > 0 ? C.fmt(need) : 'No longer possible'}</b><small>${need > 0 ? `${left === 1 ? 'on the last lap' : 'on average over the two laps left'}${need < god ? '. That is faster than the God lap: this run will not get there' : ''}` : 'you are already over the total time'}</small></p>`;
    };
    const media = () => {
      const s = store.view, cat = store.prefs.cat, sm = C.summary(s, cat), id = $('#cm-t', el).value, k = $('#cm-k', el).value, l = +$('#cm-l', el).value, r = sm.rows.find((x) => x.id === id && x.kind === k), n = sm.avg + (l - r.lv) / 64;
      $('#cm-o', el).innerHTML = `<p class="res">${U.lv(C.levelName(n).i)} <b>${U.num(n, 2)}</b><small>You are at ${U.num(sm.avg, 2)} now. ${r.has ? `Here you have ${C.LEVELS[r.lv].name}` : 'You have no time here yet'}; ${C.LEVELS[l].name} needs ${C.fmt(C.cutsFor(id, cat, k)[l])}</small></p>`;
    };
    eq(); splits(); media();
    el.addEventListener('input', () => { eq(); splits(); media(); });
    el.addEventListener('change', () => { eq(); splits(); media(); });
    el.addEventListener('click', (e) => { if (e.target.closest('.tool button')) eq(); });
    return { hot: () => ({ tool: t.state() }), restore: (x) => { t.restore(x.tool); eq(); }, update: () => { eq(); media(); return true; } };
  },
};
