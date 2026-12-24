import * as C from '../core.js?v=22a1184d';
import { TRACKS } from '../data.js?v=22a1184d';
import { store } from '../store.js?v=22a1184d';
import * as U from '../ui.js?v=22a1184d';
import * as P from '../parts.js?v=22a1184d';
import { extras } from '../cloud.js?v=22a1184d';
const { $ } = U;
let turns = [], ctl = null, busy = false;

const ASK = ['What should I train today if I have an hour?', 'Make me a one-week plan to raise my average', 'Break down my weak points', 'Which tier can I complete first?'];
function brief() {
  const s = store.view, cat = store.prefs.cat, m = C.summary(s, cat);
  const row = (r) => { const t = C.trackById[r.id], k = r.kind === 'c' ? 'course' : 'lap'; if (!r.has) return `${t.a} ${k}: no time`; if (!r.pb.ms) return `${t.a} ${k}: ${C.LEVELS[r.lv].name} (no time)`; const n = C.nextTarget(C.cutsFor(r.id, cat, r.kind), r.pb.ms); return `${t.a} ${k}: ${C.fmt(r.pb.ms)} ${C.LEVELS[r.lv].name}${n ? `, ${C.fmtGap(n.gap, false)} to ${C.LEVELS[n.lv].name}` : ''}`; };
  return `Category ${U.catName(cat)}. Average ${m.avg.toFixed(2)} (${C.levelName(m.avg).name}), ${m.avgHas?.toFixed(2)} on the entered times alone. Times entered ${m.n}/64. Course average ${m.avgC.toFixed(2)}, lap ${m.avgL.toFixed(2)}.\nAbbreviations: ${TRACKS.map((t) => `${t.a}=${C.trackName(t, U.names.lang)}`).join(', ')}.\n${m.rows.map(row).join('\n')}\nLatest PBs: ${C.allHistory(s).slice(0, 8).map((h) => `${C.trackById[h.id].a} ${h.k[1] === 'c' ? 'course' : 'lap'} ${C.fmt(h.ms)} on ${h.d}`).join('; ') || 'none'}. Recent sessions: ${(s.sessions || []).slice(-5).map((x) => { const q = C.sessionStats(x.tries); return `${C.trackById[x.track].a} ${x.kind === 'c' ? 'course' : 'lap'}, ${q.n} attempts, best ${C.fmt(q.best)}, consistency ±${((q.sd || 0) / 1000).toFixed(3)}`; }).join('; ') || 'none'}.`;
}
const RULES = () => `You coach a Mario Kart Wii time trial player. Answer in English, or in the language of the player's question if it is another one. Speak to the player directly, be concrete and brief (180 words at most, short lists if they help, no headings). Use track names, not abbreviations. For times, levels and gaps rely only on the data below: never make up numbers. The levels go from God (0 points, the best) to Newbie (33): Myth, Legend, King, Hero, Expert, Intermediate, Apprentice, Beginner, each from A (best) to D. A box without a time counts as 33 points in the average. On driving technique stay general (lines, use of mushrooms, wheelies, drifts, the start) and say that the exact lines are best seen in the videos of the records. If the question is not about the game, bring it back to the game.\n\nPLAYER DATA\n${brief()}`;
const rich = (t) => t.split(/\n{2,}/).map((p) => { const l = p.split('\n'); return l.every((x) => /^\s*([-*•]|\d+[.)])\s+/.test(x)) ? `<ul>${l.map((x) => `<li>${inline(x.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>`).join('')}</ul>` : `<p>${l.map(inline).join('<br>')}</p>`; }).join('');
const inline = (x) => U.esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*([^*]+)\*(?=\s|$|[.,;])/g, '$1<em>$2</em>');
const ERR = { not_granted: 'You chose not to let this page use Claude.', sampling_disabled: 'Claude is not available for this account.', rate_limited: 'Too many requests, or your usage limit is reached: try again later.', session_expired: 'Sign in to Claude again and retry.' };

export default {
  title: 'Coach',
  render(el) {
    el.innerHTML = `${U.head('Coach', 'Claude reads your times and tells you what to work on. It uses your Claude account.')}<div id="co-l" class="chat" aria-live="polite"></div><div id="co-q" class="chips"></div><form id="co-f"><label class="vh" for="co-i">Question</label><textarea id="co-i" rows="2" maxlength="600" placeholder="Ask something about your times"></textarea><button class="pri" id="co-s">Ask</button></form>`;
    const has = !C.isEmpty(store.view);
    const draw = () => {
      $('#co-l', el).innerHTML = !has ? P.noData('The coach works from your times: add some first.') : turns.length ? turns.map((t) => `<div class="msg ${t.role}">${t.role === 'user' ? `<p>${U.esc(t.content)}</p>` : t.content ? rich(t.content) : '<p class="wait"><i></i>Thinking</p>'}${t.note ? `<p class="err">${t.note}</p>` : ''}</div>`).join('') : '<p class="lead">Start with one of these questions or write your own.</p>';
      $('#co-q', el).innerHTML = has && !busy ? ASK.map((q) => `<button type="button" data-ask="${U.esc(q)}">${q}</button>`).join('') : '';
      const b = $('#co-s', el); b.textContent = busy ? 'Stop' : 'Ask'; b.disabled = !has;
    };
    const ask = async (q) => {
      if (busy || !q.trim() || !has) return;
      const sample = await extras.sample();
      if (!sample) { U.toast('The coach only works inside Claude', { bad: true }); return; }
      busy = true; ctl = new AbortController();
      turns.push({ role: 'user', content: q.trim() }); const a = { role: 'assistant', content: '' }; turns.push(a); draw();
      const last = () => el.querySelector('.msg:last-child');
      try {
        const past = turns.slice(0, -1).filter((t) => t.content).slice(-9).map(({ role, content }) => ({ role, content }));
        const r = await sample([{ role: 'user', content: RULES() }, ...past], { cache: false, signal: ctl.signal, onText: ({ text }) => { a.content = text; if (el.isConnected) last().innerHTML = rich(text); } });
        a.content = r.text; if (r.truncated) a.note = 'The answer was cut off: ask for fewer things at once.';
      } catch (e) { a.content = e.text || ''; if (e.code !== 'cancelled') a.note = ERR[e.code] || 'No answer came back: try again.'; else if (!a.content) turns.splice(-2); }
      busy = false; ctl = null; if (el.isConnected) draw();
    };
    draw();
    el.onclick = (e) => { const b = e.target.closest('[data-ask]'); if (b) ask(b.dataset.ask); };
    $('#co-f', el).onsubmit = (e) => { e.preventDefault(); if (busy) { ctl?.abort(); return; } const i = $('#co-i', el), q = i.value; i.value = ''; ask(q); };
    $('#co-i', el).onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#co-f', el).requestSubmit(); } };
    return { update: () => true, hot: () => ({ turns: turns.filter((t) => t.content) }), restore: (x) => { if (Array.isArray(x.turns)) { turns = x.turns; draw(); } } };
  },
};
