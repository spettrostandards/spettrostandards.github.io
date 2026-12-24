import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import { readTime, saveTime } from '../dialogs.js?v=22a1184d';
const { $, $$ } = U;
let only = 'tutti';

export default {
  title: 'My PBs',
  render(el) {
    let cat = store.prefs.cat;
    const raw = (id, k) => store.view.tracks[id]?.pb?.[C.slot(cat, k)];
    const cell = (t, k) => { const r = raw(t.id, k), l = r ? (r.ms != null ? C.levelOf(C.cutsFor(t.id, cat, k), r.ms) : r.lv) : null; return { v: r?.ms != null ? C.fmt(r.ms) : '', tag: r ? U.lv(l, { decl: r.ms == null }) : '' }; };
    const td = (t, k) => { const c = cell(t, k); return `<td><input class="time" id="pb-${t.id}-${k}" data-id="${t.id}" data-k="${k}" inputmode="numeric" autocomplete="off" enterkeyhint="next" value="${c.v}" placeholder="–" aria-label="${U.tn(t)}, ${k === 'c' ? 'course' : 'lap'}"><output for="pb-${t.id}-${k}">${c.tag}</output></td>`; };
    el.innerHTML = `${U.head('My PBs', `${U.DIGITS} Each time is saved when you move to the next box.`, `<a class="btn" href="#import">${U.icon('import')}Import</a>`)}
      <div class="bar-f">${U.seg('only', [['tutti', 'All'], ['mancanti', 'To fill in']], only, 'Show')}${U.catPick(cat)}</div><div id="pb-s"></div>
      <div id="pb-b"></div>`;
    const sum = () => { const s = C.summary(store.view, cat); $('#pb-s', el).innerHTML = `<div class="prog"><p><b>${s.n} of 64</b> times${s.n ? `, average ${C.levelName(s.avgHas).name}` : ''}</p><i><i style="width:${(100 * s.n) / 64}%"></i></i></div>`; };
    const draw = () => {
      const ts = TRACKS.filter((t) => t.cats.includes(cat) && (only === 'tutti' || !raw(t.id, 'c') || !raw(t.id, 'l')));
      let cup = -1;
      $('#pb-b', el).innerHTML = ts.length ? `<table class="pbt"><thead><tr><th scope="col">Track</th><th scope="col">Course</th><th scope="col">Lap</th></tr></thead><tbody>${ts.map((t) => { const h = t.cup !== cup ? `<tr class="cuprow"><th colspan="3" scope="rowgroup">${U.cupIcon(t.cup)}${C.CUPS[t.cup].en}</th></tr>` : ''; cup = t.cup; return `${h}<tr><th scope="row"><a href="#track-${t.id}">${U.tn(t)}</a><small>${t.a}</small></th>${td(t, 'c')}${td(t, 'l')}</tr>`; }).join('')}</tbody></table>` : '<p class="none">Every box in this category is filled.</p>';
      sum();
    };
    draw();
    const patch = (inp) => { const t = C.trackById[inp.dataset.id], c = cell(t, inp.dataset.k); if (document.activeElement !== inp) inp.value = c.v; inp.nextElementSibling.innerHTML = c.tag; inp.removeAttribute('aria-invalid'); };
    el.oninput = (e) => {
      const i = e.target; if (!i.dataset.k) return;
      const r = readTime(i, i.dataset.id, cat, i.dataset.k), o = i.nextElementSibling;
      o.innerHTML = r.ms ? U.lv(C.levelOf(C.cutsFor(i.dataset.id, cat, i.dataset.k), r.ms)) : ''; i.setAttribute('aria-invalid', 'false');
    };
    el.onchange = (e) => {
      const i = e.target; if (!i.dataset.k) return;
      const { id, k } = i.dataset, r = readTime(i, id, cat, k), now = raw(id, k);
      if (r.err) { i.setAttribute('aria-invalid', 'true'); i.nextElementSibling.innerHTML = `<span class="err">${r.err}</span>`; return; }
      if (r.empty) { if (now?.ms != null) saveTime(id, cat, k, null); return; }
      if (r.ms === now?.ms) { patch(i); return; }
      i.value = C.fmt(r.ms);
      const slower = now?.ms != null && r.ms > now.ms;
      saveTime(id, cat, k, { ms: r.ms }, { quiet: !slower && !now });
    };
    el.onkeydown = (e) => { if (e.key !== 'Enter' || !e.target.dataset.k) return; e.preventDefault(); const all = $$('input.time', el); (all[all.indexOf(e.target) + 1] || e.target).focus(); };
    el.addEventListener('focusin', (e) => { if (e.target.dataset.k) e.target.select(); });
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.seg === 'only') { only = b.dataset.v; U.press(el, 'only', only); draw(); } };
    U.onCat(el, (c) => { cat = c; pref({ cat }); draw(); });
    return { update: (w) => { if (w === 'demo' || w === 'mode') draw(); else $$('input.time', el).forEach((i) => { if (i.getAttribute('aria-invalid') !== 'true' && document.activeElement !== i) patch(i); }); sum(); return true; } };
  },
};
