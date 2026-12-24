import * as C from '../core.js?v=22a1184d';
import { store } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
const { $ } = U;
let show = 'tutti';

export default {
  title: 'Trophies',
  render(el) {
    el.innerHTML = `${U.head('Trophies', 'They light up by themselves as you enter your times.')}<div id="tr-s"></div><div class="bar-f">${U.seg('show', [['tutti', 'All'], ['fatti', 'Earned'], ['fare', 'To earn']], show, 'Show')}</div><div id="tr-b"></div>`;
    const draw = () => {
      const a = C.achievements(store.view, 0), done = a.filter((x) => x.done).length, near = a.filter((x) => !x.done && x.have).sort((p, q) => q.have / q.need - p.have / p.need)[0];
      $('#tr-s', el).innerHTML = `<div class="prog big"><p><strong>${done}</strong> of ${a.length} trophies${near ? `. Closest: <b>${near.name}</b>, ${near.have}/${near.need}` : ''}</p><i><i style="width:${(100 * done) / a.length}%"></i></i></div>`;
      const l = a.filter((x) => show === 'tutti' || (show === 'fatti') === x.done);
      $('#tr-b', el).innerHTML = [...new Set(l.map((x) => x.group))].map((g) => `<section><h2>${g}<small>${a.filter((x) => x.group === g && x.done).length}/${a.filter((x) => x.group === g).length}</small></h2><ul class="ach">${l.filter((x) => x.group === g).map((x) => `<li class="${x.done ? 'ok' : ''}" style="--c:${C.TIERS[x.tier].c}"><span class="hx">${U.icon(x.done ? 'ok' : 'trophies')}</span><div><b>${x.name}</b><p>${x.desc}</p>${x.done || x.need === 1 ? '' : `<i class="pb"><i style="width:${(100 * x.have) / x.need}%"></i></i>`}</div><span class="n">${x.done ? 'Earned' : `${U.num(x.have)}/${U.num(x.need)}`}</span></li>`).join('')}</ul></section>`).join('') || '<p class="none">Nothing here yet: add some of your times.</p>';
    };
    draw();
    el.onclick = (e) => { const b = e.target.closest('[data-seg]'); if (b) { show = b.dataset.v; U.press(el, 'show', show); draw(); } };
    return { update: () => { draw(); return true; } };
  },
};
