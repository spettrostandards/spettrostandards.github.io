// Guscio dell'app: intestazione, menu, percorsi, tasti rapidi, aggiornamento delle pagine.
import * as C from './core.js?v=22a1184d';
import { store, on, boot, demo, retry, joinLocal, setAvg, canSignIn, cloudName } from './store.js?v=22a1184d';
import * as U from './ui.js?v=22a1184d';
import { initDialogs, open, openTime, openSearch } from './dialogs.js?v=22a1184d';
import { extras } from './cloud.js?v=22a1184d';
import { arriving, bring } from './arrivo.js?v=22a1184d';
import { askName } from './nome.js?v=22a1184d';
import plancia from './views/plancia.js?v=22a1184d';
import standard from './views/standard.js?v=22a1184d';
import { piste, pista } from './views/piste.js?v=22a1184d';
import pb from './views/pb.js?v=22a1184d';
import checklist from './views/checklist.js?v=22a1184d';
import obiettivi, { pinGoal } from './views/obiettivi.js?v=22a1184d';
import calcolatore from './views/calcolatore.js?v=22a1184d';
import allenamento from './views/allenamento.js?v=22a1184d';
import statistiche from './views/statistiche.js?v=22a1184d';
import storico from './views/storico.js?v=22a1184d';
import trofei from './views/trofei.js?v=22a1184d';
import { amici, giocatore } from './views/amici.js?v=22a1184d';
import rivali from './views/rivali.js?v=22a1184d';
import carta from './views/carta.js?v=22a1184d';
import coach from './views/coach.js?v=22a1184d';
import importa from './views/importa.js?v=22a1184d';
import guida from './views/guida.js?v=22a1184d';
import profilo from './views/profilo.js?v=22a1184d';

const { $, $$, esc, icon } = U;
const routes = { dashboard: plancia, standards: standard, tracks: piste, track: pista, pb, checklist, goals: obiettivi, calculator: calcolatore, training: allenamento, stats: statistiche, history: storico, trophies: trofei, friends: amici, player: giocatore, rivals: rivali, card: carta, coach, import: importa, guide: guida, profile: profilo };
// indirizzi di quando il sito era in italiano: i vecchi link continuano a funzionare
const OLD = { plancia: 'dashboard', standard: 'standards', piste: 'tracks', pista: 'track', obiettivi: 'goals', calcolatore: 'calculator', allenamento: 'training', statistiche: 'stats', storico: 'history', trofei: 'trophies', rivali: 'rivals', carta: 'card', importa: 'import', guida: 'guide', profilo: 'profile' };
const GROUPS = [['Explore', ['dashboard', 'standards', 'tracks', 'calculator']], ['My times', ['pb', 'checklist', 'history']], ['Improve', ['goals', 'training', 'coach', 'stats', 'trophies']], ['With others', ['friends', 'rivals', 'card']], ['Site', ['import', 'guide', 'profile']]];
const NAME = Object.fromEntries(C.PAGES.map(([id, n]) => [id, n]));

let cur = null, pending = false;
const text = (h) => { try { return decodeURIComponent(h); } catch { return h; } };
const parse = () => { const h = text((location.hash || '').slice(1)), i = h.indexOf('-'), n = i < 0 ? h : h.slice(0, i), name = Object.hasOwn(OLD, n) ? OLD[n] : n; return Object.hasOwn(routes, name) ? { name, arg: i < 0 ? '' : h.slice(i + 1) } : { name: 'dashboard', arg: '' }; };

function render(keep) {
  const r = parse(), v = routes[r.name], main = $('#main'), y = scrollY;
  const el = document.createElement('div'); el.className = `view v-${r.name}${keep ? '' : ' in'}`;
  main.replaceChildren(el);
  if (!keep) setTimeout(() => el.classList.remove('in'), 1700); // l'accensione dello spettro si vede solo all'ingresso
  let api = {};
  try { api = v.render(el, r.arg) || {}; } catch (e) { console.error(e); el.innerHTML = `${U.head('Something went wrong')}<p>This page did not open. Go back to the <a href="#dashboard">dashboard</a> or reload the site.</p>`; }
  cur = { ...r, api, el }; pending = false;
  document.title = `${typeof v.title === 'function' ? v.title(r.arg) : v.title} · Spettro`;
  const tab = { track: 'tracks', player: 'friends' }[r.name] || r.name;
  $$('[data-nav]').forEach((a) => { if (a.dataset.nav === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  scrollTo(0, keep ? y : 0);
  setTimeout(() => askName(typing()), 400);
}
const typing = () => { const a = document.activeElement; return a && cur?.el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'; };

function shell() {
  const s = store.view, m = C.summary(s, store.prefs.cat).by[store.prefs.avg], t = m.n ? C.levelName(m.has).t : 9, acc = t === 9 ? '#1EF7E5' : C.TIERS[t].c;
  document.documentElement.style.setProperty('--acc', acc);
  $('#beam i').style.left = m.n ? C.posOfLevel(m.avg) * 100 + '%' : '0';
  U.names.lang = store.state.profile.names || 'en';
  const who = store.state.profile.nick || store.user?.name, st = store.mode === 'cloud' ? store.sync : store.mode === 'local' ? 'local' : 'boot';
  const tip = { saved: 'Saved to your account', saving: 'Saving', error: 'Not saved: tap for details', local: 'Data on this device', boot: 'Connecting your account', idle: '' }[st] || '';
  $('#me').innerHTML = `${store.mode === 'cloud' && store.user?.avatar ? `<img src="${esc(store.user.avatar)}" alt="" width="30" height="30" referrerpolicy="no-referrer">` : icon('profile')}<span class="who">${esc(who || (canSignIn() ? 'Sign in' : 'Profile'))}</span><i class="sy ${st}"></i>`;
  $('#me').title = tip; $('#me').setAttribute('aria-label', who || !canSignIn() ? `Profile${who ? `: ${who}` : ''}. ${tip}` : `Sign in with ${cloudName}`);
  const b = $('#banner');
  b.innerHTML = store.demo ? '<p><b>Sample data.</b> An invented player, just to show how the site looks.</p><button type="button" class="btn" data-demo-off>Back to mine</button>'
    : store.sync === 'error' ? `<p><b>Not saved.</b> ${store.syncCode === 'quota_exceeded' ? 'The storage of this site is full.' : 'The connection is not responding: your times stay here until it comes back.'}</p><button type="button" class="btn" data-retry>Try again</button>`
      : store.localLeft ? '<p>This device has times that are not in your account.</p><button type="button" class="pri" data-join="1">Merge them</button><button type="button" class="btn" data-join="">Leave them out</button>'
        : store.refused ? '<p><b>Your account is not opening.</b> You are signed in, but for now your times stay on this device.</p><button type="button" class="btn" data-retry>Try again</button>'
          : store.mode === 'boot' && store.slow ? '<p>Your account is not responding yet. What you enter stays here and is merged as soon as it comes back.</p>' : '';
  b.hidden = !b.innerHTML;
}

function refresh(what) {
  shell();
  if (!cur) return;
  if (what === 'sync') { if (cur.name === 'profile') cur.api.update?.(what); return; }
  if (what === 'avg') {
    // il gruppo di pulsanti viene ridisegnato: chi usa la tastiera resta dov'era
    const had = document.activeElement?.dataset?.seg === 'avg'; cur.api.update?.(what);
    if (had) $(`[data-seg="avg"][data-v="${store.prefs.avg}"]`, cur.el)?.focus({ preventScroll: true });
    return;
  }
  if (what === 'demo') { if (typing() && !store.demo) { if (cur.api.update?.(what)) return; } render(true); return; }
  let ok = false; try { ok = cur.api.update?.(what); } catch (e) { console.error(e); }
  if (what === 'mode') setTimeout(() => askName(typing()), 400);
  if (ok) return;
  if (typing()) pending = true; else render(true);
}

const link = (id) => `<a href="#${id}" data-nav="${id}">${icon(id)}<span>${NAME[id]}</span></a>`;
const groups = () => GROUPS.map(([g, ids]) => `<div><h2>${g}</h2>${ids.filter((i) => i !== 'coach' || store.coach).map(link).join('')}</div>`).join('');
function build() {
  const { z0, zw } = C.ZONES, stops = []; let x = 0;
  for (const [c, w] of [[C.TIERS[9].c, z0], ...[8, 7, 6, 5, 4, 3, 2, 1].map((t) => [C.TIERS[t].c, zw]), ['#fff', 1 - z0 - zw * 8]]) { stops.push(`${c} ${(x * 100).toFixed(2)}% ${((x + w) * 100).toFixed(2)}%`); x += w; }
  $('#beam').style.background = `linear-gradient(90deg,${stops.join(',')})`;
  $('#rail').innerHTML = groups();
  $('#dock').innerHTML = `${link('dashboard')}${link('standards')}<button type="button" id="add" aria-label="Add a time">${icon('piu')}</button>${link('checklist')}${link('friends')}`;
}

function start(data) {
  build(); U.autoTime(); initDialogs(); shell();
  on((w) => refresh(w));
  addEventListener('hashchange', () => { const d = $('#dlg'); if (d.open) d.close(); render(); });
  $('#dlg').addEventListener('close', () => setTimeout(() => askName(typing()), 400));
  document.addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) render(true); }, 80));
  document.addEventListener('click', (e) => {
    if (e.target.closest('.skip')) { e.preventDefault(); $('#main').focus(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.seg === 'avg') setAvg(b.dataset.v);
    else if (b.id === 'add' || b.id === 'add2') openTime(cur?.name === 'track' ? { id: cur.arg } : {});
    else if (b.id === 'find') openSearch();
    else if (b.id === 'more') { open(`<div class="mh"><h2>All pages</h2><button type="button" class="ib" data-close aria-label="Close">${icon('x')}</button></div><nav class="menu">${groups()}</nav>`, { cls: 'sheet full' }).querySelector('.menu').onclick = (x) => { if (x.target.closest('a')) $('#dlg').close(); }; } else if (b.dataset.pin) pinGoal(b.dataset.pin);
    else if (b.dataset.demo != null) { demo(true); scrollTo(0, 0); } else if (b.dataset.demoOff != null) demo(false);
    else if (b.dataset.retry != null && !b.closest('#pf-a')) retry();
    else if (b.dataset.join != null && b.closest('#banner')) joinLocal(!!b.dataset.join);
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('#dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); } else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openTime(cur?.name === 'track' ? { id: cur.arg } : {}); }
  });
  if (data?.hash && !location.hash) history.replaceState(null, '', data.hash);
  const moved = arriving();
  boot(data);
  render();
  moved.then(bring);
  if (data?.view && cur.api.restore) { try { cur.api.restore(data.view); } catch { /* bozza di una versione vecchia */ } }
  if (data?.y) scrollTo(0, data.y);
  window.claude?.hot?.snapshot?.(() => ({ hash: location.hash, y: scrollY, demo: !!store.demo, view: cur?.api.hot?.() }));
  // il coach c'e' solo dove Claude puo' rispondere
  extras.sample().then((s) => { if (s) { store.coach = true; $('#rail').innerHTML = groups(); const n = cur?.name; $$('[data-nav]').forEach((a) => { if (a.dataset.nav === n) a.setAttribute('aria-current', 'page'); }); } });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
