import * as C from '../core.js?v=22a1184d';
import { store, act } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
const { $ } = U;
let track = '', n = 60;

export default {
  title: 'History',
  render(el) {
    el.innerHTML = `${U.head('History', 'Every PB you have logged, newest first.')}<div class="bar-f"><label class="sel"><span class="vh">Track</span><select id="so-t"><option value="">All tracks</option>${U.trackOptions(track)}</select>${U.icon('giu')}</label></div><div id="so-b"></div>`;
    const draw = () => {
      const all = C.allHistory(store.view), l = track ? all.filter((x) => x.id === track) : all, b = $('#so-b', el);
      if (!all.length) { b.innerHTML = P.noData('The times you save end up here, each with its date.'); return; }
      const now = new Date(), ms = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return C.dayOf(d).slice(0, 7); });
      const cnt = ms.map((m) => l.filter((x) => x.d.startsWith(m)).length), max = Math.max(1, ...cnt), days = new Set(l.map((x) => x.d)).size;
      let cur = '';
      b.innerHTML = `<dl class="kpi"><div><dt>PBs logged</dt><dd>${U.num(l.length)}</dd></div><div><dt>Days with a PB</dt><dd>${days}</dd></div><div><dt>Latest</dt><dd>${l[0] ? U.ago(l[0].d) : '–'}</dd></div></dl>
        <figure class="mon" role="img" aria-label="PBs per month over the last 12 months">${ms.map((m, i) => `<div><b>${cnt[i] || ''}</b><i style="height:${((100 * cnt[i]) / max).toFixed(1)}%"></i><span>${U.month(m + '-01').slice(0, 3)}</span></div>`).join('')}</figure>
        ${l.slice(0, n).map((x) => {
          const t = C.trackById[x.id], k = x.k[1], c = +x.k[0], cuts = C.cutsFor(x.id, c, k), prev = all.filter((y) => y.id === x.id && y.k === x.k && y.ms > x.ms).sort((p, q) => p.ms - q.ms)[0], h = x.d.slice(0, 7) !== cur ? `${cur ? '</ul>' : ''}<h2>${U.month(x.d)}</h2><ul class="lst">` : ''; cur = x.d.slice(0, 7);
          return `${h}<li><a href="#track-${x.id}"><b>${U.tn(t)}</b><small>${k === 'c' ? 'Course' : 'Lap'}${c ? `, ${U.catName(c)}` : ''}, ${U.day(x.d)}</small></a><span class="n">${C.fmt(x.ms)}${prev ? `<small class="good">${C.fmtGap(x.ms - prev.ms)}</small>` : ''}</span>${U.tile(C.levelOf(cuts, x.ms))}${store.demo ? '' : `<button type="button" class="ib" data-h="${x.id}|${x.k}|${x.ms}|${x.d}" aria-label="Remove from history">${U.icon('x')}</button>`}</li>`;
        }).join('')}${l.length ? '</ul>' : '<p class="none">No PBs on this track.</p>'}${l.length > n ? '<button type="button" class="btn" data-more>Show more</button>' : ''}`;
    };
    draw();
    $('#so-t', el).onchange = (e) => { track = e.target.value; n = 60; draw(); };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.more != null) { n += 100; draw(); } else if (b.dataset.h) { const [id, k, ms, d] = b.dataset.h.split('|'), old = store.state.tracks[id]; act({ type: 'history.del', id, k, ms: +ms, d }); U.toast('Removed from your history. Your current PB stays.', { undo: () => act({ type: 'track', id, track: old }) }); } };
    return { update: () => { draw(); return true; } };
  },
};
