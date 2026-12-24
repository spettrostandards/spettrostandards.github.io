// Profili pubblici degli altri giocatori: elenco, ricerca per nome, uno solo.
// Ogni riga letta consuma la quota gratuita del database: si tiene in memoria per qualche minuto.
import * as C from './core.js?v=22a1184d';
import { cloud } from './cloud.js?v=22a1184d';
import { store, publicCard, isPublic } from './store.js?v=22a1184d';

export const TOP = 50;
const TTL = 3e5, byId = new Map(), fresh = (t) => Date.now() - t < TTL;
let top = null, topAsk = null;

/** Riga del database ripulita: quello che scrivono gli altri non e' mai fidato. */
function clean(p) {
  const d = C.decodeCard(p?.code); if (d.error || !p.id) return null;
  const key = C.userKey(p.nick).slice(0, 24), own = C.cleanBio(d.state.profile.nick), name = (C.userKey(own) === key ? own : C.cleanBio(String(p.nick ?? '')).slice(0, 24)) || 'No name';
  d.state.profile.nick = name;
  return { id: String(p.id), key, name, bio: d.bio, code: String(p.code).split('.')[0], state: d.state, m: C.summary(d.state, 0), d: /^\d{4}-\d\d-\d\d$/.test(p.d) ? p.d : '' };
}
const keep = (p) => { const x = clean(p); if (x) byId.set(x.id, { t: Date.now(), x }); return x; };
/** Il mio profilo come lo vedono gli altri, sempre aggiornato senza rileggerlo. */
export const mine = () => (store.mode === 'cloud' && isPublic() ? clean({ ...publicCard(store.state), id: store.user.id }) : null);
const withMe = (l) => { const me = mine(), id = store.mode === 'cloud' ? store.user?.id : null; return [...l.filter((x) => x.id !== id), ...(me ? [me] : [])]; };

export const available = () => !!cloud.topPlayers;

/** I giocatori con la media migliore. all: sono tutti, non ce ne sono altri. */
export async function list(force = false) {
  if (!force && top && fresh(top.t)) return { list: withMe(top.list), all: top.all };
  topAsk ??= cloud.topPlayers(TOP).then((l) => { top = { t: Date.now(), list: l.map(keep).filter(Boolean), all: l.length < TOP }; }).finally(() => { topAsk = null; });
  await topAsk;
  return { list: withMe(top.list), all: top.all };
}

/** Ricerca per nome utente: prima chi inizia cosi', poi chi lo contiene. */
export async function find(text) {
  const q = C.userKey(text); if (!q) return [];
  const l = await list(), got = new Map(l.list.filter((x) => x.key.includes(q)).map((x) => [x.id, x]));
  if (!l.all && q.length > 1) for (const p of await cloud.findPlayers(q, 20)) { const x = keep(p); if (x && !got.has(x.id)) got.set(x.id, x); }
  return withMe([...got.values()]).filter((x) => x.key.includes(q)).sort((a, b) => b.key.startsWith(q) - a.key.startsWith(q) || a.key.length - b.key.length || a.m.avg - b.m.avg).slice(0, 30);
}

export async function get(id) {
  if (store.mode === 'cloud' && id === store.user?.id) return mine();
  const c = byId.get(id); if (c && fresh(c.t)) return c.x;
  if (top?.all && fresh(top.t)) return null; // l'elenco li contiene tutti: se non c'e', il profilo non e' piu' pubblico
  const p = await cloud.getPlayer(id); if (!p) { byId.delete(id); return null; }
  return keep(p);
}

/** Il giocatore con esattamente questo nome. Se due lo hanno, viene prima un amico, poi chi ha piu' tempi. */
export async function named(name) {
  const k = C.userKey(name), fr = new Set(store.state.friends.map((f) => f.id)), pick = (l) => l.filter((x) => x.key === k).sort((a, b) => fr.has(b.id) - fr.has(a.id) || b.m.n - a.m.n)[0] || null;
  const l = await list(), hit = pick(l.list);
  if (hit || l.all) return hit;
  return pick((await cloud.findPlayers(k, 10)).map(keep).filter(Boolean));
}

/** Il nome utente e' gia' di un altro? Chiede al server; senza rete fallisce, e chi chiama lo dice. */
export async function taken(name) {
  const k = C.userKey(name), me = store.user?.id, other = (p) => C.userKey(p.nick ?? p.key) === k && p.id !== me;
  if ((await cloud.findPlayers(k, 10, true)).some(other)) return true;
  return (await list()).list.some(other); // i profili della prima versione avevano anche le maiuscole
}
export const href = (x) => '#player-' + encodeURIComponent(x.key);
