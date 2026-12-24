// Tempi portati dal vecchio indirizzo del sito, dentro il link (#moved=…).
// Un link lo puo' scrivere chiunque: quello che arriva si ripulisce e si unisce solo se il giocatore dice di si'.
import * as C from './core.js?v=22a1184d';
import { store, act } from './store.js?v=22a1184d';
import { confirmBox } from './dialogs.js?v=22a1184d';
import * as U from './ui.js?v=22a1184d';

const DONE = 'spettro.arrivo', MAX = 3e6;

/** Toglie subito i dati dall'indirizzo e li legge. Restituisce {state, key} oppure null. */
export async function arriving() {
  const m = location.hash.match(/^#moved=([01])([A-Za-z0-9_-]+)$/);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  const key = m[2].length + m[2].slice(-40);
  try { if (localStorage.getItem(DONE) === key) return null; } catch { /* niente memoria: si chiede */ }
  try {
    const bin = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), parts = [];
    let s = new Blob([bin]).stream(), n = 0;
    if (m[1] === '1') s = s.pipeThrough(new DecompressionStream('deflate-raw'));
    for (const r = s.getReader(); ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX) { r.cancel(); return null; } parts.push(value); }
    return { state: C.sanitize(JSON.parse(await new Blob(parts).text())), key };
  } catch { return null; }
}

/** Chiede se unire i dati arrivati, ma solo quando qui manca qualcosa. */
export async function bring(x) {
  if (!x) return;
  const cur = store.state, m = C.mergeStates(cur, x.state), n = Object.values(x.state.tracks).reduce((a, t) => a + Object.keys(t.pb).length, 0);
  if (!['tracks', 'goals', 'rivals', 'friends', 'sessions'].some((k) => JSON.stringify(m[k]) !== JSON.stringify(cur[k])) && Object.keys(m.profile).every((k) => m.profile[k] === cur.profile[k])) return;
  if (!await confirmBox('Bring your times here?', `The old address of this site has ${n ? U.plural(n, 'time', 'times') : 'a profile'} saved only on this device. Do you want ${n > 1 ? 'them' : 'it'} here too?`, 'Bring here')) return;
  act({ type: 'merge', state: x.state });
  try { localStorage.setItem(DONE, x.key); } catch { /* si chiedera' di nuovo */ }
  U.toast(n ? `${U.plural(n, 'time', 'times')} brought here` : 'Your profile is here');
}
