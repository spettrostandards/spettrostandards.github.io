// Finestre: nuovo tempo, ricerca, conferme, lampo di livello raggiunto.
import * as C from './core.js?v=22a1184d';
import { TRACKS } from './data.js?v=22a1184d';
import { store, act, setTime, pref } from './store.js?v=22a1184d';
import * as U from './ui.js?v=22a1184d';
const { $, $$, esc } = U;

let onClose = null;
export function open(html, { cls = '', close } = {}) {
  const d = $('#dlg');
  if (d.open) d.close();
  d.className = cls; d.innerHTML = `<div class="din">${html}</div>`; onClose = close || null;
  d.showModal();
  return d;
}
export const close = () => $('#dlg').open && $('#dlg').close();
export function initDialogs() {
  const d = $('#dlg');
  d.addEventListener('close', () => { const f = onClose; onClose = null; f?.(); if (!d.open) d.innerHTML = ''; });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}

export function confirmBox(title, text, yes = 'Confirm', bad = false) {
  return new Promise((res) => {
    let ok = false;
    const d = open(`<h2>${title}</h2><p>${text}</p><div class="row end"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="pri${bad ? ' bad' : ''}" id="cf-yes">${yes}</button></div>`, { close: () => res(ok) });
    $('#cf-yes', d).onclick = () => { ok = true; d.close(); };
  });
}

/* ---------- lettura di un campo tempo ---------- */

/** Controlla un campo tempo. {empty} | {ms} | {err} | {wait} se si sta ancora scrivendo (live) e mancano cifre. */
export function readTime(input, id, cat, kind, live = false) {
  const v = input.value.trim();
  if (!v) return { empty: true };
  const ms = C.parseTime(v), more = live && v.replace(/\D/g, '').length < (C.cutsFor(id, cat, kind)[32] >= 60000 ? 6 : 5);
  if (!ms) return more ? { wait: true } : { err: 'Write it like this: 1:12.345' };
  const p = C.plausible(id, cat, kind, ms);
  if (p === 'fast' && more) return { wait: true };
  if (p === 'fast') return { err: kind === 'c' ? 'Faster than the world record: check the digits and the category' : 'Too fast for a lap here: check the digits and the category' };
  if (p === 'slow') return { err: kind === 'l' && C.plausible(id, cat, 'c', ms) === 'ok' ? 'This looks like a course time, not a lap' : 'Too slow for this track: check the digits' };
  return { ms };
}

/** Salva e racconta che cosa e' cambiato. */
export function saveTime(id, cat, kind, rec, { quiet = false } = {}) {
  const r = setTime(id, cat, kind, rec), t = C.trackById[id], where = `${C.trackName(t, U.names.lang)}, ${kind === 'c' ? 'course' : 'lap'}`;
  const up = rec && r.to && (r.from ? r.from.lv > r.to.lv : r.to.lv < 33) && r.what !== 'corrected';
  if (up && !quiet && r.from) flash({ id, cat, kind, from: r.from, to: r.to, goals: r.goals });
  else if (!quiet) {
    const msg = !rec ? `Time removed: ${where}` : r.what === 'corrected' ? `PB corrected: ${where}, ${C.fmt(r.to?.ms)}` : r.what === 'declared' ? `Marked ${C.LEVELS[rec.lv].name}: ${where}` : `Saved: ${where}, ${C.fmt(rec.ms)}, ${C.LEVELS[r.to.lv].name}`;
    U.toast(msg, { undo: r.undo });
  }
  return r;
}

/* ---------- nuovo tempo ---------- */

const CHARS = ['Funky Kong', 'Daisy', 'Rosalina', 'Dry Bowser', 'Bowser', 'King Boo', 'Donkey Kong', 'Wario', 'Waluigi', 'Mario', 'Luigi', 'Peach', 'Yoshi', 'Birdo', 'Diddy Kong', 'Bowser Jr.', 'Baby Mario', 'Baby Luigi', 'Baby Peach', 'Baby Daisy', 'Toad', 'Toadette', 'Koopa Troopa', 'Dry Bones', 'Mii'];
const VEH = ['Bowser Bike', 'Mach Bike', 'Torpedo', 'Bullet Bike', 'Magikruiser', 'Dolphin Dasher', 'Nitrocycle', 'Bubble Bike', 'Quacker', 'Blue Falcon', 'Wild Wing', 'Concerto', 'Flame Flyer', 'B Dasher Mk. 2', 'Dragonetti'];

export function openTime({ id = store.prefs.track, cat = store.prefs.cat, kind = 'c', ms = null } = {}) {
  let c = C.trackById[id].cats.includes(cat) ? cat : 0;
  const d = open(`<form id="tf" novalidate>
    <h2>Add a time</h2>
    <label class="f"><span>Track</span><select id="tf-track">${U.trackOptions(id)}</select></label>
    <div id="tf-cat"></div>
    <div class="two">
      <label class="f"><span>Course (3 laps)</span><input id="tf-c" class="time" inputmode="numeric" autocomplete="off" placeholder="1:12.345"></label>
      <label class="f"><span>Best lap</span><input id="tf-l" class="time" inputmode="numeric" autocomplete="off" placeholder="23.456"></label>
      <output id="tf-co" for="tf-c"></output><output id="tf-lo" for="tf-l"></output>
    </div>
    <p class="hint">${U.DIGITS}</p>
    <label class="f"><span>Date</span><input type="date" id="tf-d" max="${C.dayOf()}" value="${C.dayOf()}"></label>
    <details><summary>Character, vehicle, video, notes</summary><div class="two">
      <label class="f"><span>Character</span><input id="tf-ch" list="tf-chl" maxlength="40" autocomplete="off"><datalist id="tf-chl">${CHARS.map((x) => `<option value="${x}">`).join('')}</datalist></label>
      <label class="f"><span>Vehicle</span><input id="tf-ve" list="tf-vel" maxlength="40" autocomplete="off"><datalist id="tf-vel">${VEH.map((x) => `<option value="${x}">`).join('')}</datalist></label></div>
      <label class="f"><span>Link to a video or ghost</span><input id="tf-v" type="url" inputmode="url" maxlength="300" placeholder="https://"></label>
      <label class="f"><span>Notes on this time</span><input id="tf-n" maxlength="300"></label></details>
    <details><summary>Can't remember the time? Mark the standard</summary><div class="two">
      <label class="f"><span>Course</span><select id="tf-ls-c"><option value="">Choose</option>${U.levelOptions(-1)}</select></label>
      <label class="f"><span>Lap</span><select id="tf-ls-l"><option value="">Choose</option>${U.levelOptions(-1)}</select></label></div>
      <p class="hint">It counts until you enter the real time.</p></details>
    <div class="row end"><button type="button" class="btn" data-close>Cancel</button><button class="pri" id="tf-ok">Save</button></div></form>`, { cls: 'sheet' });
  const f = { c: $('#tf-c', d), l: $('#tf-l', d) }, out = { c: $('#tf-co', d), l: $('#tf-lo', d) };
  if (ms) f[kind].value = C.fmt(ms);
  const cur = (k) => store.state.tracks[id]?.pb?.[C.slot(c, k)];
  const show = (k, live) => {
    const r = readTime(f[k], id, c, k, live), now = cur(k), o = out[k];
    f[k].setAttribute('aria-invalid', String(!!r.err));
    if (r.wait) { o.innerHTML = ''; return; }
    if (r.err) { o.innerHTML = `<span class="err">${r.err}</span>`; return; }
    if (r.empty) { o.innerHTML = now ? `<span class="hint">Now: ${now.ms != null ? C.fmt(now.ms) : C.LEVELS[now.lv].name}</span>` : ''; return; }
    const l = C.levelOf(C.cutsFor(id, c, k), r.ms);
    o.innerHTML = `${U.lv(l)}${now?.ms ? `<span class="${r.ms <= now.ms ? 'good' : 'hint'}">${C.fmtGap(r.ms - now.ms)}</span>` : ''}${now?.ms && r.ms > now.ms ? '<span class="hint">slower: this will correct your PB</span>' : ''}`;
  };
  const cats = () => { $('#tf-cat', d).innerHTML = U.catSeg(c, C.trackById[id].cats); };
  cats(); show('c'); show('l');
  for (const k of ['c', 'l']) { f[k].oninput = () => show(k, true); f[k].onchange = () => show(k); }
  $('#tf-track', d).onchange = (e) => { id = e.target.value; if (!C.trackById[id].cats.includes(c)) c = 0; cats(); show('c'); show('l'); };
  $('#tf-cat', d).onclick = (e) => { const b = e.target.closest('button'); if (b) { c = +b.dataset.v; U.press(d, 'cat', c); show('c'); show('l'); } };
  setTimeout(() => f[kind].focus(), 60);
  $('#tf', d).onsubmit = (e) => {
    e.preventDefault();
    const val = (x) => $(x, d).value.trim(), meta = { ch: val('#tf-ch'), ve: val('#tf-ve'), v: U.safeUrl(val('#tf-v')), n: val('#tf-n') };
    if (val('#tf-v') && !meta.v) { $('#tf-v', d).setAttribute('aria-invalid', 'true'); $('#tf-v', d).closest('details').open = true; U.toast('The link has to start with https://', { bad: true }); return; }
    const todo = [], date = $('#tf-d', d).value || C.dayOf();
    for (const k of ['c', 'l']) {
      const r = readTime(f[k], id, c, k), ls = $(`#tf-ls-${k}`, d).value;
      if (r.err) { show(k); out[k].innerHTML = `<span class="err">${r.err}</span>`; f[k].focus(); return; }
      if (r.ms) todo.push([k, { ms: r.ms, d: date, ...meta }]); else if (ls !== '') todo.push([k, { lv: +ls, d: date }]);
    }
    if (!todo.length) { f[kind].focus(); out[kind].innerHTML = '<span class="err">Enter at least one time</span>'; return; }
    pref({ track: id });
    d.close();
    if (todo.length === 1) saveTime(id, c, todo[0][0], todo[0][1]);
    else {
      const before = store.state.tracks[id], rs = todo.map(([k, rec]) => ({ k, ...saveTime(id, c, k, rec, { quiet: true }) }));
      const up = rs.filter((r) => r.from && r.to && r.to.lv < r.from.lv && r.what !== 'corrected').sort((a, b) => a.to.lv - b.to.lv)[0];
      if (up) flash({ id, cat: c, kind: up.k, from: up.from, to: up.to, goals: rs.flatMap((r) => r.goals || []) });
      else U.toast(`Course and lap saved: ${C.trackName(C.trackById[id], U.names.lang)}`, { undo: () => act({ type: 'track', id, track: before }) });
    }
  };
}

/* ---------- livello raggiunto ---------- */

let flashTimer = 0;
export function flash({ id, cat, kind, from, to, goals }) {
  const el = $('#flash'), t = C.trackById[id], cuts = C.cutsFor(id, cat, kind), wr = kind === 'c' ? (t.wr[cat] || t.wr[0])[0] : null;
  const a = from.ms ? C.pos(cuts, from.ms, wr) : C.posOfCut(cuts, Math.min(32, from.lv)), b = to.ms ? C.pos(cuts, to.ms, wr) : C.posOfCut(cuts, to.lv);
  el.style.setProperty('--c', U.tierColor(to.lv));
  el.innerHTML = `<div class="fl"><p>${U.tn(t)}, ${kind === 'c' ? 'course' : 'lap'}</p><strong>${C.LEVELS[to.lv].name}</strong><p class="ft">${C.fmt(to.ms)} <span>${from.ms ? C.fmtGap(to.ms - from.ms) : ''}</span></p><p>Up from ${C.LEVELS[from.lv].name}</p>${goals?.length ? `<p class="goal">${U.icon('goals')} Goal reached</p>` : ''}</div>${U.strip(cuts, from, { wr, cls: 'xl' })}`;
  el.className = 'on';
  const off = $('.off', el); off.style.left = a * 100 + '%'; requestAnimationFrame(() => requestAnimationFrame(() => { off.style.left = b * 100 + '%'; }));
  clearTimeout(flashTimer);
  const end = () => { el.className = ''; clearTimeout(flashTimer); };
  flashTimer = setTimeout(end, 3200); el.onclick = end;
}

/* ---------- ricerca ---------- */

export function openSearch(start = '') {
  const d = open(`<div class="sb"><label class="vh" for="sq">Search</label>${U.icon('cerca')}<input id="sq" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Track, standard or time" value="${esc(start)}"><button type="button" class="ib" data-close aria-label="Close">${U.icon('x')}</button></div><div id="sr" role="listbox" aria-label="Results"></div>`, { cls: 'search' });
  const q = $('#sq', d), box = $('#sr', d);
  let sel = 0, res = [];
  const mark = () => $$('a', box).forEach((a, i) => { a.setAttribute('aria-selected', String(i === sel)); if (i === sel) a.scrollIntoView({ block: 'nearest' }); });
  const draw = () => {
    res = C.search(q.value, store.view, { cat: store.prefs.cat, lang: U.names.lang, pages: C.PAGES.filter((p) => p[0] !== 'coach' || store.coach) }); sel = 0;
    if (!q.value.trim()) {
      box.innerHTML = `<p class="hint">Try one of these:</p><div class="chips">${['hero a rainbow road', 'lc 1:12.500', 'myth', 'star cup', 'expert d daisy lap', 'training'].map((x) => `<button type="button" data-try="${x}">${x}</button>`).join('')}</div>`; return;
    }
    // un testo che puo' essere un nome utente porta anche alla ricerca dei giocatori
    const nm = q.value.trim(); if (store.canFind && nm.length < 25 && !/[:]/.test(nm)) res = [...res, { type: 'page', title: `Players called “${nm}”`, sub: 'Search by username', go: `friends-${encodeURIComponent(nm)}`, ic: 'friends' }];
    box.innerHTML = res.length ? res.map((r) => {
      const lvl = r.lv != null ? `<i class="dot" style="--c:${U.tierColor(r.lv)}"></i>` : r.type === 'track' ? U.cupIcon(C.trackById[r.id].cup) : U.icon(r.ic || r.go);
      return `<a href="#${r.go}" role="option">${lvl}<span><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span>${r.done ? `<em class="good">${U.icon('ok')} done</em>` : U.icon('dx')}</a>`;
    }).join('') : `<p class="none">Nothing for “${esc(q.value)}”. Try a track abbreviation (LC, rBC3) or a level (King C).</p>`;
    mark();
  };
  q.oninput = draw;
  q.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(res.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); mark(); } else if (e.key === 'Enter') { e.preventDefault(); const a = $$('a', box)[sel]; if (a) a.click(); } };
  box.onclick = (e) => { const b = e.target.closest('[data-try]'); if (b) { q.value = b.dataset.try; draw(); q.focus(); } else if (e.target.closest('a')) d.close(); };
  draw(); q.focus();
}
