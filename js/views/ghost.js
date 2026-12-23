import * as C from '../core.js?v=2a58e5ff';
import { TRACKS, STD } from '../data.js?v=2a58e5ff';
import { store, act } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import { openTime } from '../dialogs.js?v=2a58e5ff';
const { $ } = U;
let show = 'tutti';

export default {
  title: 'Expert Staff Ghosts',
  render(el) {
    el.innerHTML = `${U.head('Expert Staff Ghosts', 'Nintendo\'s 32 fast ghosts. First you unlock them with a good time, then you beat them.')}<div id="gh-t"></div><div class="bar-f">${U.seg('show', [['tutti', 'All'], ['0', 'To unlock'], ['1', 'To beat'], ['2', 'Beaten']], show, 'Show')}</div><div id="gh-b"></div>
      <p class="note">The unlock times were worked out by the community and can be off by a few tenths. The ghosts are much slower than the high standards: beating the one on Luigi Circuit is worth ${C.LEVELS[C.levelOf(STD['lc-0c'], C.trackById.lc.gx.ms)].name}.</p>`;
    const draw = () => {
      const s = store.view, g = C.ghostSummary(s);
      $('#gh-t', el).innerHTML = `<div class="two gsum"><div class="prog big" style="--c:#fff"><p><strong>${g.unlocked}</strong> of 32 unlocked</p><i><i style="width:${(100 * g.unlocked) / 32}%"></i></i></div><div class="prog big"><p><strong>${g.beaten}</strong> of 32 beaten</p><i><i style="width:${(100 * g.beaten) / 32}%"></i></i></div></div>
        <h2>Rewards for unlocked ghosts</h2><ol class="rew">${C.REWARDS.map((r) => `<li class="${g.unlocked >= r.n ? 'ok' : ''}"><b>${r.n}</b><span>${r.what}</span><small>${r.kind}${r.us ? `, ${r.us} in the US` : ''}</small></li>`).join('')}</ol>`;
      $('#gh-b', el).innerHTML = C.CUPS.map((c, ci) => {
        const ts = TRACKS.filter((t) => t.cup === ci && (show === 'tutti' || C.ghostState(s, t.id).s === +show));
        return ts.length ? `<section class="cupb"><h2>${U.cupIcon(ci)}${c.en}</h2>${ts.map((t) => {
          const x = C.ghostState(s, t.id), lv = C.levelOf(STD[t.id + '-0c'], t.gx.ms), a1 = x.auto >= 1, a2 = x.auto === 2;
          const msg = x.ms == null ? 'No time entered' : a2 ? `Beaten by ${C.fmtGap(t.gx.ms - x.ms, false)}` : a1 ? `${C.fmtGap(x.ms - t.gx.ms, false)} more to beat it` : `${C.fmtGap(x.ms - t.un, false)} more to unlock it`;
          return `<div class="gr s${x.s}"><a class="gn" href="#track-${t.id}"><b>${U.tn(t)}</b><small>${t.gx.c}, ${t.gx.v}. Worth ${C.LEVELS[lv].name.replace(' ', '&nbsp;')}</small></a>
            <dl><div><dt>Staff</dt><dd>${C.fmt(t.gn.ms)}</dd></div><div><dt>Unlock</dt><dd>${C.fmt(t.un)}</dd></div><div><dt>Expert</dt><dd><b>${C.fmt(t.gx.ms)}</b></dd></div><div><dt>You</dt><dd>${x.ms ? C.fmt(x.ms) : `<button type="button" class="lk" data-new="${t.id}">add</button>`}</dd></div></dl>
            <div class="gc"><label><input type="checkbox" data-g="${t.id}" data-s="1" ${x.s >= 1 ? 'checked' : ''} ${a1 ? 'disabled' : ''}>Unlocked</label><label><input type="checkbox" data-g="${t.id}" data-s="2" ${x.s === 2 ? 'checked' : ''} ${a2 ? 'disabled' : ''}>Beaten</label><small>${msg}</small></div></div>`;
        }).join('')}</section>` : '';
      }).join('') || '<p class="none">No ghosts in this group.</p>';
    };
    draw();
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.seg) { show = b.dataset.v; U.press(el, 'show', show); draw(); } else if (b.dataset.new) openTime({ id: b.dataset.new, cat: 0, kind: 'c' }); };
    el.onchange = (e) => { const i = e.target; if (!i.dataset.g) return; const s = +i.dataset.s; act({ type: 'ghost', id: i.dataset.g, s: i.checked ? s : s - 1 }); };
    return { update: () => { draw(); return true; } };
  },
};
