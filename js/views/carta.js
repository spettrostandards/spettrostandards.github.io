import * as C from '../core.js?v=2a58e5ff';
import { TRACKS } from '../data.js?v=2a58e5ff';
import { store } from '../store.js?v=2a58e5ff';
import * as U from '../ui.js?v=2a58e5ff';
import * as P from '../parts.js?v=2a58e5ff';
import { extras } from '../cloud.js?v=2a58e5ff';
const { $ } = U;
const st = { kind: 'both' };

function strip(g, x, y, w, h, cuts, pb, wr) {
  const { z0, zw } = C.ZONES, p = pb ? (pb.ms != null ? C.pos(cuts, pb.ms, wr) : C.posOfCut(cuts, pb.lv)) : 0;
  const seg = (a, b, c, o) => { g.globalAlpha = o; g.fillStyle = c; g.fillRect(x + a * w, y, (b - a) * w, h); };
  for (const lit of [0, 1]) {
    g.save(); g.beginPath(); g.rect(lit ? x : x + p * w, y - 1, lit ? p * w : (1 - p) * w, h + 2); g.clip();
    const k = lit ? 1 : 0.2;
    seg(0, z0, C.TIERS[9].c, 0.14 * k);
    for (let t = 8; t >= 1; t--) seg(z0 + zw * (8 - t), z0 + zw * (9 - t), C.TIERS[t].c, 0.42 * k);
    seg(z0 + zw * 8, 1, '#fff', 0.5 * k);
    cuts.forEach((c, i) => { g.globalAlpha = k; g.fillStyle = U.tierColor(i); g.fillRect(x + C.posOfCut(cuts, i) * w - 1, y, 2, h); });
    g.restore();
  }
  g.globalAlpha = 1;
  if (pb) { g.fillStyle = '#fff'; g.fillRect(x + p * w - 1.5, y - 1, 3, h + 2); }
}
export async function drawCard(cv, s, cat = 0) {
  const W = 1080, H = 1350, g = cv.getContext('2d'); cv.width = W; cv.height = H;
  await Promise.all(['400 40px Michroma', '500 30px Saira', '700 30px Saira'].map((f) => document.fonts?.load(f).catch(() => null)));
  const m = C.summary(s, cat), L = C.levelName(m.avg), col = U.tierColor(L.i), wide = (px) => `400 ${px}px Michroma, Eurostile, sans-serif`, txt = (px, w = 500) => `${w} ${px}px Saira, "Segoe UI", sans-serif`;
  const fit = (t, px, max) => { do { g.font = wide(px); px -= 2; } while (g.measureText(t).width > max && px > 20); };
  g.fillStyle = '#07080B'; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, col); gr.addColorStop(1, '#07080B'); g.globalAlpha = 0.22; g.fillStyle = gr; g.fillRect(0, 0, W, 520); g.globalAlpha = 1;
  // marchio
  [8, 7, 6, 4, 2, 3, 5, 1, 0].forEach((t, i) => { g.fillStyle = C.TIERS[t].c; const h = 12 + i * 3; g.fillRect(60 + i * 7, 84 - h, 4, h); });
  g.textBaseline = 'alphabetic'; g.fillStyle = '#F1F4F8'; g.font = wide(26); g.fillText('SPETTRO', 140, 84);
  g.font = txt(26); g.fillStyle = '#A4ADBA'; g.textAlign = 'right'; g.fillText(U.day(C.dayOf()), W - 60, 84); g.textAlign = 'left';
  const nick = s.profile.nick || 'No name';
  g.fillStyle = '#F1F4F8'; fit(nick, 58, W - 120); g.fillText(nick, 60, 188);
  g.fillStyle = col; fit(L.name, 104, W - 120); g.fillText(L.name, 56, 312);
  g.font = txt(30); g.fillStyle = '#A4ADBA'; g.fillText(`Average ${U.num(m.avg, 2)} over 64 Mario Kart Wii records`, 60, 370);
  // cifre
  [[`${m.n}/64`, 'times'], [String(m.byTier[0]), 'God'], [String(m.upTo[16]), 'Hero or better'], [`${m.ghosts.beaten}/32`, 'ghosts beaten']].forEach(([a, b], i) => { const x = 60 + i * 246; g.fillStyle = '#F1F4F8'; g.font = wide(38); g.fillText(a, x, 440); g.fillStyle = '#A4ADBA'; g.font = txt(26); g.fillText(b, x, 476); });
  // spettrogramma in due colonne
  const y0 = 524, rh = 41;
  TRACKS.forEach((t, i) => { const cx = i < 16 ? 60 : 560, y = y0 + (i % 16) * rh; g.fillStyle = '#F1F4F8'; g.font = txt(22, 700); g.fillText(t.a, cx, y + 23); strip(g, cx + 84, y, 376, 13, C.cutsFor(t.id, cat, 'c'), C.getPB(s, t.id, cat, 'c'), P.wrOf(t, cat, 'c')); strip(g, cx + 84, y + 17, 376, 13, C.cutsFor(t.id, cat, 'l'), C.getPB(s, t.id, cat, 'l')); });
  // quanti per fascia
  C.TIERS.slice(0, 9).forEach((t, i) => { const x = 60 + i * 107; g.fillStyle = t.c; g.fillRect(x, 1206, 96, 5); g.fillStyle = '#F1F4F8'; g.font = wide(28); g.fillText(String(m.byTier[i]), x, 1252); g.fillStyle = '#A4ADBA'; g.font = txt(20); g.fillText({ Intermediate: 'Intermed.', Apprentice: 'Apprent.' }[t.n] || t.n, x, 1280); });
  g.fillStyle = '#7A828E'; g.font = txt(20); g.fillText('Standards from the Mario Kart Wii Players\' Page. Course on top, lap below.', 60, 1322);
}

export default {
  title: 'Player card',
  render(el) {
    el.innerHTML = `${U.head('Player card', 'An image with your average and your spectrogram, ready to send to your friends.')}<div id="cg-b"></div>`;
    const draw = async () => {
      const b = $('#cg-b', el), s = store.view;
      if (C.isEmpty(s)) { b.innerHTML = P.noData('Your times fill the card.'); return; }
      b.innerHTML = `<div class="card"><canvas id="cg-c" role="img" aria-label="Player card of ${U.esc(s.profile.nick || 'a player with no name')}"></canvas><img id="cg-i" alt="" hidden></div><div class="row"><button type="button" class="pri" data-save>${U.icon('scarica')}Save the image</button><button type="button" class="btn" data-text>${U.icon('copia')}Copy as text</button></div>${s.profile.nick ? '' : '<p class="hint">Set a nickname in your <a href="#profile">profile</a> to see it on the card.</p>'}`;
      await drawCard($('#cg-c', el), s, store.prefs.cat);
    };
    draw();
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.text != null) { const s = store.view, m = C.summary(s, 0); U.copy(`${s.profile.nick || 'Me'} on Mario Kart Wii: ${C.levelName(m.avg).name} average (${U.num(m.avg, 2)}), ${m.n} of 64 times.\n${C.TIERS.slice(0, 9).map((t, i) => (m.byTier[i] ? `${t.n}: ${m.byTier[i]}` : '')).filter(Boolean).join(', ')}.`); return; }
      if (b.dataset.save == null) return;
      const cv = $('#cg-c', el), blob = await new Promise((r) => cv.toBlob(r, 'image/png')), name = `spettro-${(store.view.profile.nick || 'card').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 30)}.png`;
      const show = () => { const i = $('#cg-i', el); i.src = cv.toDataURL('image/png'); i.hidden = false; cv.hidden = true; U.toast('Press and hold the image to save it'); };
      const d = await extras.downloads();
      if (!d) { show(); return; }
      try { await d.save({ filename: name, data: blob }); U.toast('Image saved'); } catch (x) { if (x?.code !== 'declined') show(); }
    };
    return { update: () => { draw(); return true; } };
  },
};
