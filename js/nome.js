// Nome utente e bio: la finestra del primo accesso e i campi usati anche nel profilo.
import * as C from './core.js?v=22a1184d';
import { store, act, pref, needsName } from './store.js?v=22a1184d';
import * as U from './ui.js?v=22a1184d';
import * as G from './players.js?v=22a1184d';
import { open } from './dialogs.js?v=22a1184d';
const { $, esc } = U;

/** Controlla il nome mentre si scrive. Restituisce check(): vero se si puo' salvare. */
export function nameField(input, out) {
  let turn = 0, timer = 0; const seen = new Map();
  const say = (t, cls = '') => { out.innerHTML = t ? `<span class="${cls || 'hint'}">${t}</span>` : ''; input.toggleAttribute('aria-invalid', false); if (cls === 'err') input.setAttribute('aria-invalid', 'true'); };
  const mine = (v) => !!store.state.profile.card && C.userKey(v) === C.userKey(store.state.profile.nick);
  const ask = async (v) => { const k = C.userKey(v); if (!seen.has(k)) seen.set(k, await G.taken(v)); return seen.get(k); };
  const check = async () => {
    clearTimeout(timer); const n = ++turn, v = input.value.trim(), bad = C.nameError(v);
    if (bad) { say(bad, 'err'); return false; }
    if (mine(v)) { say(''); return true; }
    say('Checking the name');
    try {
      const no = await ask(v); if (n !== turn) return false;
      say(no ? `${esc(v)} is taken: try another one` : `${esc(v)} is free`, no ? 'err' : 'good'); return !no;
    } catch { if (n === turn) say('The name could not be checked: look at your connection and try again', 'err'); return false; }
  };
  input.addEventListener('input', () => {
    clearTimeout(timer); turn++; const v = input.value.trim(), bad = C.nameError(v);
    // finche' e' solo corto non e' un errore: si sta ancora scrivendo
    if (bad) say(bad, [...v].length < 3 && !/^(No|Only)/.test(bad) ? '' : 'err'); else if (mine(v)) say(''); else { say('Checking the name'); timer = setTimeout(check, 450); }
  });
  return check;
}
/** Conta i caratteri della bio. */
export const bioField = (area, count) => { const f = () => { count.textContent = `${[...C.cleanBio(area.value)].length}/${C.BIO_MAX}`; }; area.addEventListener('input', f); f(); };
export const BIO_HINT = 'Funky Kong and Bowser Bike. Going for Hero on every track.';

// "non ora" vale per quell'account e per quel giorno: sullo stesso dispositivo puo' entrare un'altra persona
const notNow = () => `${store.user?.id} ${C.dayOf()}`;

export function openName() {
  const p = store.state.profile, start = C.nameFrom(p.nick || '');
  const d = open(`<h2>Set up your profile</h2><form id="nm-f" novalidate>
    <label class="f"><span>Username</span><input id="nm-n" maxlength="20" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-describedby="nm-o" value="${esc(start)}"></label><div id="nm-o" class="fo" aria-live="polite"></div>
    <label class="f"><span>Bio<i id="nm-c"></i></span><textarea id="nm-b" rows="3" maxlength="240" placeholder="${BIO_HINT}">${esc(p.bio || '')}</textarea></label>
    <p class="pubn"><b>Your profile is public.</b> Anyone can search for you and see your username, your bio and all your times. Your Google name, email and photo stay private: leave personal details out of here too.</p>
    <div class="row end"><button type="button" class="btn" data-close>Not now</button><button class="pri" id="nm-ok">Save profile</button></div></form>`, { close: () => { if (!store.state.profile.card) pref({ later: notNow() }); } });
  const n = $('#nm-n', d), b = $('#nm-b', d), ok = $('#nm-ok', d), check = nameField(n, $('#nm-o', d));
  bioField(b, $('#nm-c', d));
  if (start) check(); else $('#nm-o', d).innerHTML = '<span class="hint">3 to 20 letters, numbers, dots, dashes or underscores</span>';
  setTimeout(() => { if (d.open && matchMedia('(hover:hover)').matches) n.focus(); }, 60); // sul telefono la tastiera coprirebbe la finestra
  $('#nm-f', d).onsubmit = async (e) => {
    e.preventDefault(); if (ok.disabled) return;
    ok.disabled = true; const good = await check(); ok.disabled = false;
    if (!d.open || !ok.isConnected) return;
    if (!good) { n.focus(); return; }
    const nick = n.value.normalize('NFC').trim();
    act({ type: 'profile', patch: { nick, bio: C.cleanBio(b.value) || null, card: 1, pub: true } });
    d.close(); U.toast(`Profile saved: your friends can find you as ${nick}`);
  };
}

let asked = null;
/** Dopo l'accesso si chiede una volta; chi dice "non ora" lo ritrova un altro giorno, o nel profilo. */
export function askName(busy) {
  if (busy || !needsName() || !G.available() || asked === store.user.id || store.prefs.later === notNow() || $('#dlg').open) return;
  asked = store.user.id; openName();
}
