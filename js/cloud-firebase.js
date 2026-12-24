// Account con Google sul tuo dominio: accesso con Firebase Authentication, dati in Cloud Firestore.
// Ogni giocatore legge e scrive solo utenti/<id>/dati (vedi firestore.rules).
// I profili pubblici sono in giocatori/<id>: li leggono tutti, ognuno scrive solo il proprio.
import { firebaseConfig } from './firebase-config.js?v=22a1184d';

const V = '13.5.0', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const ready = !!firebaseConfig.apiKey && !/INCOLLA/.test(firebaseConfig.apiKey);
let A, F, auth, db, loading = null;

/** Le librerie si caricano una volta sola; se non riesce, la prossima volta si riprova. */
const up = () => (loading ??= load().catch((e) => { loading = null; throw e; }));
async function load() {
  const [app, a, f] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map((x) => import(CDN + x)));
  A = a; F = f;
  const it = app.initializeApp(firebaseConfig);
  auth = a.getAuth(it); a.useDeviceLanguage(auth);
  // copia locale: il sito funziona anche senza rete e salva appena torna
  try { db = f.initializeFirestore(it, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }) }); } catch { db = f.getFirestore(it); }
  if (window.__spettroEmulatore) a.connectAuthEmulator(auth, window.__spettroEmulatore, { disableWarnings: true });
}

/** Righe di una ricerca. Senza rete la libreria risponde "vuoto" dalla copia locale: qui conta come errore, altrimenti sembrerebbe che non ci sia nessuno. */
const rows = (s) => { if (!s.docs.length && s.metadata.fromCache) throw Object.assign(new Error('offline'), { code: 'unavailable' }); return s.docs.map((x) => ({ ...x.data(), id: x.id })); };

export const cloud = {
  name: 'Google',
  privacy: 'privacy.html',
  async start(cb) {
    if (!ready) { console.info('Spettro: Firebase is not set up yet, so the data stays on this device.'); return cb.none(); }
    await up();
    let first = true;
    A.onAuthStateChanged(auth, (u) => {
      if (u) cb.in({ id: u.uid, name: u.displayName || '', avatar: u.photoURL || '' }, { canPublish: true });
      else if (first) cb.none();
      else cb.out();
      first = false;
    });
  },
  watch(uid, next, fail) {
    // con i metadati arriva anche l'avviso "dati confermati dal server", che serve a sapere quando unire
    return F.onSnapshot(F.collection(db, 'utenti', uid, 'dati'), { includeMetadataChanges: true },
      (s) => next(Object.fromEntries(s.docs.map((x) => [x.id, x.data()])), s.metadata.fromCache), fail);
  },
  write: (uid, id, data) => F.setDoc(F.doc(db, 'utenti', uid, 'dati', id), data),
  remove: (uid, id) => F.deleteDoc(F.doc(db, 'utenti', uid, 'dati', id)),
  publish: (uid, data) => (data ? F.setDoc(F.doc(db, 'giocatori', uid), data) : F.deleteDoc(F.doc(db, 'giocatori', uid))),
};
if (ready) {
  // profili degli altri: si leggono solo quando servono e poche righe alla volta, perche' le letture gratuite sono contate
  cloud.topPlayers = async (n) => { await up(); return rows(await F.getDocs(F.query(F.collection(db, 'giocatori'), F.orderBy('avg'), F.limit(n)))); };
  /** Nomi che iniziano cosi', salvati in minuscolo. fresh: chiede per forza al server. */
  cloud.findPlayers = async (key, n, fresh) => { await up(); return rows(await (fresh ? F.getDocsFromServer : F.getDocs)(F.query(F.collection(db, 'giocatori'), F.orderBy('nick'), F.startAt(key), F.endAt(key + '\uf8ff'), F.limit(n)))); };
  cloud.getPlayer = async (id) => { await up(); const x = await F.getDoc(F.doc(db, 'giocatori', id)); return x.exists() ? { ...x.data(), id: x.id } : null; };
  cloud.signIn = async () => { if (!auth) await up(); const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await A.signInWithPopup(auth, p); };
  cloud.signOut = () => A.signOut(auth);
  /** Elimina i dati e poi l'account. Prima la conferma d'identita': se non riesce, non si tocca niente. */
  cloud.deleteAccount = async (uid, stop) => {
    const u = auth.currentUser;
    if (Date.now() - Date.parse(u.metadata.lastSignInTime) > 240000) await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider());
    stop();
    const docs = await F.getDocs(F.collection(db, 'utenti', uid, 'dati'));
    await Promise.all(docs.docs.map((d) => cloud.remove(uid, d.id)));
    await cloud.publish(uid, null);
    await A.deleteUser(u);
  };
}

/** Fuori da Claude non ci sono coach e lettura delle foto; i file si scaricano come in ogni sito. */
export const extras = {
  sample: async () => null,
  downloads: async () => ({
    async save({ filename, data }) {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a');
      a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
      return { status: 'saved' };
    },
  }),
};
