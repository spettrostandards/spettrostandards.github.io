import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store, act, setTime, pref } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import { confirmBox } from '../dialogs.js?v=22a1184d';
import { extras } from '../cloud.js?v=22a1184d';
const { $, esc } = U;
let items = null, bad = [], draft = '';

export default {
  title: 'Import and export',
  render(el) {
    const empty = C.isEmpty(store.state);
    el.innerHTML = `${U.head('Import and export', 'Bring in all your times at once, or take them away with you.')}
      <section class="cols"><div><h2>Paste a list</h2><p class="lead">One track per line, with course and lap in any order. A copied table or your Players' Page profile works too.</p>
        <label class="vh" for="im-t">List of times</label><textarea id="im-t" rows="8" spellcheck="false" placeholder="LC 1:12.345 23.456&#10;Moo Moo Meadows 1:19.000 25.100&#10;rBC3 lap 47.000">${esc(draft)}</textarea><div class="row"><button type="button" class="pri" data-read>Read the times</button><label class="btn file" id="im-ph" hidden>${U.icon('scarica')}Read from a photo<input type="file" id="im-f" accept="image/*" multiple></label></div><div id="im-m" aria-live="polite"></div></div>
      <div><h2>Export</h2><p class="lead">The backup holds everything: PBs, history, notes, goals, sessions and profile.</p><div class="row"><button type="button" class="btn" data-out="json" ${empty ? 'disabled' : ''}>${U.icon('scarica')}Backup</button><button type="button" class="btn" data-out="csv" ${empty ? 'disabled' : ''}>${U.icon('scarica')}CSV table</button><button type="button" class="btn" data-out="copy" ${empty ? 'disabled' : ''}>${U.icon('copia')}Copy the table</button></div>
        <h2>Restore a backup</h2><p class="lead">The times in the backup are merged with yours: each record keeps the better one.</p><label class="btn file">${U.icon('import')}Choose the file<input type="file" id="im-b" accept=".json,.txt,application/json"></label></div></section><div id="im-r"></div>`;
    extras.sample().then(async (s) => { const l = await s?.limits().catch(() => null); if (l?.images && el.isConnected) { $('#im-ph', el).hidden = false; $('#im-f', el).accept = l.images.mediaTypes.join(','); } });
    const review = () => {
      const r = $('#im-r', el);
      if (!items) { r.innerHTML = ''; return; }
      const rows = items.map((x, i) => { const now = store.state.tracks[x.id]?.pb?.[C.slot(x.cat, x.kind)], lv = C.levelOf(C.cutsFor(x.id, x.cat, x.kind), x.ms), st = !now?.ms ? 'new' : x.ms < now.ms ? 'faster' : x.ms === now.ms ? 'same' : 'slower'; return { ...x, i, now, lv, st, on: x.on ?? (st === 'new' || st === 'faster') }; });
      items = rows.map(({ id, cat, kind, ms, on }) => ({ id, cat, kind, ms, on }));
      const n = rows.filter((x) => x.on).length;
      r.innerHTML = `<section><h2>${rows.length ? `${U.plural(rows.length, 'time', 'times')} found` : 'No times found'}</h2>${rows.length ? `<table class="imp"><thead><tr><th scope="col"><span class="vh">Import</span></th><th scope="col">Track</th><th scope="col">Time</th><th scope="col">Standard</th><th scope="col">Compared to now</th></tr></thead><tbody>${rows.map((x) => `<tr><td><input type="checkbox" data-i="${x.i}" ${x.on ? 'checked' : ''} aria-label="Import ${U.tn(C.trackById[x.id])}"></td><th scope="row">${U.tn(C.trackById[x.id])}<small>${x.kind === 'c' ? 'Course' : 'Lap'}${x.cat ? `, ${U.catName(x.cat)}` : ''}</small></th><td class="n">${C.fmt(x.ms)}</td><td>${U.lv(x.lv)}</td><td class="${x.st === 'slower' ? 'gap' : x.st === 'same' ? '' : 'good'}">${x.st}${x.now?.ms && x.st !== 'same' ? ` ${C.fmtGap(x.ms - x.now.ms)}` : ''}</td></tr>`).join('')}</tbody></table><div class="row"><button type="button" class="pri" data-do ${n ? '' : 'disabled'}>${n ? `Import ${U.plural(n, 'time', 'times')}` : 'Nothing to import'}</button><button type="button" class="btn" data-clear>Cancel</button></div>` : ''}${bad.length ? `<details ${rows.length ? '' : 'open'}><summary>${U.plural(bad.length, 'line not understood', 'lines not understood')}</summary><ul class="bad">${bad.slice(0, 40).map((b) => `<li>${esc(b.slice(0, 120))}</li>`).join('')}</ul><p class="hint">Check the track name and that the time includes the thousandths.</p></details>` : ''}</section>`;
    };
    review();
    const read = () => { draft = $('#im-t', el).value; const r = C.parseBulk(draft, store.prefs.cat); items = r.items; bad = r.bad; $('#im-m', el).innerHTML = draft.trim() ? '' : '<p class="err">Paste something first.</p>'; if (!draft.trim()) items = null; review(); if (items) $('#im-r', el).scrollIntoView({ block: 'start' }); };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.read != null) read();
      else if (b.dataset.clear != null) { items = null; bad = []; review(); } else if (b.dataset.do != null) {
        const go = items.filter((x) => x.on), before = store.state;
        for (const x of go) setTime(x.id, x.cat, x.kind, { ms: x.ms });
        items = null; bad = []; draft = ''; $('#im-t', el).value = ''; review();
        U.toast(`${U.plural(go.length, 'time imported', 'times imported')}`, { undo: () => act({ type: 'replace', state: before }), ms: 8000 });
      } else if (b.dataset.out) {
        const csv = C.toCSV(store.state), json = JSON.stringify({ app: 'spettro', ...store.state }, null, 1), kind = b.dataset.out;
        if (kind === 'copy') { U.copy(csv.replace(/;/g, '\t'), 'Table copied'); return; }
        const d = await extras.downloads(), f = { filename: `spettro-${C.dayOf()}.${kind}`, data: kind === 'csv' ? '\ufeff' + csv : json };
        if (!d) { U.copy(f.data, 'Files cannot be saved here: the contents were copied instead'); return; }
        try { await d.save(f); U.toast('File saved'); } catch (x) { if (x?.code !== 'declined') U.copy(f.data, 'Saving did not work: the contents were copied instead'); }
      }
    };
    el.onchange = async (e) => {
      const i = e.target;
      if (i.dataset.i != null) { items[+i.dataset.i].on = i.checked; review(); return; }
      if (i.id === 'im-t') { draft = i.value; return; }
      if (i.id === 'im-b' && i.files[0]) {
        try {
          if (i.files[0].size > 5e6) throw new Error();
          const raw = JSON.parse(await i.files[0].text()), s = C.sanitize(raw); i.value = '';
          if (C.isEmpty(s)) throw new Error();
          const n = Object.values(s.tracks).reduce((a, t) => a + Object.keys(t.pb).length, 0);
          if (await confirmBox('Restore the backup?', `It holds ${U.plural(n, 'time', 'times')}${s.profile.nick ? ` by ${esc(s.profile.nick)}` : ''}. Each record keeps the better of the two.`, 'Merge')) { const before = store.state; act({ type: 'merge', state: s }); U.toast('Backup merged with your times', { undo: () => act({ type: 'replace', state: before }) }); }
        } catch { i.value = ''; U.toast('This file is not a Spettro backup', { bad: true }); }
      }
      if (i.id === 'im-f' && i.files.length) {
        const m = $('#im-m', el), files = [...i.files]; i.value = '';
        m.innerHTML = '<p class="wait"><i></i>Reading the photo, it can take a minute</p>';
        try {
          const sample = await extras.sample(), max = (await sample.limits()).images.maxCount;
          const out = await sample.json(`The images show Mario Kart Wii time trial times (screenshots of the game, photos of the TV or tables). Transcribe only the times you can read with certainty. Reply only with a JSON array of objects {"track": abbreviation, "course": "m:ss.mmm" or null, "lap": "ss.mmm" or null}. "course" is the total time of the 3 laps, "lap" is the best lap. If the three laps are shown, "lap" is the fastest one. Do not make anything up: if you cannot read a digit, leave that time out. The game may be in any language. Abbreviations: ${TRACKS.map((t) => `${t.a} = ${C.trackName(t, 'en')} / ${C.trackName(t, 'it')}`).join('; ')}.`, { images: files.slice(0, max) });
          const text = (Array.isArray(out) ? out : []).map((x) => `${String(x?.track || '').slice(0, 40)} ${x?.course || ''} ${x?.lap || ''}`).join('\n');
          const r = C.parseBulk(text, store.prefs.cat); items = r.items; bad = r.bad;
          m.innerHTML = items.length ? '<p class="hint">Check the digits before you import: photos can mislead.</p>' : '<p class="err">No readable times found. Try a sharper, straighter photo.</p>'; if (!items.length) items = null; review();
        } catch (x) { m.innerHTML = `<p class="err">${{ not_granted: 'You chose not to let this page use Claude.', rate_limited: 'Too many requests, or your usage limit is reached: try again later.', image_rejected: 'Image not accepted: use JPEG or PNG.' }[x?.code] || 'The photo could not be read: try again.'}</p>`; }
      }
    };
    return { update: () => { review(); return true; }, hot: () => ({ draft: $('#im-t', el)?.value }), restore: (x) => { if (x.draft) { draft = x.draft; $('#im-t', el).value = draft; } } };
  },
};
