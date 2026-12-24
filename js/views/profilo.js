import * as C from '../core.js?v=22a1184d';
import { store, act, pref, wipe, canSignIn, signIn, signOut, cloudName, cloudPrivacy, canRemove, removeAccount, retry, retryPublic, isPublic, joinLocal } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as G from '../players.js?v=22a1184d';
import { openName, nameField, bioField, BIO_HINT } from '../nome.js?v=22a1184d';
import { confirmBox } from '../dialogs.js?v=22a1184d';
const { $, esc } = U;

const WHY = {
  'auth/popup-blocked': 'Your browser blocked the Google window: allow pop-ups for this site and try again',
  'auth/network-request-failed': 'No connection: check your network and try again',
  'auth/operation-not-allowed': 'Google sign-in is not turned on for this site yet',
  'auth/configuration-not-found': 'Google sign-in is not turned on for this site yet',
  'auth/unauthorized-domain': 'This address is not authorized for Google sign-in yet',
  'auth/popup-closed-by-user': 'You are not signed in yet. If the Google window closed by itself, open this page in Safari or Chrome and try again',
  'auth/user-mismatch': 'That is a different Google account: choose the one you are signed in with',
};
const quiet = (x) => /cancel/i.test(x?.code || ''), closed = (x) => /closed/.test(x?.code || '');

export default {
  title: 'Profile',
  render(el) {
    const acc = () => {
      const u = store.user, n = C.summary(store.state, 0).n;
      if (store.mode === 'cloud') return `<div class="acc"><img src="${esc(u.avatar)}" alt="" width="56" height="56" referrerpolicy="no-referrer"><div><b>${esc(u.name || 'Your account')}</b><p>${store.sync === 'error' ? 'Latest changes not saved yet' : store.sync === 'saving' ? 'Saving' : `Saved to your ${cloudName} account: ${U.plural(n, 'time', 'times')}`}</p></div>${store.sync === 'error' ? '<button type="button" class="btn" data-retry>Try again</button>' : ''}${signOutBtn()}</div>`;
      if (store.mode === 'boot') return `<div class="acc"><span class="av">${U.icon('nuvola')}</span><div><b>Connecting your account</b><p>You can already use everything: what you enter now is merged later.</p></div></div>`;
      if (store.refused) return `<div class="acc"><span class="av">${U.icon('telefono')}</span><div><b>${esc(store.refused.name || 'Your account')}</b><p>You are signed in, but the site could not open the times in your account. What you enter stays on this device and is merged when it works again.</p></div><button type="button" class="pri" data-retry>Try again</button>${signOutBtn()}</div>`;
      return `<div class="acc"><span class="av">${U.icon('telefono')}</span><div><b>Data on this device</b><p>${store.readonly ? 'This account can view the site but cannot save to the cloud. ' : ''}Your times stay in this browser. ${canSignIn() ? 'Sign in to find them anywhere.' : 'To take them elsewhere, use the backup or your code.'}</p></div>${canSignIn() ? `<button type="button" class="pri" data-in>Sign in with ${cloudName}</button>` : '<a class="btn" href="#import">Make a backup</a>'}</div>${canSignIn() && cloudPrivacy ? `<p class="hint">Google shares your name, email address and photo with this site. <a href="${cloudPrivacy}">Privacy</a></p>${navigator.standalone ? '<p class="hint">You opened the site from the Home Screen. If Google does not bring you back here, use it in Safari.</p>' : ''}` : ''}`;
    };
    const signOutBtn = () => (cloudName === 'Google' ? '<button type="button" class="btn" data-out>Sign out</button>' : '');
    const p = store.state.profile, inp = (id, label, v, extra = '') => `<label class="f"><span>${label}</span><input id="pf-${id}" data-p="${id}" value="${esc(v || '')}" autocomplete="off" ${extra}></label>`;
    el.innerHTML = `${U.head('Profile')}<div id="pf-a">${acc()}</div>${store.localLeft ? '<div class="note" id="pf-j"><p>This device has times that are not in your account.</p><div class="row"><button type="button" class="pri" data-join="1">Merge them</button><button type="button" class="btn" data-join="">Leave them out</button></div></div>' : ''}
      <section id="pf-me"></section>
      <section><h2>About you</h2>${store.mode === 'local' ? '' : '<p class="lead">Only you can see this part.</p>'}<div class="form">${store.mode === 'local' ? inp('nick', 'Nickname', p.nick, 'maxlength="24" placeholder="What people call you on the track"') : ''}${inp('mii', 'Mii name', p.mii, 'maxlength="10"')}${inp('fc', 'Friend code', p.fc, 'maxlength="14" inputmode="numeric" placeholder="0000-0000-0000"')}${inp('main', 'Favorite character and vehicle', p.main, 'maxlength="40" placeholder="Funky Kong, Bowser Bike"')}
        <label class="f"><span>Controller</span><select data-p="pad">${['', 'Wii Wheel', 'Wii Remote and Nunchuk', 'Classic Controller', 'GameCube Controller', 'Other'].map((x) => `<option${x === (p.pad || '') ? ' selected' : ''} value="${x}">${x || 'Choose'}</option>`).join('')}</select></label>
        <label class="f"><span>Game version</span><select data-p="region"><option value="">Choose</option><option value="PAL"${p.region === 'PAL' ? ' selected' : ''}>PAL (Europe)</option><option value="NTSC"${p.region === 'NTSC' ? ' selected' : ''}>NTSC</option></select></label></div></section>
      <section><h2>Preferences</h2><div class="form"><div class="f"><span>Track names</span>${U.seg('lang', [['en', 'English'], ['it', 'Italian']], U.names.lang, 'Track names')}</div><div class="f"><span>Starting category</span>${U.catSeg(store.prefs.cat)}</div></div></section>
      <section><h2>Your data</h2><div class="row"><a class="btn" href="#import">${U.icon('import')}Import and export</a><button type="button" class="btn bad" data-wipe>${U.icon('cestino')}Delete everything</button><span id="pf-x"></span></div>${cloudPrivacy ? `<p class="hint"><a href="${cloudPrivacy}">How this site handles your data</a></p>` : ''}</section>`;
    // profilo pubblico: nome utente, bio e tempi, come li vedono gli altri
    let check = null;
    const face = () => { const q = store.state.profile, x = G.mine(), m = C.summary(store.state, 0), a = m.by[store.prefs.avg]; const f = $('#pf-face', el); if (f) f.innerHTML = `<div><b>${esc(q.nick)}</b>${q.bio ? `<p>${esc(q.bio)}</p>` : ''}</div>${U.barcode(m, store.prefs.avg)}<p class="hint">${a.n ? `Average ${C.levelName(a.avg).name}, ${U.num(a.avg, 2)}. ` : ''}${store.pubError ? '<span class="err">Your public profile is not up to date yet.</span> <button type="button" class="lk" data-pubagain>Try again</button>' : x ? 'Anyone can search for you and see your username, your bio and all your times.' : 'Hidden: nobody can find you.'}</p>${x ? `<div class="row"><a class="btn" href="${G.href(x)}">See my page</a><button type="button" class="btn" data-link>${U.icon('link')}Copy the link</button></div>` : ''}`; };
    const me = () => {
      const q = store.state.profile, b = $('#pf-me', el);
      if (store.mode !== 'cloud' || !store.canPublish || !G.available()) { b.innerHTML = ''; b.hidden = true; return; }
      b.hidden = false;
      if (!q.card) { b.innerHTML = '<h2>Your profile</h2><p class="lead">Choose a username and a bio: that is how your friends find you.</p><div class="row"><button type="button" class="pri" data-name>Choose your username</button></div>'; return; }
      b.innerHTML = `<h2>Your profile</h2><div id="pf-face" class="face"></div>
        <div class="form"><div><label class="f"><span>Username</span><input id="pf-nick" maxlength="20" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="pf-no" value="${esc(q.nick)}"></label><div id="pf-no" class="fo" aria-live="polite"></div></div>
        <label class="f"><span>Bio<i id="pf-bc"></i></span><textarea id="pf-bio" rows="3" maxlength="240" placeholder="${BIO_HINT}">${esc(q.bio || '')}</textarea></label></div>
        <label class="ck"><input type="checkbox" id="pf-pub" ${isPublic() ? 'checked' : ''}>Show my profile to the other players</label>`;
      face(); check = nameField($('#pf-nick', b), $('#pf-no', b)); bioField($('#pf-bio', b), $('#pf-bc', b));
    };
    const gone = () => { $('#pf-x', el).innerHTML = canRemove() ? `<button type="button" class="btn bad" data-gone>${U.icon('cestino')}Delete my account</button>` : ''; };
    me(); gone();
    el.onchange = async (e) => {
      const i = e.target;
      if (i.id === 'pf-pub') { act({ type: 'profile', patch: { pub: i.checked ? true : null } }); U.toast(i.checked ? 'Your friends can find you again' : 'Your profile is hidden'); return; }
      if (i.id === 'pf-bio') { act({ type: 'profile', patch: { bio: C.cleanBio(i.value) || null } }); i.value = store.state.profile.bio || ''; U.toast('Bio updated'); return; }
      if (i.id === 'pf-nick' && !i.dataset.p) { if (!await check() || !i.isConnected) return; const nick = i.value.normalize('NFC').trim(); if (nick === store.state.profile.nick) return; act({ type: 'profile', patch: { nick } }); U.toast(`Your username is now ${nick}`); return; }
      if (!i.dataset.p) return;
      let v = i.value.trim();
      if (i.dataset.p === 'fc' && v) { const d = v.replace(/\D/g, ''); if (d.length !== 12) { i.setAttribute('aria-invalid', 'true'); U.toast('A friend code has 12 digits', { bad: true }); return; } v = d.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3'); i.value = v; }
      i.removeAttribute('aria-invalid'); act({ type: 'profile', patch: { [i.dataset.p]: v || null } }); U.toast('Profile updated');
    };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.name != null) openName(); else if (b.dataset.link != null) U.copy(location.href.split('#')[0] + G.href(G.mine()), 'Link copied'); else if (b.dataset.pubagain != null) retryPublic();
      else if (b.dataset.seg === 'lang') { U.names.lang = b.dataset.v; U.press(el, 'lang', b.dataset.v); act({ type: 'profile', patch: { names: b.dataset.v === 'it' ? 'it' : null } }); } else if (b.dataset.seg === 'cat') { pref({ cat: +b.dataset.v }); U.press(el, 'cat', b.dataset.v); } else if (b.dataset.in != null) { try { await signIn(); } catch (x) { if (!quiet(x)) U.toast(WHY[x?.code] || 'Sign-in did not work: try again', { bad: !closed(x), ms: 9000 }); } } else if (b.dataset.out != null) signOut();
      else if (b.dataset.retry != null) retry(); else if (b.dataset.join != null) { joinLocal(!!b.dataset.join); $('#pf-j', el)?.remove(); } else if (b.dataset.wipe != null && await confirmBox('Delete everything?', 'Your PBs, history, notes, goals, friends, sessions and profile will be deleted, from your account too. Make a backup first if you want to keep them.', 'Delete everything', true)) { const undo = await wipe(); U.toast('Everything deleted', { undo, ms: 12000 }); }
      else if (b.dataset.gone != null && await confirmBox('Delete your account?', 'Your times, your profile and your sign-in will be deleted from this site for good. Make a backup first if you want to keep your times. Google may ask you to sign in once more.', 'Delete my account', true)) { try { await removeAccount(); U.toast('Account deleted'); } catch (x) { if (!quiet(x)) U.toast(closed(x) ? 'Nothing was deleted: the Google window was closed' : WHY[x?.code] || 'The account could not be deleted: try again', { bad: !closed(x), ms: 8000 }); } }
    };
    let had = store.state.profile.card;
    return { update: (w) => {
      $('#pf-a', el).innerHTML = acc(); gone();
      if (w === 'mode' && !el.contains(document.activeElement)) return false;
      if (had !== store.state.profile.card || w === 'mode') { had = store.state.profile.card; me(); } else face();
      return true;
    } };
  },
};
