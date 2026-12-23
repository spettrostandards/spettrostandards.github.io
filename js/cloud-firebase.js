// Account con Google sul tuo dominio: accesso con Firebase Authentication, dati in Cloud Firestore.
// Ogni giocatore legge e scrive solo utenti/<id>/dati (vedi firestore.rules).
// La classifica e' in giocatori/<id>: la leggono tutti, ognuno scrive solo la propria riga.
import { firebaseConfig } from './firebase-config.js?v=2a58e5ff';

const V = '13.5.0', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const ready = !!firebaseConfig.apiKey && !/INCOLLA/.test(firebaseConfig.apiKey);
let A, F, auth, db;

async function load() {
  const [app, a, f] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map((x) => import(CDN + x)));
  A = a; F = f;
  const it = app.initializeApp(firebaseConfig);
  auth = a.getAuth(it); a.useDeviceLanguage(auth);
  // copia locale: il sito funziona anche senza rete e salva appena torna
  try { db = f.initializeFirestore(it, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }) }); } catch { db = f.getFirestore(it); }
  if (window.__spettroEmulatore) a.connectAuthEmulator(auth, window.__spettroEmulatore, { disableWarnings: true });
}

export const cloud = {
  name: 'Google',
  privacy: 'privacy.html',
  async start(cb) {
    if (!ready) { console.info('Spettro: Firebase is not set up yet, so the data stays on this device.'); return cb.none(); }
    await load();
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
  watchPlayers: (next, fail) => F.onSnapshot(F.query(F.collection(db, 'giocatori'), F.orderBy('avg'), F.limit(200)), (s) => next(s.docs.map((x) => ({ ...x.data(), id: x.id }))), fail),
};
if (ready) {
  cloud.signIn = async () => { if (!auth) await load(); const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await A.signInWithPopup(auth, p); };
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
