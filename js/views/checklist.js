import * as C from '../core.js?v=2a58e5ff';
import { TRACKS } from '../data.js?v=2a58e5ff';
import { store, pref } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import * as P from '../parts.js?v=2a58e5ff';
import { openTime } from '../dialogs.js?v=2a58e5ff';
const { $ } = U;
const st = { lv: null, show: 'tutti', kind: 'cl' };

export default {
  title: 'Checklist',
  render(el, arg) {
    const s0 = C.summary(store.view, store.prefs.cat);
    if (arg) { const l = C.LEVELS.find((x) => x.code.toLowerCase() === arg); if (l && l.i < 33) st.lv = l.i; }
    if (st.lv == null) st.lv = s0.n ? Math.max(0, C.levelName(s0.avgHas).t * 4) : 20;
    if (st.lv > 32) st.lv = 32;
    el.innerHTML = `${U.head('Checklist', 'Pick a standard: the boxes tick themselves from your PBs. Tap a box to enter a time.')}
      <div class="lvp" id="ck-l"></div><div class="bar-f">${U.seg('show', [['tutti', 'All'], ['fare', 'To do'], ['fatti', 'Done']], st.show, 'Show')}${U.pick('ck-k', [['cl', 'Course and lap'], ['c', 'Course only'], ['l', 'Lap only']], st.kind, 'Course or lap')}</div>
      <div id="ck-s"></div><div class="cols ck"><div id="ck-b"></div><div id="ck-m"></div></div>`;
    const picker = () => { $('#ck-l', el).innerHTML = U.levelPicker(st.lv, U.catPick(store.prefs.cat)); };
    const draw = () => {
      const cat = store.prefs.cat, s = store.view, i = st.lv, kinds = [...st.kind];
      const rows = TRACKS.map((t) => ({ t, c: kinds.map((k) => { const pb = C.getPB(s, t.id, cat, k), cut = C.cutsFor(t.id, cat, k)[i]; return { k, pb, cut, ok: !!pb && pb.lv <= i }; }) }));
      const all = rows.flatMap((r) => r.c), done = all.filter((x) => x.ok).length;
      $('#ck-s', el).innerHTML = `<div class="prog big" style="--c:${U.tierColor(i)}"><p><strong>${done}</strong> of ${all.length} <b style="color:var(--c)">${C.LEVELS[i].name}</b></p><i><i style="width:${(100 * done) / all.length}%"></i></i></div>`;
      const item = (t, x) => `<button type="button" class="ckb${x.ok ? ' ok' : ''}" data-id="${t.id}" data-k="${x.k}" style="--c:${U.tierColor(i)}" aria-label="${U.tn(t)}, ${x.k === 'c' ? 'course' : 'lap'}: ${x.ok ? 'done' : 'to do'}">${x.ok ? U.icon('ok') : '<i class="bx"></i>'}<span><b>${x.k === 'c' ? 'Course' : 'Lap'} ${C.fmt(x.cut)}</b><small>${x.ok ? (x.pb.ms ? `you ${C.fmt(x.pb.ms)}` : 'marked by hand') : x.pb?.ms ? `${C.fmtGap(x.pb.ms - x.cut, false)} to go` : 'no time'}</small></span></button>`;
      $('#ck-b', el).innerHTML = C.CUPS.map((c, ci) => {
        const rs = rows.filter((r) => r.t.cup === ci).map((r) => ({ ...r, c: r.c.filter((x) => st.show === 'tutti' || (st.show === 'fatti') === x.ok) })).filter((r) => r.c.length);
        if (!rs.length) return '';
        const cs = rows.filter((r) => r.t.cup === ci).flatMap((r) => r.c);
        return `<section class="cupb"><h2>${U.cupIcon(ci)}${c.en}<small>${cs.filter((x) => x.ok).length}/${cs.length}</small></h2>${rs.map((r) => `<div class="ckr"><a href="#track-${r.t.id}">${U.tn(r.t)}</a><div>${r.c.map((x) => item(r.t, x)).join('')}</div></div>`).join('')}</section>`;
      }).join('') || `<p class="none">${st.show === 'fatti' ? 'No box done at this level yet.' : 'Finished: every box at this level is done.'}</p>`;
      const sm = C.summary(s, cat);
      $('#ck-m', el).innerHTML = `<h2>All the levels</h2><p class="lead">How many of the 64 records you have at each level or better. Tap one to open it.</p><table class="cmx"><thead><tr><th scope="col"><span class="vh">Tier</span></th>${['D', 'C', 'B', 'A'].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${[8, 7, 6, 5, 4, 3, 2, 1].map((t) => `<tr style="--c:${C.TIERS[t].c}"><th scope="row">${C.TIERS[t].n}</th>${[3, 2, 1, 0].map((j) => { const l = 1 + (t - 1) * 4 + j, n = sm.upTo[l]; return `<td><button type="button" data-lv="${l}" aria-pressed="${l === i}" aria-label="${C.LEVELS[l].name}: ${n} of 64"><i style="width:${(100 * n) / 64}%"></i><span>${n}</span></button></td>`; }).join('')}</tr>`).join('')}<tr style="--c:#fff"><th scope="row">God</th><td colspan="4"><button type="button" data-lv="0" aria-pressed="${i === 0}" aria-label="God: ${sm.upTo[0]} of 64"><i style="width:${(100 * sm.upTo[0]) / 64}%"></i><span>${sm.upTo[0]}</span></button></td></tr></tbody></table>`;
    };
    picker(); draw();
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.id) openTime({ id: b.dataset.id, kind: b.dataset.k, cat: store.prefs.cat });
      else if (b.dataset.lv != null) { st.lv = +b.dataset.lv; picker(); draw(); $('#ck-s', el).scrollIntoView({ block: 'center' }); } else if (b.dataset.tier != null) { st.lv = U.levelFrom(+b.dataset.tier, C.LEVELS[st.lv].s || 'D'); picker(); draw(); } else if (b.dataset.seg === 'letter') { st.lv = U.levelFrom(C.LEVELS[st.lv].t, b.dataset.v); picker(); draw(); } else if (b.dataset.seg) { st[b.dataset.seg] = b.dataset.v; U.press(el, b.dataset.seg, b.dataset.v); draw(); }
    };
    U.onCat(el, (c) => { pref({ cat: c }); draw(); });
    el.addEventListener('change', (e) => { if (e.target.id === 'ck-k') { st.kind = e.target.value; draw(); } });
    return { update: () => { draw(); return true; } };
  },
};
