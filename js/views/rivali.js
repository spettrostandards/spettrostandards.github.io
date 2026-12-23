import * as C from '../core.js?v=2a58e5ff';
import { TRACKS } from '../data.js?v=2a58e5ff';
import { store, act } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import * as P from '../parts.js?v=2a58e5ff';
import { confirmBox } from '../dialogs.js?v=2a58e5ff';
const { $, esc } = U;
const st = { opp: 'esperti', lv: 16, kind: 'c', sort: 'gioco' };

function opponent() {
  if (st.opp === 'livello') return C.virtualPlayers.livello(st.lv);
  if (C.virtualPlayers[st.opp]) return C.virtualPlayers[st.opp]();
  const r = (store.state.rivals || []).find((x) => 'r:' + x.id === st.opp), p = store.players?.find((x) => 'p:' + x.id === st.opp), code = r?.code || p?.code;
  if (!code) { st.opp = 'esperti'; return C.virtualPlayers.esperti(); }
  const s = C.decodeCode(code).state; s.profile.nick = r?.name || p?.nick || 'Rival'; return s;
}

export default {
  title: 'Rivals',
  render(el) {
    el.innerHTML = `${U.head('Rivals', 'Compare yourself with a friend, with the Nintendo ghosts or with a whole standard.')}
      <section class="cols codes"><div><h2>Your code</h2><p class="lead">One line of text with your nickname, PBs and ghosts. Send it to a friend: they paste it here and see how you compare.</p><div class="row"><button type="button" class="pri" data-copy>${U.icon('copia')}Copy my code</button></div></div>
      <div><h2>Add a rival</h2><form id="rv-f"><label class="f"><span>Your friend's code</span><textarea id="rv-c" rows="2" placeholder="SPETTRO-…" autocomplete="off" spellcheck="false"></textarea></label><div id="rv-m" aria-live="polite"></div><button class="btn">${U.icon('piu')}Add</button></form></div></section>
      <section><h2>Against</h2><div id="rv-l"></div></section><div id="rv-b"></div><div id="rv-p"></div>`;
    const list = () => {
      const o = (id, n, sub = '', del = '') => `<span class="op"><button type="button" data-opp="${id}" aria-pressed="${st.opp === id}"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</button>${del ? `<button type="button" class="ib" data-rdel="${del}" aria-label="Remove ${n}">${U.icon('x')}</button>` : ''}</span>`;
      $('#rv-l', el).innerHTML = `<div class="ops">${(store.state.rivals || []).map((r) => o('r:' + r.id, esc(r.name), `added ${U.ago(r.d || C.dayOf())}`, r.id)).join('')}${o('esperti', 'Expert Staff Ghosts', 'Nintendo, fast')}${o('normali', 'Staff Ghosts', 'Nintendo, normal')}${o('wr', 'World records', 'course only')}${o('livello', 'A whole standard', C.LEVELS[st.lv].name)}</div>${st.opp === 'livello' ? `<label class="sel"><span class="vh">Standard</span><select id="rv-lv">${U.levelOptions(st.lv)}</select>${U.icon('giu')}</label>` : ''}`;
    };
    const board = () => {
      const me = store.view, op = opponent(), b = $('#rv-b', el), on = esc(op.profile.nick || 'Rival');
      if (C.isEmpty(me)) { b.innerHTML = P.noData('A comparison needs your times too.'); return; }
      const all = C.RECORDS.map((r) => ({ ...r, a: C.getPB(me, r.id, 0, r.kind), b: C.getPB(op, r.id, 0, r.kind) })).filter((r) => r.a?.ms && r.b?.ms);
      const w = all.filter((r) => r.a.ms < r.b.ms).length, l = all.filter((r) => r.a.ms > r.b.ms).length, ma = C.summary(me, 0), mb = C.summary(op, 0);
      let rows = all.filter((r) => r.kind === st.kind).map((r) => ({ ...r, d: r.a.ms - r.b.ms }));
      if (st.kind === 'l' && !rows.length && st.opp === 'wr') { b.innerHTML = '<p class="none">There is no list of world records for single laps here: choose Course.</p>'; return; }
      if (st.sort === 'peggio') rows.sort((x, y) => y.d / y.a.ms - x.d / x.a.ms); else if (st.sort === 'meglio') rows.sort((x, y) => x.d / x.a.ms - y.d / y.a.ms);
      const mx = Math.max(1, ...rows.map((r) => Math.abs(r.d)));
      b.innerHTML = `<section class="vs"><div><p>You</p><strong>${w}</strong>${U.lv(C.levelName(ma.avgHas ?? 33).i)}</div><i>vs</i><div><p>${on}</p><strong>${l}</strong>${U.lv(C.levelName(mb.avgHas ?? 33).i)}</div></section><p class="hint c">Over the ${all.length} records you both have, course and lap. The levels are the average of the times entered.</p>
        <div class="bar-f">${U.kindSeg(st.kind)}<label class="sel sm"><span class="vh">Sort</span><select id="rv-s"><option value="gioco">Game order</option><option value="peggio">Where you lose most</option><option value="meglio">Where you win most</option></select>${U.icon('giu')}</label></div>
        ${rows.length ? `<table class="vst"><thead><tr><th scope="col">Track</th><th scope="col">You</th><th scope="col">Gap</th><th scope="col">${on}</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.d < 0 ? 'win' : r.d > 0 ? 'lose' : ''}"><th scope="row"><a href="#track-${r.id}">${U.tn(C.trackById[r.id])}</a></th><td>${C.fmt(r.a.ms)}</td><td class="df"><i class="${r.d < 0 ? 'l' : 'r'}" style="width:${((Math.abs(r.d) / mx) * 50).toFixed(1)}%"></i><b>${C.fmtGap(r.d)}</b></td><td>${C.fmt(r.b.ms)}</td></tr>`).join('')}</tbody></table>` : '<p class="none">No times in common for this kind of record.</p>'}`;
      const so = $('#rv-s', el); if (so) so.value = st.sort;
    };
    const pub = () => {
      const p = $('#rv-p', el); if (!store.players && !store.canPublish) { p.innerHTML = ''; return; }
      const mine = store.state.profile.pub, l = store.players || [];
      p.innerHTML = `<section><h2>Leaderboard${l.length ? `<small>${U.plural(l.length, 'player', 'players')}</small>` : ''}</h2>${l.length ? `<ol class="rank">${[...l].sort((a, b) => a.avg - b.avg).map((x, i) => `<li class="${x.id === store.user?.id ? 'me' : ''}"><span>${i + 1}</span><button type="button" data-opp="p:${esc(x.id)}"><b>${esc(x.nick)}</b><small>${x.n} times${x.d ? `, ${U.ago(x.d)}` : ''}</small></button>${U.lv(C.levelName(x.avg).i)}<b class="n">${U.num(x.avg, 2)}</b></li>`).join('')}</ol>` : '<p class="lead">Nobody has published a profile yet.</p>'}${store.canPublish ? `<div class="row"><button type="button" class="btn" data-pub>${mine ? 'Take my profile off the leaderboard' : 'Publish my profile'}</button></div><p class="hint">${mine ? 'Your nickname and PBs are visible to anyone who can open the site.' : 'Once published, your nickname and PBs are visible to anyone who can open the site.'}</p>` : ''}</section>`;
    };
    list(); board(); pub();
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
      if (b.dataset.opp) { st.opp = b.dataset.opp; list(); board(); } else if (b.dataset.seg === 'kind') { st.kind = b.dataset.v; board(); } else if (b.dataset.copy != null) { if (C.isEmpty(store.state)) U.toast('Add some of your times first', { bad: true }); else { await U.copy(C.encodeCode(store.state), 'Code copied'); if (!store.state.profile.nick) U.toast('Code copied. Set a nickname in your profile so they know it is you.'); } } else if (b.dataset.rdel) { const r = store.state.rivals.find((x) => x.id === b.dataset.rdel); act({ type: 'rival.del', id: r.id }); list(); board(); U.toast(`${r.name} removed`, { undo: () => act({ type: 'rival.add', rival: r }) }); } else if (b.dataset.pub != null) {
        const on = store.state.profile.pub;
        if (!on && !store.state.profile.nick) { U.toast('Choose a nickname in your profile first', { bad: true }); location.hash = 'profile'; return; }
        if (on || await confirmBox('Publish your profile?', 'Anyone who can open the site will see your nickname, your PBs and your average. You can take it down whenever you want.', 'Publish')) act({ type: 'profile', patch: { pub: on ? null : true } });
      }
    };
    el.onchange = (e) => { if (e.target.id === 'rv-s') { st.sort = e.target.value; board(); } else if (e.target.id === 'rv-lv') { st.lv = +e.target.value; list(); board(); } };
    return { update: (w) => { if (w !== 'players') { list(); board(); } pub(); return true; } };
  },
};
