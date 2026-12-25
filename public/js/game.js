// Vui khám phá: các trò chơi nhận biết màu sắc, con vật, loại quả, phương tiện.
// Mỗi lượt 6 câu, không tính giờ, không có thua. Điểm và sao tính như mọi bài khác.
import { $, $$, esc } from './util.js';
import { canh, CANH } from './scene.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const isGame = (l) => l.kind === 'game';
export const shuffle = (list, rnd = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Sáu câu của lượt này. Học dở thì giữ nguyên các câu cũ. */
export function pickRound(lesson, saved, rnd) {
  const have = (saved || []).map((id) => lesson.questions.find((q) => q.id === id)).filter(Boolean);
  return have.length ? have : shuffle(lesson.questions, rnd).slice(0, lesson.rounds || 6);
}
/** Các hình cùng hiện với đáp án, đã trộn chỗ. */
export function pickItems(lesson, answer, rnd) {
  const all = lesson.vocabulary, right = all.find((v) => v.id === answer), others = shuffle(all.filter((v) => v !== right), rnd);
  return shuffle([right, ...others.slice(0, lesson.game === 'tron' ? 3 : CANH.includes(lesson.game) ? 4 : 5)], rnd);
}

/* ---------- Làm quen: chạm hình nào nghe hình đó ---------- */
export async function intro(main, alive, K) {
  const { L, P, img, icon } = K, named = L.game === 'tron' || CANH.includes(L.game), words = L.vocabulary, pics = await Promise.all(words.map((v) => img(v.image, v.word)));
  if (!alive()) return;
  main.innerHTML = `<section class="abc gintro"><h1>${esc(L.guide)}</h1><div class="gkeys${named ? ' named' : ''}">${words.map((v, i) => `<button class="gkey${P.heard.includes(v.id) ? ' heard' : ''}" data-i="${i}" aria-label="${esc(v.word)}">${pics[i]}${named ? `<b>${esc(v.word)}</b>` : ''}</button>`).join('')}</div>
    <div class="gfoot"><p id="gname" aria-live="polite">&nbsp;</p><button class="btn primary big" id="next">${esc(L.play)}${icon.next}</button></div></section>`;
  $$('.gkey', main).forEach((b, i) => { if (words[i].bg) { b.style.background = words[i].bg; b.classList.add('tinted'); } b.onclick = async () => {
    const v = words[i];
    $$('.gkey', main).forEach((x) => x.classList.toggle('cur', x === b));
    b.classList.add('heard'); $('#gname').textContent = v.word;
    K.hear(v);
    if (!P.heard.includes(v.id)) P.heard.push(v.id);
    await K.touch(); await K.save();
  }; });
  $('#next').onclick = async () => { K.stop(); await K.touch(); await K.save(); K.go('#/bai-tap'); };
  K.guide();
}

/* ---------- Cảnh chơi ---------- */
const CLOUD = '<svg class="cloud" viewBox="0 0 120 60" aria-hidden="true"><path d="M22 54a18 18 0 0 1 2-36 26 26 0 0 1 48-6 22 22 0 0 1 28 42z"/></svg>';
const BUSH = '<svg class="bush" viewBox="0 0 160 92" aria-hidden="true"><path d="M10 92Q-4 58 26 52 22 22 56 26 76-4 106 22q30-8 32 24 28 10 14 46z"/><path class="hl" d="M40 60q8-10 18-4M92 48q10-10 20-2M70 76q10-8 18 0"/></svg>';
const HILLS = '<svg class="hills" viewBox="0 0 390 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 140L90 34l70 70 70-86 160 122z" fill="#7FB58C"/><path d="M0 140L60 88l80 51 110-70 140 71z" fill="#5E9E70"/></svg>';
const BASKET = (fruit) => `<div class="basket" id="basket"><div class="in">${fruit}</div><svg viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true"><path d="M4 6h232l-22 90H26z" fill="#D89A53"/><path d="M4 6h232l-3 12H7zM15 44h210l-2 8H17zM22 74h196l-2 8H24z" fill="#A9713F"/></svg></div>`;
const btn = (v, pic, cls = '') => `<button class="thing ${cls}" data-id="${esc(v.id)}" aria-label="${esc(v.word)}">${pic}</button>`;

function scene(game, items, pics, got) {
  if (game === 'bong') return `${CLOUD}${CLOUD}<div class="air">${items.map((v, i) => btn(v, pics[i], 'balloon')).join('')}</div>`;
  if (game === 'tron') return `${CLOUD}${HILLS}<div class="bushes">${items.map((v, i) => `<button class="thing hide" data-id="${esc(v.id)}" aria-label="${esc(v.word)}"><span class="peek">${pics[i]}</span>${BUSH}</button>`).join('')}</div>`;
  if (game === 'cho') return `<div class="stall"><div class="awning" aria-hidden="true">${'<i></i>'.repeat(8)}</div>${[0, 3].map((k) => `<div class="shelf">${items.slice(k, k + 3).map((v, i) => btn(v, pics[k + i])).join('')}</div>`).join('')}</div>${BASKET(got)}`;
  return `<div class="deck">${items.map((v, i) => btn(v, pics[i], 'tcard')).join('')}</div>`;
}

/** Vẽ một câu. pick(id) trả về true nếu đúng. */
export async function round(main, alive, K, q) {
  const { L, P, img, icon } = K, items = pickItems(L, q.correct), pics = await Promise.all(items.map((v) => img(v.image, '')));
  const basket = L.game === 'cho' ? (await Promise.all(P.done.map((id) => L.vocabulary.find((v) => 'q-' + v.id === id)).filter(Boolean).slice(-5).map((v) => img(v.image, '')))).join('') : '';
  if (!alive()) return;
  main.innerHTML = `<section class="gplay g-${L.game}"><div class="gask"><button class="btn primary round" id="hq" aria-label="Nghe câu hỏi">${icon.play}</button><h1>${esc(q.prompt)}</h1></div>
    <div class="stage">${CANH.includes(L.game) ? '' : scene(L.game, items, pics, basket)}</div><div id="fb" aria-live="polite"></div></section>`;
  const box = $('.stage', main), draw = () => canh(box, L.game, items.map((v, i) => ({ id: v.id, word: v.word, pic: pics[i] })), $('.gask', main).offsetHeight + 16);
  if (CANH.includes(L.game)) {
    draw();
    // Xoay máy giữa chừng thì vẽ lại cho vừa khung, con đã chọn nhầm vẫn mờ.
    let w = box.clientWidth, h = box.clientHeight;
    new ResizeObserver((_, o) => {
      if (!box.isConnected) return o.disconnect();
      if (Math.abs(box.clientWidth - w) < 40 && Math.abs(box.clientHeight - h) < 90) return;
      w = box.clientWidth; h = box.clientHeight;
      const tried = $$('.thing.tried', box).map((b) => b.dataset.id);
      if ($('.thing.won', box)) return;
      draw(); bind(); $$('.thing', box).forEach((b) => b.classList.toggle('tried', tried.includes(b.dataset.id)));
    }).observe(box);
  }
  else $$('.thing', main).forEach((b, i) => { b.style.setProperty('--k', i); if (items.find((v) => v.id === b.dataset.id)?.bg) b.style.background = items.find((v) => v.id === b.dataset.id).bg; b.style.setProperty('--d', `${-(i * 0.9 + Math.random()).toFixed(2)}s`); });
  const ask = () => K.ask(q);
  $('#hq').onclick = ask;
  ask();
  let busy = false;
  const bind = () => $$('.thing', main).forEach((b) => { b.onclick = async () => {
    if (busy || b.classList.contains('tried')) return;
    busy = true;
    const right = await K.answer(q, b.dataset.id);
    if (!alive()) return;
    if (right) { await win(L.game, b); K.right(q); return; }
    b.classList.add('tried'); b.setAttribute('aria-disabled', 'true');
    K.wrong(q, b.dataset.id);
    busy = false;
  }; });
  bind();
}

/** Động tác khi chọn đúng: bóng nổ, con vật nhảy ra, quả bay vào giỏ, thẻ nhún. */
async function win(game, b) {
  $$('.thing').forEach((x) => { if (x !== b) x.classList.add('rest'); });
  b.classList.add('won');
  if (still.matches || !b.animate) return;
  if (game === 'cho') {
    const pic = b.firstElementChild, a = pic.getBoundingClientRect(), z = $('#basket').getBoundingClientRect();
    const x = z.left + z.width / 2 - a.left - a.width / 2, y = z.top + z.height * 0.15 - a.top - a.height / 2;
    pic.style.position = 'relative'; pic.style.zIndex = 5;
    await pic.animate([{ transform: 'none' }, { transform: `translate(${x * 0.45}px,${y * 0.2 - 50}px) scale(1.1)`, offset: 0.4 }, { transform: `translate(${x}px,${y}px) scale(.62)` }], { duration: 720, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  } else await new Promise((r) => setTimeout(r, game === 'bong' ? 260 : 420));
}
