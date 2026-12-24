// Amici: cerca i giocatori per nome utente, aggiungili e guarda tutti i loro tempi.
import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store, act, canSignIn, cloudName, isPublic, needsName } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as G from '../players.js?v=22a1184d';
import { openName } from '../nome.js?v=22a1184d';
import { avgBlock } from './plancia.js?v=22a1184d';
import { against } from './rivali.js?v=22a1184d';
const { $, esc } = U;

const wait = (t) => `<div class="wait" role="status"><i></i>${t}</div>`;
const oops = (t) => `<p class="none">${t}</p><div class="row"><button type="button" class="btn" data-again>Try again</button></div>`;
const isFriend = (id) => store.state.friends.some((f) => f.id === id);
const isMe = (x) => store.mode === 'cloud' && x.id === store.user?.id;

/** Aggiunge o toglie un amico. Basta uno dei due: i profili sono pubblici. */
export function toggleFriend(id, name) {
  const old = store.state.friends.find((f) => f.id === id);
  if (old) { act({ type: 'friend.del', id }); U.toast(`${old.name} is no longer in your friends`, { undo: () => act({ type: 'friend.add', friend: old }) }); } else { act({ type: 'friend.add', friend: { id, name, d: C.dayOf() } }); U.toast(`${name} is now in your friends`); }
}
const addBtn = (x, big) => { const on = isFriend(x.id); return big ? `<button type="button" class="${on ? 'btn' : 'pri'}" data-fr="${esc(x.id)}" data-n="${esc(x.name)}"${on ? ` aria-label="In your friends: remove ${esc(x.name)}" title="In your friends"` : ''}>${U.icon(on ? 'ok' : 'amico')}${on ? 'Friends' : 'Add friend'}</button>` : `<button type="button" class="ib${on ? ' on' : ''}" data-fr="${esc(x.id)}" data-n="${esc(x.name)}" aria-pressed="${on}" aria-label="${on ? `Remove ${esc(x.name)} from your friends` : `Add ${esc(x.name)} as a friend`}" title="${on ? 'In your friends' : 'Add friend'}">${U.icon(on ? 'ok' : 'amico')}</button>`; };

/** Riga di un giocatore: nome, bio, media e la sua firma di 64 righe. */
function row(x, rank) {
  const w = store.prefs.avg, a = x.m.by[w];
  return `<li class="pl${isMe(x) ? ' me' : ''}"><a href="${G.href(x)}">${rank ? `<i>${rank}</i>` : ''}<span class="nm"><b>${esc(x.name)}${isMe(x) ? ' <em>you</em>' : ''}</b><small>${esc(x.bio) || U.plural(x.m.n, 'time', 'times')}</small></span><span class="la">${a.n ? `${U.lv(C.levelName(a.avg).i)}<small>${U.num(a.avg, 2)}</small>` : '<small>no times</small>'}</span>${U.barcode(x.m, w)}</a>${isMe(x) ? '' : addBtn(x)}</li>`;
}
const byAvg = (l) => { const w = store.prefs.avg; return [...l].sort((a, b) => a.m.by[w].avg - b.m.by[w].avg || b.m.n - a.m.n || (a.key < b.key ? -1 : 1)); };

export const amici = {
  title: 'Friends',
  render(el, arg) {
    let q = arg || '', turn = 0, timer = 0, all = null, bad = false; const fr = new Map(); // id -> giocatore, null se non e' piu' pubblico, undefined se non ancora letto
    el.innerHTML = `${U.head('Friends', 'Search for a player, add them and see all their times.')}<div id="am-me"></div>
      <section class="cols"><div><label class="fi big">${U.icon('cerca')}<span class="vh">Search a player by username</span><input id="am-q" type="search" placeholder="Search a username" maxlength="24" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(q)}"></label><div id="am-r" aria-live="polite"></div>
        <div id="am-f"></div></div><div id="am-a"></div></section>`;
    const me = () => {
      const p = store.state.profile, note = (t, b) => `<div class="note"><p>${t}</p><div class="row">${b}</div></div>`;
      $('#am-me', el).innerHTML = !G.available() || store.mode === 'boot' ? '' : canSignIn() ? note(`Sign in with ${cloudName} to get a username: then your friends can find you too.`, '<a class="pri" href="#profile">Sign in</a>') : needsName() ? note('Your friends cannot find you yet: choose a username first.', '<button type="button" class="pri" data-name>Choose your username</button>') : store.mode === 'cloud' && p.card && !isPublic() ? note('Your profile is hidden, so nobody can find you.', '<a class="btn" href="#profile">Show it again</a>') : '';
    };
    const friends = () => {
      const l = store.state.friends, w = byAvg(l.map((f) => fr.get(f.id)).filter(Boolean)), mine = w.length ? G.mine() : null, box = $('#am-f', el);
      const off = l.filter((f) => fr.get(f.id) === null), todo = l.some((f) => fr.get(f.id) === undefined);
      box.innerHTML = `<h2>Your friends${l.length ? `<small>${l.length}</small>` : ''}</h2>${l.length ? `<ol class="ppl">${byAvg(mine ? [...w, mine] : w).map((x, i) => row(x, i + 1)).join('')}${off.map((f) => `<li class="pl off"><span class="nm"><b>${esc(f.name)}</b><small>This profile is not public any more</small></span>${addBtn(f)}</li>`).join('')}</ol>${todo ? wait('Loading your friends') : ''}` : '<p class="lead">Nobody here yet. Search a username, or add someone from the list of players.</p>'}`;
    };
    const everyone = () => {
      const box = $('#am-a', el);
      box.innerHTML = `<div class="avh"><h2>${all && !all.all ? `Top ${G.TOP} players` : `All players${all ? `<small>${all.list.length}</small>` : ''}`}</h2>${all?.list.length ? U.avgSeg(store.prefs.avg) : ''}</div>${bad ? oops('The players did not load. Check your connection.') : !all ? wait('Loading the players') : all.list.length ? `<ol class="ppl">${byAvg(all.list).map((x, i) => row(x, i + 1)).join('')}</ol><p class="hint">Ordered by average. ${U.AVG[store.prefs.avg][1]}. Times are entered by the players themselves.</p>` : '<p class="none">No players yet: you can be the first.</p>'}`;
    };
    const load = async () => {
      bad = false; everyone(); friends();
      try { all = await G.list(); } catch { bad = true; }
      if (!el.isConnected) return; everyone();
      await Promise.all(store.state.friends.map(async (f) => { try { fr.set(f.id, await G.get(f.id)); } catch { /* resta da leggere */ } }));
      if (el.isConnected) friends();
    };
    const search = async () => {
      const box = $('#am-r', el), n = ++turn; clearTimeout(timer);
      if (!q.trim()) { box.innerHTML = ''; return; }
      if (!box.innerHTML) box.innerHTML = wait('Searching');
      let l; try { l = await G.find(q); } catch { if (n === turn && el.isConnected) box.innerHTML = oops('The search did not work. Check your connection.'); return; }
      if (n !== turn || !el.isConnected) return;
      box.innerHTML = l.length ? `<h2>Results<small>${l.length}</small></h2><ul class="ppl">${l.map((x) => row(x)).join('')}</ul>` : `<p class="none">No player called “${esc(q.trim())}”. They need to sign in and choose a username first.</p>`;
    };
    me();
    if (!G.available()) { $('#am-f', el).innerHTML = '<p class="lead">Searching for players only works in the online version of the site.</p>'; $('#am-q', el).disabled = true; return { update: () => true }; }
    load(); if (q) search();
    $('#am-q', el).oninput = (e) => { q = e.target.value; clearTimeout(timer); turn++; timer = setTimeout(search, q.trim() ? 280 : 0); };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fr) { toggleFriend(b.dataset.fr, b.dataset.n); if (isFriend(b.dataset.fr) && fr.get(b.dataset.fr) === undefined) G.get(b.dataset.fr).then((x) => { fr.set(b.dataset.fr, x); if (el.isConnected) friends(); }).catch(() => {}); } else if (b.dataset.name != null) openName(); else if (b.dataset.again != null) { if (bad) load(); search(); }
    };
    return { update: (w) => { me(); if (w === 'mode') load(); else { friends(); everyone(); } if (q.trim()) search(); return true; } };
  },
};

export const giocatore = {
  title: (arg) => arg || 'Player',
  render(el, arg) {
    let x = null, cat = 0;
    el.innerHTML = `<nav class="pn" aria-label="Back"><a href="#friends">${U.icon('sx')}Friends</a></nav><div id="gi-b"></div>`;
    const box = $('#gi-b', el), blank = (t) => { box.innerHTML = `${U.head(esc(arg) || 'Player')}${t}`; };
    blank(wait('Loading the profile'));
    const cell = (id, k) => { const p = C.getPB(x.state, id, cat, k); return `<td>${p ? `<b>${p.ms ? C.fmt(p.ms) : 'no time'}</b>${U.lv(p.lv, { decl: p.decl })}` : '<span class="no">–</span>'}</td>`; };
    const draw = () => {
      if (isMe(x)) x = G.mine() || x;
      const m = cat ? C.summary(x.state, cat) : x.m, w = store.prefs.avg, my = isMe(x);
      box.innerHTML = `<header class="ph"><div><h1>${esc(x.name)}</h1>${x.bio ? `<p class="bio">${esc(x.bio)}</p>` : ''}</div><div class="row">${my ? `<a class="pri" href="#profile">${U.icon('matita')}Edit your profile</a>` : `${addBtn(x, true)}<button type="button" class="btn" data-vs>${U.icon('rivals')}Compare</button>`}<button type="button" class="btn sq" data-link aria-label="Copy the link to this profile" title="Copy the link">${U.icon('link')}</button></div></header>
        <div class="bleed">${U.barcode(m, w, 'xl')}</div>
        <section>${avgBlock(m, { title: 'Average', own: false })}</section>
        <section class="cols pg"><div><h2>All the times<small>${m.n} of 64</small></h2><div class="bar-f">${U.catPick(cat)}</div><table class="allt"><thead><tr><th scope="col">Track</th><th scope="col">Course</th><th scope="col">Lap</th></tr></thead><tbody>${C.CUPS.map((c, i) => `<tr class="cuprow"><th colspan="3" scope="rowgroup">${U.cupIcon(i)}${c.en}</th></tr>${TRACKS.filter((t) => t.cup === i).map((t) => `<tr><th scope="row"><a href="#track-${t.id}">${U.tn(t)}</a></th>${cell(t.id, 'c')}${cell(t.id, 'l')}</tr>`).join('')}`).join('')}</tbody></table></div>
        <div><h2>Records per tier</h2>${U.bars(C.TIERS.slice(0, 9).map((t, i) => ({ label: t.n, value: m.byTier[i], color: t.c })), Math.max(1, ...m.byTier.slice(0, 9)))}${x.d ? `<p class="hint">Times last changed ${U.ago(x.d)}. The players enter them by themselves.</p>` : ''}</div></section>`;
    };
    const load = async () => {
      try { x = await G.named(arg); } catch { if (el.isConnected) blank(oops('The profile did not load. Check your connection.')); return; }
      if (!el.isConnected) return;
      if (x) { document.title = `${x.name} · Spettro`; draw(); } else box.innerHTML = `${U.head(`No player called “${esc(arg)}”`, 'The name may have changed, or the profile is not public any more.')}<div class="row"><a class="pri" href="#friends">Search again</a></div>`;
    };
    if (!G.available()) { blank('<p class="lead">Player profiles only open in the online version of the site.</p>'); return { update: () => true }; }
    load();
    U.onCat(el, (c) => { cat = c; draw(); });
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fr) { toggleFriend(b.dataset.fr, b.dataset.n); draw(); } else if (b.dataset.vs != null) { against(x.id); location.hash = 'rivals'; } else if (b.dataset.link != null) U.copy(location.href.split('#')[0] + G.href(x), 'Link copied'); else if (b.dataset.again != null) { blank(wait('Loading the profile')); load(); }
    };
    return { update: (w) => { if (x) draw(); else if (w === 'mode') load(); return true; } };
  },
};
