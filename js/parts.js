// Blocchi condivisi tra piu' pagine.
import * as C from './core.js?v=22a1184d';
import { TRACKS, COUNTS } from './data.js?v=22a1184d';
import { store } from './store.js?v=22a1184d';
import * as U from './ui.js?v=22a1184d';

export const wrOf = (t, cat, kind) => (kind === 'c' ? (t.wr[cat] || (cat === 1 ? null : t.wr[0]) || t.wr[0])[0] : null);

/** Scala verticale con tutte le soglie di una pista. */
export function ladder(id, cat, state = store.view) {
  const cc = C.cutsFor(id, cat, 'c'), cl = C.cutsFor(id, cat, 'l'), pc = C.getPB(state, id, cat, 'c'), pl = C.getPB(state, id, cat, 'l');
  const kc = C.stdKey(id, cat, 'c'), kl = C.stdKey(id, cat, 'l');
  const cell = (cuts, pb, i) => {
    const ok = pb && pb.lv <= i, here = pb && pb.lv === i;
    return `<td class="t${ok ? ' ok' : ''}${here ? ' here' : ''}">${C.fmt(cuts[i])}${here ? '<b class="vh"> your level</b>' : ''}</td>`;
  };
  return `<div class="scroll"><table class="ladder"><thead><tr><th scope="col">Standard</th><th scope="col">Course</th><th scope="col">Lap</th><th scope="col" class="w">Players, course</th><th scope="col" class="w">Players, lap</th></tr></thead><tbody>${C.LEVELS.slice(0, 33).map((l, i) => {
    const rc = C.rarity(kc, i), rl = C.rarity(kl, i), edge = i === 0 || (i - 1) % 4 === 0;
    return `<tr class="${edge ? 'edge' : ''}" style="--c:${U.tierColor(i)}"><th scope="row">${U.lv(i)}</th>${cell(cc, pc, i)}${cell(cl, pl, i)}<td class="w r"><i style="width:${rc.pct.toFixed(1)}%"></i><span>${pct(rc)}</span></td><td class="w r"><i style="width:${rl.pct.toFixed(1)}%"></i><span>${pct(rl)}</span></td></tr>`;
  }).join('')}</tbody></table></div>`;
}
export const pct = (r) => (r.n === 0 ? 'nobody' : r.pct < 1 ? `${U.num(r.pct, 1)}%` : `${Math.round(r.pct)}%`);

/** Riga di una pista con le due strisce, gara e giro. */
export function trackRow(t, cat, state = store.view) {
  const c = C.getPB(state, t.id, cat, 'c'), l = C.getPB(state, t.id, cat, 'l');
  return `<a class="tk" href="#track-${t.id}"><span class="tn"><b>${U.tn(t)}</b><small>${t.a}</small></span>
    <span class="ts">${U.strip(C.cutsFor(t.id, cat, 'c'), c, { wr: wrOf(t, cat, 'c') })}${U.strip(C.cutsFor(t.id, cat, 'l'), l)}</span>
    <span class="tl">${c ? U.tile(c.lv, { decl: c.decl, label: 'Course' }) : U.tile(33, { none: true, label: 'Course' })}${l ? U.tile(l.lv, { decl: l.decl, label: 'Lap' }) : U.tile(33, { none: true, label: 'Lap' })}</span></a>`;
}

/** Riga di un bersaglio: quanto manca al prossimo standard. */
export function targetRow(s, cat, { pin = true } = {}) {
  const t = C.trackById[s.id], w = Math.max(3, 100 - Math.min(97, s.pct * 40));
  return `<li class="tg" style="--c:${U.tierColor(s.lv)}"><a href="#track-${s.id}"><b>${U.tn(t)}</b><small>${s.kind === 'c' ? 'Course' : 'Lap'}, ${C.LEVELS[s.from].name} to ${C.LEVELS[s.lv].name}</small></a>
    <span class="gp"><b>${C.fmtGap(-s.gap)}</b><small>down to ${C.fmt(s.cut)}</small></span><i class="gb"><i style="width:${w}%"></i></i>
    ${pin ? `<button type="button" class="ib" data-pin="${s.id}|${s.kind}|${s.lv}" aria-label="Pin as a goal" title="Pin as a goal">${U.icon('pin')}</button>` : ''}<a class="ib" href="#training-${s.id}-${s.kind}-${s.lv}" aria-label="Train on this target" title="Train on this target">${U.icon('training')}</a></li>`;
}

/** Spettrogramma: 32 piste per gara e giro, accese fino al tuo tempo. */
export function spectrogram(state, cat) {
  return `<div class="sg" role="group" aria-label="Spectrogram">${TRACKS.map((t) => {
    const c = C.getPB(state, t.id, cat, 'c'), l = C.getPB(state, t.id, cat, 'l');
    return `<a href="#track-${t.id}" aria-label="${U.tn(t)}: course ${c ? C.LEVELS[c.lv].name : 'no time'}, lap ${l ? C.LEVELS[l.lv].name : 'no time'}"><span>${t.a}</span><span class="two">${U.strip(C.cutsFor(t.id, cat, 'c'), c, { wr: wrOf(t, cat, 'c') })}${U.strip(C.cutsFor(t.id, cat, 'l'), l)}</span></a>`;
  }).join('')}</div>`;
}

export const demoBtn = '<button type="button" class="btn" data-demo>See it with sample data</button>';
export const noData = (what) => (store.waiting ? '<div class="wait" role="status"><i></i>Loading your data</div>' : U.empty('Still dark', what, `<a class="pri" href="#pb">Enter your times</a>${demoBtn}`));
export const players = () => COUNTS['lc-0c'][0];
