// Dati del giocatore: ogni modifica passa da act(), che aggiorna lo schermo subito e poi salva.
// Con un account i dati vanno nel cloud (adattatore in cloud.js); senza, restano su questo dispositivo.
import * as C from './core.js?v=22a1184d';
import { cloud } from './cloud.js?v=22a1184d';

const LS = 'spettro.v1', PEND = 'spettro.pend', PREF = 'spettro.pref', PUBS = 'spettro.pub';
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* niente */ } },
};
const plain = (o) => JSON.parse(JSON.stringify(o));

export const store = {
  state: C.emptyState(),
  demo: null,            // stato d'esempio mostrato al posto dei dati veri
  mode: 'boot',          // boot | local | cloud
  sync: 'idle',          // idle | saving | saved | error
  user: null,            // {id, name, avatar}
  localLeft: null,       // dati rimasti sul dispositivo da unire all'account
  refused: null,         // utente entrato, ma l'account non fa aprire i suoi dati
  pubError: '',          // perche' il profilo pubblico non si aggiorna
  canFind: !!cloud.topPlayers, // si possono cercare gli altri giocatori
  prefs: { cat: 0, kind: 'c', track: 'lc', avg: 'b', ...(ls.get(PREF) || {}) },
  t0: Date.now(),
  get view() { return this.demo || this.state; },
  /** Vero nei primi istanti, mentre l'account risponde: le pagine mostrano "carico" invece di "vuoto". */
  get waiting() { return this.mode === 'boot' && !this.demo && C.isEmpty(this.state) && Date.now() - this.t0 < 5000; },
};
const subs = new Set();
export const on = (fn) => { subs.add(fn); return () => subs.delete(fn); };
const emit = (what = 'data') => { for (const f of [...subs]) f(what); };

export function pref(patch) { Object.assign(store.prefs, patch); ls.set(PREF, store.prefs); }
/** Quali record contano nella media: vale per tutto il sito. */
export function setAvg(which) { pref({ avg: which }); emit('avg'); }

/* ---------- modifiche ---------- */

const HEAD = 'profilo', SES = 'sessioni';
/** Applica un'operazione a uno stato e dice quali documenti ha toccato. Senza effetti esterni. */
export function reduce(s, op) {
  const n = { ...s }, touched = new Set();
  let info = null;
  switch (op.type) {
    case 'time': { const r = C.applyTime(s.tracks[op.id], op.cat, op.kind, op.rec, op.t); n.tracks = { ...s.tracks, [op.id]: r.track }; touched.add('t-' + op.id); info = r; break; }
    case 'note': n.tracks = { ...s.tracks, [op.id]: { pb: {}, h: [], ...(s.tracks[op.id] || {}), note: op.note.slice(0, 2000) } }; touched.add('t-' + op.id); break;
    case 'track': n.tracks = { ...s.tracks }; if (op.track) n.tracks[op.id] = op.track; else delete n.tracks[op.id]; touched.add('t-' + op.id); break;
    case 'history.del': { const t = s.tracks[op.id]; if (!t) break; n.tracks = { ...s.tracks, [op.id]: { ...t, h: t.h.filter((x) => !(x.k === op.k && x.ms === op.ms && x.d === op.d)) } }; touched.add('t-' + op.id); break; }
    case 'profile': n.profile = plain({ ...s.profile, ...op.patch }); touched.add(HEAD); break;
    case 'goal.add': n.goals = [...s.goals.filter((g) => g.id !== op.goal.id), op.goal]; touched.add(HEAD); break;
    case 'goal.del': n.goals = s.goals.filter((g) => g.id !== op.id); touched.add(HEAD); break;
    case 'rival.add': n.rivals = [...s.rivals.filter((r) => r.id !== op.rival.id), op.rival]; touched.add(HEAD); break;
    case 'rival.del': n.rivals = s.rivals.filter((r) => r.id !== op.id); touched.add(HEAD); break;
    case 'friend.add': n.friends = [...s.friends.filter((f) => f.id !== op.friend.id), op.friend]; touched.add(HEAD); break;
    case 'friend.del': n.friends = s.friends.filter((f) => f.id !== op.id); touched.add(HEAD); break;
    case 'session.save': n.sessions = [...s.sessions.filter((x) => x.id !== op.session.id), op.session].slice(-80); touched.add(SES); break;
    case 'session.del': n.sessions = s.sessions.filter((x) => x.id !== op.id); touched.add(SES); break;
    case 'replace': case 'merge': {
      const to = op.type === 'merge' ? C.mergeStates(s, op.state) : { ...C.emptyState(), ...op.state };
      for (const id of new Set([...Object.keys(s.tracks), ...Object.keys(to.tracks)])) if (JSON.stringify(s.tracks[id]) !== JSON.stringify(to.tracks[id])) touched.add('t-' + id);
      touched.add(HEAD); touched.add(SES);
      return { state: to, touched, info };
    }
    default: throw new Error('unknown operation: ' + op.type);
  }
  return { state: n, touched, info };
}

const queue = [];          // operazioni fatte prima che il cloud risponda
const dirty = new Set();   // documenti da salvare
let flushing = false, timer = 0, tries = 0;

export function act(op) {
  if (store.demo) { store.demo = null; emit('demo'); }
  op.t ??= Date.now();
  const r = reduce(store.state, op);
  store.state = r.state;
  if (store.mode === 'boot') queue.push(op);
  r.touched.forEach((d) => dirty.add(d));
  // obiettivi raggiunti con questo tempo
  if (op.type === 'time' && op.rec) {
    for (const g of store.state.goals) if (!g.done && g.track === op.id && g.kind === op.kind) {
      const pb = C.getPB(store.state, g.track, g.cat, g.kind);
      if (pb && pb.lv <= g.lv) { const q = reduce(store.state, { type: 'goal.add', goal: { ...g, done: C.dayOf() } }); store.state = q.state; q.touched.forEach((d) => dirty.add(d)); (r.goals ||= []).push(g); }
    }
  }
  save();
  emit('data');
  return { ...r.info, goals: r.goals };
}
/** Come act('time'), ma restituisce anche una funzione per tornare indietro. */
export function setTime(id, cat, kind, rec) {
  const before = store.state.tracks[id], from = C.getPB(store.state, id, cat, kind);
  const info = act({ type: 'time', id, cat, kind, rec });
  return { ...info, from, to: C.getPB(store.state, id, cat, kind), undo: () => act({ type: 'track', id, track: before }) };
}

const docOf = (d, s = store.state) => (d === HEAD ? { profile: s.profile, ghosts: s.ghosts, goals: s.goals, rivals: s.rivals, friends: s.friends } : d === SES ? { list: s.sessions } : s.tracks[d.slice(2)] || null);

function save() {
  if (store.mode === 'cloud') {
    ls.set(PEND, { uid: store.user.id, docs: Object.fromEntries([...dirty].map((d) => [d, docOf(d)])) });
    store.sync = 'saving';
    clearTimeout(timer); timer = setTimeout(flush, 500);
  } else if (!ls.set(LS, store.state)) store.sync = 'error';
  else store.sync = 'saved';
}

async function flush() {
  if (flushing || store.mode !== 'cloud') return;
  flushing = true;
  try {
    while (dirty.size) {
      const d = [...dirty][0], data = docOf(d);
      dirty.delete(d);
      try { if (data) await cloud.write(store.user.id, d, plain(data)); else await cloud.remove(store.user.id, d); } catch (e) { dirty.add(d); throw e; }
      tries = 0;
    }
    ls.del(PEND); store.sync = 'saved'; publishSoon();
  } catch (e) {
    if (e?.code === 'invalid_argument' || e?.code === 'permission-denied') {
      // questo account puo' solo leggere: i dati restano sul dispositivo
      store.mode = 'local'; store.readonly = true; ls.set(LS, store.state); ls.del(PEND); dirty.clear(); store.sync = 'saved';
    } else {
      store.sync = 'error'; store.syncCode = e?.code || '';
      if (++tries < 5 && e?.code !== 'quota_exceeded') timer = setTimeout(flush, 1500 * 2 ** tries + Math.random() * 800);
    }
  } finally { flushing = false; emit('sync'); }
}
export const retry = () => {
  if (store.refused) { store.mode = 'boot'; store.t0 = Date.now(); connect(store.refused); emit('mode'); return; }
  tries = 0; store.sync = 'saving'; emit('sync'); flush(); };

/* ---------- profilo pubblico ---------- */

/** La riga pubblica: nome utente, bio e tempi. Nient'altro esce dal profilo. Il nome si salva minuscolo, cosi' si trova comunque lo si scriva. */
export const publicCard = (s) => { const m = C.summary(s, 0); return { nick: C.userKey(s.profile.nick).slice(0, 24) || 'no name', code: C.encodeCard(s), avg: Math.round(m.avg * 100) / 100, n: m.n, god: m.byTier[0], d: C.dayOf() }; };
export const isPublic = (p = store.state.profile) => p.pub === true && !!p.nick;
/** Chi e' entrato e non ha ancora scelto nome utente e bio. */
export const needsName = () => store.mode === 'cloud' && !!store.canPublish && !store.state.profile.card && !store.localLeft;

let pubTimer = 0;
function publishSoon() {
  if (!cloud.publish || !store.canPublish) return;
  clearTimeout(pubTimer);
  pubTimer = setTimeout(async () => {
    const uid = store.user?.id; if (!uid || store.mode !== 'cloud') return;
    const card = isPublic() ? publicCard(store.state) : null, sig = card ? JSON.stringify({ ...card, d: '' }) : '-', last = ls.get(PUBS);
    // si scrive solo quando cambia qualcosa: ogni scrittura consuma la quota gratuita del database
    if (last?.uid === uid && last.sig === sig) return;
    try { await cloud.publish(uid, card); ls.set(PUBS, { uid, sig }); if (store.pubError) { store.pubError = ''; emit('sync'); } } catch (e) { store.pubError = e?.code || 'x'; emit('sync'); }
  }, 1500);
}
export const retryPublic = () => { store.pubError = ''; ls.del(PUBS); publishSoon(); emit('sync'); };

/* ---------- avvio ---------- */

function assemble(docs) {
  const raw = { tracks: {} };
  for (const [id, d] of Object.entries(docs)) { if (id === HEAD) Object.assign(raw, d); else if (id === SES) raw.sessions = d.list; else if (id.startsWith('t-')) raw.tracks[id.slice(2)] = d; }
  return C.sanitize({ ...raw, tracks: raw.tracks });
}

let stopWatch = null;
function toLocal() {
  if (store.mode === 'local') return;
  store.mode = 'local'; store.user = null; queue.length = 0;
  if (dirty.size) { ls.set(LS, store.state); dirty.clear(); store.sync = 'saved'; }
  emit('mode');
}

function connect(user) {
  store.user = user; store.refused = null; store.slow = false;
  stopWatch?.();
  let first = true;
  const slow = setTimeout(() => { if (first) { store.slow = true; emit('sync'); } }, 10000);
  stopWatch = cloud.watch(user.id, (docs, fromCache) => {
    const next = assemble(docs);
    if (first) {
      if (fromCache) { if (!queue.length && Object.keys(docs).length) { store.state = next; emit('data'); } return; }
      first = false; clearTimeout(slow); store.slow = false;
      const local = C.sanitize(ls.get(LS)), pend = ls.get(PEND);
      store.mode = 'cloud'; store.state = next;
      // quello che non era arrivato al cloud l'ultima volta vale piu' della copia nel cloud
      if (pend?.uid === user.id && pend.docs) {
        const m = { ...docs };
        for (const [k, v] of Object.entries(pend.docs)) { if (v) m[k] = v; else delete m[k]; dirty.add(k); }
        store.state = assemble(m); save();
      }
      for (const op of queue.splice(0)) act(op);
      if (C.hasData(local)) {
        const cur = store.state, m = C.mergeStates(cur, local);
        // si chiede solo se il dispositivo ha tempi diversi; amici, obiettivi e il resto si aggiungono da soli
        if (!C.isEmpty(cur) && JSON.stringify(m.tracks) !== JSON.stringify(cur.tracks)) store.localLeft = local;
        else { if (JSON.stringify(m) !== JSON.stringify(cur)) act({ type: 'merge', state: local }); ls.del(LS); }
      }
      store.sync = dirty.size ? 'saving' : 'saved';
      emit('mode'); publishSoon();
      return;
    }
    // arrivano modifiche da un altro dispositivo: non tocco cio' che sto ancora salvando
    const s = { ...next, tracks: { ...next.tracks } };
    for (const d of dirty) { if (d === HEAD) Object.assign(s, { profile: store.state.profile, ghosts: store.state.ghosts, goals: store.state.goals, rivals: store.state.rivals, friends: store.state.friends }); else if (d === SES) s.sessions = store.state.sessions; else { const id = d.slice(2); if (store.state.tracks[id]) s.tracks[id] = store.state.tracks[id]; else delete s.tracks[id]; } }
    if (flushing) return;
    if (JSON.stringify(s) !== JSON.stringify(store.state)) { store.state = s; emit('data'); }
  }, () => { clearTimeout(slow); if (first) { first = false; if (cloud.signIn) store.refused = user; toLocal(); } else { store.sync = 'error'; emit('sync'); } });
}

export function joinLocal(yes) {
  const l = store.localLeft; store.localLeft = null;
  if (yes && l) act({ type: 'merge', state: l });
  ls.del(LS); emit('mode');
}

export async function boot(saved) {
  const local = C.sanitize(ls.get(LS));
  if (C.hasData(local)) store.state = local;
  if (saved?.demo) store.demo = C.virtualPlayers.esempio();
  emit('data');
  setTimeout(() => { if (store.mode === 'boot') emit('mode'); }, 5100);
  try {
    await cloud.start({
      in: (user, { canPublish = false } = {}) => { store.canPublish = canPublish; store.mode = 'boot'; connect(user); },
      out: () => { stopWatch?.(); clearTimeout(pubTimer); stopWatch = null; store.refused = null; store.pubError = ''; if (store.mode === 'cloud') { store.state = C.sanitize(ls.get(LS)); dirty.clear(); } store.mode = 'x'; toLocal(); emit('data'); },
      none: () => toLocal(),
    });
  } catch { toLocal(); }
}
export const canSignIn = () => !!cloud.signIn && store.mode !== 'cloud' && !store.refused;
export const signIn = () => cloud.signIn();
export const signOut = () => cloud.signOut();
export const cloudName = cloud.name;
/** Solo nella versione con Google: pagina sulla privacy ed eliminazione dell'account. */
export const cloudPrivacy = cloud.privacy || '';
export const canRemove = () => !!cloud.deleteAccount && store.mode === 'cloud';
export async function removeAccount() {
  const u = store.user;
  try {
    await cloud.deleteAccount(u.id, () => { clearTimeout(timer); clearTimeout(pubTimer); stopWatch?.(); stopWatch = null; dirty.clear(); ls.del(PEND); ls.del(LS); ls.del(PUBS); });
  } catch (e) { if (!stopWatch && store.user) { store.mode = 'boot'; connect(u); } throw e; }
}

/** Cancella tutto cio' che riguarda questo giocatore. */
export async function wipe() {
  const before = store.state;
  act({ type: 'replace', state: C.emptyState() });
  if (store.mode === 'cloud' && cloud.publish && store.canPublish) { try { await cloud.publish(store.user.id, null); ls.set(PUBS, { uid: store.user.id, sig: '-' }); } catch { /* niente */ } }
  return () => act({ type: 'replace', state: before });
}
export const demo = (yes) => { store.demo = yes ? C.virtualPlayers.esempio() : null; emit('demo'); };
