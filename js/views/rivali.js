import * as C from '../core.js?v=22a1184d';
import { store, act } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import * as G from '../players.js?v=22a1184d';
const { $, esc } = U;
const st = { opp: '', lv: 16, kind: 'c', sort: 'gioco' };
const got = new Map(); // giocatori pubblici gia' letti: id -> giocatore, null se non e' piu' pubblico

/** Apre il confronto con un giocatore, anche se non e' tra gli amici. */
export const against = (id) => { st.opp = 'p:' + id; };

/** Lo stato dell'avversario scelto; null se si sta ancora caricando, false se non c'e' piu'. */
function opponent() {
  if (!st.opp) st.opp = store.state.friends.length && G.available() ? 'p:' + store.state.friends[0].id : 'livello';
  const [kind, id] = st.opp.split(/:(.*)/s);
  if (kind === 'livello') return C.virtualPlayers.livello(st.lv);
  if (kind === 'wr') return C.virtualPlayers.wr();
  if (kind === 'p') { const x = got.get(id); return x ? x.state : x === undefined ? null : false; }
  const r = store.state.rivals.find((x) => x.id === id), d = r && C.decodeCode(r.code);
  if (!d || d.error) { st.opp = 'livello'; return C.virtualPlayers.livello(st.lv); }
  d.state.profile.nick = r.name; return d.state;
}

export default {
  title: 'Rivals',
  render(el) {
    el.innerHTML = `${U.head('Rivals', 'Compare your times, record by record.')}
      <section><h2>Against</h2><div id="rv-l"></div></section><div id="rv-b"></div>
      <section class="cols codes"><div><h2>Friends without an account</h2><p class="lead">Swap a code: one line of text with a nickname and the PBs.</p><div class="row"><button type="button" class="btn" data-copy>${U.icon('copia')}Copy my code</button></div></div>
      <div><h2>Add a code</h2><form id="rv-f"><label class="f"><span>Your friend's code</span><textarea id="rv-c" rows="2" placeholder="SPETTRO-…" autocomplete="off" spellcheck="false"></textarea></label><div id="rv-m" aria-live="polite"></div><button class="btn">${U.icon('piu')}Add</button></form></div></section>`;
    let bad = false;
    const list = () => {
      const o = (id, n, sub = '', del = '') => `<span class="op"><button type="button" data-opp="${esc(id)}" aria-pressed="${st.opp === id}"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</button>${del ? `<button type="button" class="ib" data-rdel="${esc(del)}" aria-label="Remove ${n}">${U.icon('x')}</button>` : ''}</span>`;
      const fr = G.available() ? store.state.friends : [], pid = st.opp.startsWith('p:') ? st.opp.slice(2) : '', extra = pid && !fr.some((f) => f.id === pid) ? got.get(pid) : null;
      $('#rv-l', el).innerHTML = `<div class="ops">${extra ? o('p:' + extra.id, esc(extra.name), 'player') : ''}${fr.map((f) => o('p:' + f.id, esc(got.get(f.id)?.name || f.name), 'friend')).join('')}${store.state.rivals.map((r) => o('r:' + r.id, esc(r.name), `code from ${U.ago(r.d || C.dayOf())}`, r.id)).join('')}${o('livello', 'A whole standard', C.LEVELS[st.lv].name)}${o('wr', 'World records', 'course only')}</div>${st.opp === 'livello' ? `<label class="sel"><span class="vh">Standard</span><select id="rv-lv">${U.levelOptions(st.lv)}</select>${U.icon('giu')}</label>` : ''}${fr.length || !G.available() ? '' : '<p class="hint">Your friends show up here: <a href="#friends">search a username</a> to add them.</p>'}`;
    };
    const board = () => {
      const me = store.view, op = opponent(), b = $('#rv-b', el);
      if (op === null) { b.innerHTML = bad ? '<p class="none">The times did not load. Check your connection.</p><div class="row"><button type="button" class="btn" data-again>Try again</button></div>' : '<div class="wait" role="status"><i></i>Loading the times</div>'; return; }
      if (op === false) { b.innerHTML = '<p class="none">This profile is not public any more: choose another rival.</p>'; return; }
      const on = esc(op.profile.nick || 'Rival');
      if (C.isEmpty(me)) { b.innerHTML = P.noData('A comparison needs your times too.'); return; }
      const all = C.RECORDS.map((r) => ({ ...r, a: C.getPB(me, r.id, 0, r.kind), b: C.getPB(op, r.id, 0, r.kind) })).filter((r) => r.a?.ms && r.b?.ms);
      const w = all.filter((r) => r.a.ms < r.b.ms).length, l = all.filter((r) => r.a.ms > r.b.ms).length, ma = C.summary(me, 0), mb = C.summary(op, 0);
      let rows = all.filter((r) => r.kind === st.kind).map((r) => ({ ...r, d: r.a.ms - r.b.ms }));
      if (st.kind === 'l' && !rows.length && st.opp === 'wr') { b.innerHTML = '<p class="none">There is no list of world records for single laps here: choose Course.</p>'; return; }
      if (st.sort === 'peggio') rows.sort((x, y) => y.d / y.a.ms - x.d / x.a.ms); else if (st.sort === 'meglio') rows.sort((x, y) => x.d / x.a.ms - y.d / y.a.ms);
      const mx = Math.max(1, ...rows.map((r) => Math.abs(r.d)));
      b.innerHTML = `<section class="vs"><div><p>You</p><strong>${w}</strong>${U.lv(C.levelName(ma.avgHas ?? 33).i)}</div><i>vs</i><div><p>${on}</p><strong>${l}</strong>${U.lv(C.levelName(mb.avgHas ?? 33).i)}</div></section><p class="hint c">Over the ${U.plural(all.length, 'record', 'records')} you both have, course and lap. The levels are the average of the times entered.</p>
        <div class="bar-f">${U.kindSeg(st.kind)}<label class="sel sm"><span class="vh">Sort</span><select id="rv-s"><option value="gioco">Game order</option><option value="peggio">Where you lose most</option><option value="meglio">Where you win most</option></select>${U.icon('giu')}</label></div>
        ${rows.length ? `<table class="vst"><thead><tr><th scope="col">Track</th><th scope="col">You</th><th scope="col">Gap</th><th scope="col">${on}</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.d < 0 ? 'win' : r.d > 0 ? 'lose' : ''}"><th scope="row"><a href="#track-${r.id}">${U.tn(C.trackById[r.id])}</a></th><td>${C.fmt(r.a.ms)}</td><td class="df"><i class="${r.d < 0 ? 'l' : 'r'}" style="width:${((Math.abs(r.d) / mx) * 50).toFixed(1)}%"></i><b>${C.fmtGap(r.d)}</b></td><td>${C.fmt(r.b.ms)}</td></tr>`).join('')}</tbody></table>` : '<p class="none">No times in common for this kind of record.</p>'}`;
      const so = $('#rv-s', el); if (so) so.value = st.sort;
    };
    /** Legge il giocatore scelto, se serve, e ridisegna. */
    const load = async () => {
      const id = st.opp.startsWith('p:') ? st.opp.slice(2) : ''; bad = false;
      if (!id || !G.available()) return;
      try { got.set(id, await G.get(id)); } catch { bad = !got.has(id); }
      if (el.isConnected && st.opp === 'p:' + id) { list(); board(); }
    };
    opponent(); list(); board(); load();
    $('#rv-f', el).onsubmit = (e) => {
      e.preventDefault();
      const v = $('#rv-c', el).value, r = C.decodeCode(v), m = $('#rv-m', el);
      if (r.error) { m.innerHTML = `<p class="err">${r.error}</p>`; return; }
      const code = v.replace(/\s+/g, '').match(/SPETTRO-[A-Za-z0-9_-]+/i)[0], name = r.state.profile.nick || 'Rival', old = store.state.rivals.find((x) => x.name === name);
      const id = old?.id || 'r' + Date.now().toString(36);
      act({ type: 'rival.add', rival: { id, name, code, d: C.dayOf() } });
      st.opp = 'r:' + id; $('#rv-c', el).value = ''; m.innerHTML = ''; list(); board(); U.toast(old ? `Times updated for ${name}` : `${name} added`);
      $('#rv-b', el).scrollIntoView({ block: 'start' });
    };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.opp) { st.opp = b.dataset.opp; list(); board(); load(); } else if (b.dataset.seg === 'kind') { st.kind = b.dataset.v; board(); } else if (b.dataset.again != null) { bad = false; board(); load(); } else if (b.dataset.copy != null) { if (C.isEmpty(store.state)) U.toast('Add some of your times first', { bad: true }); else { await U.copy(C.encodeCode(store.state), 'Code copied'); if (!store.state.profile.nick) U.toast('Code copied. Set a name in your profile so they know it is you.'); } } else if (b.dataset.rdel) { const r = store.state.rivals.find((x) => x.id === b.dataset.rdel); act({ type: 'rival.del', id: r.id }); list(); board(); U.toast(`${r.name} removed`, { undo: () => act({ type: 'rival.add', rival: r }) }); }
    };
    el.onchange = (e) => { if (e.target.id === 'rv-s') { st.sort = e.target.value; board(); } else if (e.target.id === 'rv-lv') { st.lv = +e.target.value; list(); board(); } };
    return { update: (w) => { opponent(); list(); board(); if (w === 'mode') load(); return true; } };
  },
};
