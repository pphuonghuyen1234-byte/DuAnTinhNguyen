// Các màn hình của học sinh: chọn thẻ, chọn môn, học thẻ, bài tập.
import { $, $$, esc, uid, toast } from './util.js';
import * as db from './db.js';
import * as audio from './audio.js';
import { ANIMALS } from './animals.js';
import { animalOf, roster } from './roster.js';
import { state, go, paintBar, keepAwake, dots } from './app.js';
import { topline } from './door.js';
import { quietPush } from './lan.js';
import { allSubjects, subjectOf } from './subjects.js';
import { reckon, NEED, RUN } from './rewards.js';
import { fireworks, clearFireworks } from './fireworks.js';
import { isGame, intro, pickRound, round } from './game.js';

export const GROUPS = ['Xanh', 'Vàng', 'Đỏ', 'Tím'];
export const codeOf = (i) => 'HS-' + String(i + 1).padStart(2, '0');

const ICON = {
  play: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12"/></svg>',
  again: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6M4 4v5h5"/></svg>',
  ear: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg>',
  next: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  star: '<svg class="sao" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700 5.700 21.100l1.300-7L1.800 9.200l7.100-.9z"/></svg>',
  stop: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>',
};

/* ---------- Phiên học ---------- */
let ses = null;      // { rec, progress, tries, since }
function clock() {   // chỉ tính thời gian màn hình đang mở, tối đa 2 phút cho mỗi quãng không chạm
  if (!ses) return;
  const now = Date.now();
  if (ses.since) ses.rec.duration_ms += Math.min(now - ses.since, 120000);
  ses.since = document.hidden ? 0 : now;
}
async function save() {
  if (!ses?.touched) return;
  clock();
  await db.record('sessions', { ...ses.rec });
}
async function touch() { if (ses) { ses.touched = true; await save(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) save().catch(() => {}); else if (ses) ses.since = Date.now(); });

export const inSession = () => !!ses;
async function startSession(l) {
  const student = state.student;
  state.lesson = l.lesson; state.manifest = l.manifest;
  const p = (await db.getProgress(student, state.lesson.bundle_id)) || {};
  // Quay lại trong cùng ngày thì học tiếp lượt cũ, để báo cáo không mất câu đã chọn sai lần đầu.
  const old = p.session && await db.get('sessions', p.session);
  const resume = old && !old.completed && new Date(old.ts).toDateString() === new Date().toDateString();
  ses = {
    touched: false, since: Date.now(), tries: (resume && p.tries) || {},
    progress: { word: p.word || 0, heard: p.heard || [], done: p.done || [], round: p.round || null },
    rec: resume ? old : { id: uid(), student, bundle_id: state.lesson.bundle_id, ts: Date.now(), duration_ms: 0, completed: false, device: await db.deviceId() },
  };
  keepAwake();
}
const saveProgress = () => db.setProgress(state.student, state.lesson.bundle_id, { ...ses.progress, session: ses.rec.id, tries: ses.tries });

export async function leaveStudent(goHome = true) {
  await save();
  ses = null; state.student = null; state.lesson = null; state.subject = null;
  clearFireworks(); $('#stars').hidden = true;
  quietPush();
  if (goHome) go(roster().students.length ? '#/hoc-sinh' : '#/'); else paintBar();
}

/** Bấm nhầm bài thì quay lại chọn, phần đã học vẫn được lưu. */
async function closeLesson() { await save(); ses = null; state.lesson = null; }

async function say(opt) {
  const ok = await audio.play({ bundle: state.lesson.bundle_id, ...opt });
  if (!ok) toast('Máy này không phát được phần đọc. Nhờ thầy cô đọc giúp em nhé.', 'bad');
  return ok;
}
const imgTag = async (path, alt = '') => {
  const u = path && await audio.fileUrl(state.lesson.bundle_id, path);
  return u ? `<img src="${u}" alt="${esc(alt)}" draggable="false">` : `<span class="noimg">${esc(alt)}</span>`;
};

/* ---------- Ngôi sao, điểm, lời khen ---------- */
const rewards = async () => reckon(state.student, await db.all('sessions'), await db.all('attempts'));
/** Số sao trên thanh đầu trang. */
async function paintStars(w) {
  const who = state.student, el = $('#stars');
  if (!who) { el.hidden = true; return; }
  w ||= await rewards();
  if (state.student !== who) return;
  el.innerHTML = `${ICON.star}<b>${w.stars}</b>`;
  el.setAttribute('aria-label', `Em có ${w.stars} ngôi sao`);
  el.hidden = false;
}
const praise = () => audio.playApp('audio/khen1.mp3');

/* ---------- 1. Học thử bằng thẻ hình, không cần tên ---------- */
let group = 0;
export async function guest(main, alive, quiet) {
  if (quiet && !$('.note', main)) return;   // trang thẻ không phụ thuộc bài học, khỏi vẽ lại
  if (state.student) await leaveStudent(false);
  const cards = (await db.meta('cards')) || 12, groups = cards / 12;
  if (group >= groups) group = 0;
  if (!alive()) return;
  main.innerHTML = `<section class="home">${topline(roster().students.length ? '#/hoc-sinh' : '#/')}
    <h1>Chọn thẻ hình của em</h1>
        ${groups > 1 ? `<div class="tabs center" role="group" aria-label="Nhóm thẻ">${GROUPS.slice(0, groups).map((g, i) => `<button class="tab g${i}" aria-pressed="${i === group}" data-g="${i}">Nhóm ${g}</button>`).join('')}</div>` : ''}
    <div class="animals g${group}">${ANIMALS.map((a, i) => `<button class="animal" data-code="${codeOf(group * 12 + i)}"><span class="pic">${a.svg}</span><b>${esc(a.name)}</b><small>${+codeOf(group * 12 + i).slice(3)}</small></button>`).join('')}</div>
    ${state.lessons.length ? '' : state.loading ? '<p class="note">Đang tải bài học…</p>' : '<p class="note bad">Máy chưa có bài học. Nhờ thầy cô mở Cổng giáo viên để nạp bài.</p>'}
  </section>`;
  $$('.animal', main).forEach((b, i) => {
    $('.pic', b).style.background = ANIMALS[i].bg;
    b.onclick = async () => {
      if (!state.lessons.length) return toast(state.loading ? 'Bài đang tải, em chờ một chút nhé.' : 'Máy chưa có bài học. Nhờ thầy cô nạp bài.', state.loading ? '' : 'bad');
      state.student = b.dataset.code;
      keepAwake();
      go(state.subject ? '#/mon' : '#/chon-bai');
    };
  });
  $$('.tab', main).forEach((b) => { b.onclick = () => { group = +b.dataset.g; guest(main, alive); }; });
}

/* ---------- Trang đầu: vào web là thấy bài học ---------- */
export async function front(main, alive, quiet) {
  if (!quiet) state.subject = null;
  const list = allSubjects.filter((s) => s.id !== 'khac' || inSubject(s).length);
  main.innerHTML = `<section class="choose front1"><header class="hello"><div><h1>Chào em!</h1><p>Hôm nay em học gì nào?</p></div><img src="assets/illustrations/trang-dau/hai-em.webp" alt="" width="506" height="421" draggable="false"></header>
    <div class="tiles k${Math.min(list.length, 5)}">${list.map((s) => `<button class="tile" data-subject="${s.id}">${s.icon}<b>${esc(s.name)}</b></button>`).join('')}</div>
    <nav class="foot"><a href="#/gioi-thieu">Về Bản Sáng</a></nav></section>`;
  $$('.tile', main).forEach((el) => {
    const s = list.find((x) => x.id === el.dataset.subject);
    el.style.background = s.bg;
    el.onclick = () => {
      if (!inSubject(s).length) return toast(state.loading ? 'Bài đang tải, em chờ một chút nhé.' : 'Máy chưa có bài môn này. Nhờ thầy cô nạp bài.', state.loading ? '' : 'bad');
      state.subject = s.id;
      if (roster().students.length) return go('#/hoc-sinh');               // lớp có danh sách: em chọn tên để ghi kết quả
      state.student = codeOf(Math.floor(Math.random() * ANIMALS.length));   // chưa có danh sách: vào học luôn với một con vật bất kỳ
      keepAwake();
      go('#/mon');
    };
  });
}

/* ---------- 2. Chọn môn, chọn bài ---------- */
const star = '<i class="star" aria-label="Đã học">★</i>';
const doneEver = async () => { const w = await rewards(); paintStars(w); return w.lessons; };   // bài đã học xong thì giữ sao
const inSubject = (s) => state.lessons.filter((l) => subjectOf(l.lesson) === s);   // đã xếp theo thứ tự bài

export async function choose(main, alive, quiet) {
  if (!quiet) { await closeLesson(); state.subject = null; }
  const done = await doneEver();
  if (!alive()) return;
  const groups = allSubjects.map((s) => ({ s, list: inSubject(s) })).filter((g) => g.list.length);
  main.innerHTML = `<section class="choose"><h1>Em học gì nào?</h1><div class="tiles k${Math.min(groups.length, 5)}">${groups.map(({ s, list }, i) => `<button class="tile" data-i="${i}" data-subject="${s.id}">${s.icon}<b>${esc(s.name)}</b>${list.every((l) => done.has(l.bundle_id)) ? star : ''}</button>`).join('')}</div></section>`;
  $$('.tile', main).forEach((el) => {
    const { s } = groups[el.dataset.i];
    el.style.background = s.bg;
    el.onclick = () => { state.subject = s.id; go('#/mon'); };
  });
}

/** Tên nhóm đứng trước bài đầu tiên của nhóm, ví dụ "a, b, c, e, ê". */
const head = (l, before) => { const g = l.lesson.group || ''; return g !== (before?.lesson.group || '') ? `<h2 class="grp">${esc(g || 'Từ quanh em')}</h2>` : ''; };
/** Trang riêng của môn: kéo xuống để chọn bài. */
export async function subject(main, alive, quiet) {
  if (!quiet) await closeLesson();
  const s = allSubjects.find((x) => x.id === state.subject), list = inSubject(s), done = await doneEver();
  const pics = await Promise.all(list.map(async (l) => {
    const u = await audio.fileUrl(l.bundle_id, l.lesson.cover) || await audio.fileUrl(l.bundle_id, l.lesson.vocabulary[0]?.image);
    return u ? `<img src="${u}" alt="" draggable="false">` : s.icon;
  }));
  if (!alive()) return;
  main.innerHTML = `<section class="choose"><h1>${esc(s.name)}</h1><div class="list">${list.map((l, i) => `${head(l, list[i - 1])}<button class="les" data-i="${i}" data-id="${esc(l.bundle_id)}"><span class="pic">${pics[i]}</span><span class="nm"><small>Bài ${i + 1}</small><b>${esc(l.lesson.short || l.lesson.title)}</b></span>${done.has(l.bundle_id) ? star : ''}</button>`).join('')}</div>${state.loading ? '<p class="note">Đang tải thêm bài…</p>' : ''}</section>`;
  $$('.les', main).forEach((el) => { el.style.background = s.bg; el.onclick = async () => { await startSession(list[el.dataset.i]); go('#/hoc'); }; });
  if (!quiet && s.id !== 'khac') audio.playApp(`audio/${s.id}.mp3`).catch(() => {});
}

/* ---------- Chữ cái, ghép chữ, ghép từ ---------- */
const TONE = { huyen: 'M18 20L42 40', sac: 'M42 20L18 40', hoi: 'M23 20q4-8 12-5t2 13q-6 4-6 11', nga: 'M15 34q6-13 15-5t15-4', nang: 'M30 42v.1' };
const NAMES = { huyền: 'huyen', sắc: 'sac', hỏi: 'hoi', ngã: 'nga', nặng: 'nang' };
const glyph = (t) => { const k = TONE[t] ? t : NAMES[t]; return k ? `<svg class="tone" viewBox="8 8 44 44" role="img" aria-label="dấu ${Object.keys(NAMES).find((n) => NAMES[n] === k)}"><path d="${TONE[k]}"/></svg>` : esc(t); };
/** Các ô ghép: ["b","a","huyền"]. Ô "?" là chỗ em cần chọn. */
const frame = (parts, join) => `<div class="frame${join ? '' : ' wide'}">${parts.map((x) => `<span class="slot${x === '?' ? ' gap' : ''}">${x === '?' ? '?' : glyph(x)}</span>`).join(join ? `<i>${esc(join)}</i>` : '')}</div>`;
const bare = (c) => c.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC');   // bỏ dấu thanh, giữ ă â ê ô ơ ư
/** Tô nổi chữ đang học trong từ, ví dụ chữ a trong "áo". */
function mark(word, letter) {
  const cs = [...word.normalize('NFC')], n = [...letter].length, k = cs.findIndex((c, i) => bare(cs.slice(i, i + n).join('')) === letter);
  return k < 0 ? esc(word) : `${esc(cs.slice(0, k).join(''))}<mark>${esc(cs.slice(k, k + n).join(''))}</mark>${esc(cs.slice(k + n).join(''))}`;
}
const big = (l) => (/^(ia|ua|ưa)$/.test(l) ? esc(l) : `${esc(l[0].toUpperCase() + l.slice(1))} ${esc(l)}`);

/** Bảng chữ cái: chạm chữ nào cũng nghe được, không bắt buộc chạm hết. */
async function alphabet(main, alive) {
  const L = state.lesson, words = L.vocabulary, P = ses.progress;
  audio.preload(L.bundle_id, words.map((v) => v.audio)).catch(() => {});
  dots([]);
  main.innerHTML = `<section class="abc"><h1>${esc(L.title)}</h1><div class="keys">${words.map((v, i) => `<button class="key${P.heard.includes(v.id) ? ' heard' : ''}" data-i="${i}" aria-label="Chữ ${esc(v.letter)}">${esc(v.letter)}</button>`).join('')}</div>
    <div class="show" id="show" aria-live="polite"></div></section>`;
  let taps = {};
  const open = async (i, quiet) => {
    const v = words[i], pic = await imgTag(v.image, v.word);
    if (!alive()) return;
    P.word = i;
    $$('.key', main).forEach((k, n) => k.classList.toggle('cur', n === i));
    $('#show').innerHTML = `<button class="pic" id="see" aria-label="Nghe từ ${esc(v.word)}">${pic}</button><p><b>${big(v.letter)}</b><span>${mark(v.word, v.letter)}</span></p><button class="btn round dark" id="next" aria-label="Làm bài tập">${ICON.next}</button>`;
    const hear = () => { taps[i] = (taps[i] || 0) + 1; const odd = taps[i] % 2; return say({ path: v.audio, slow: v.audio_slow, text: v.word, rate: odd ? 1 : 0.7 }); };
    $('#see').onclick = hear;
    $('#next').onclick = async () => { audio.stop(); await touch(); await saveProgress(); go('#/bai-tap'); };
    if (quiet) return;
    hear();
    $$('.key', main)[i].classList.add('heard');
    if (!P.heard.includes(v.id)) P.heard.push(v.id);
    await touch(); await saveProgress();
  };
  $$('.key', main).forEach((k, i) => { k.onclick = () => open(i); });
  await open(Math.min(P.word, words.length - 1), true);
}

/* ---------- Vui khám phá: đồ dùng chung đưa cho game.js ---------- */
const kit = () => {
  const L = state.lesson, word = (id) => L.vocabulary.find((v) => v.id === id);
  const hear = (v) => say({ path: v.audio, text: v.word, rate: 1 });
  return { L, P: ses.progress, img: imgTag, icon: ICON, touch, save: saveProgress, go, stop: audio.stop, hear,
    guide: () => audio.playApp('audio/cham-hinh.mp3').catch(() => {}), ask: (q) => say({ path: q.audio, text: q.prompt, rate: 1 }), word };
};
const record = async (q, choice) => {
  const S = ses, who = state.student, L = state.lesson;      // em bấm về trang khác giữa chừng thì vẫn ghi đúng lượt
  const correct = choice === q.correct, n = S.tries[q.id] = (S.tries[q.id] || 0) + 1;
  if (correct) S.progress.done.push(q.id);
  await touch();
  await db.record('attempts', { id: uid(), session: S.rec.id, student: who, bundle_id: L.bundle_id, question: q.id, choice, correct, try: n, ts: Date.now(), device: S.rec.device });
  if (ses === S) await saveProgress();
  return correct;
};

/* ---------- 3. Học thẻ ---------- */
export async function learn(main, alive) {
  if (state.lesson.kind === 'alphabet') return alphabet(main, alive);
  if (isGame(state.lesson)) { dots([]); return intro(main, alive, kit()); }
  const L = state.lesson, words = L.vocabulary, P = ses.progress;
  audio.preload(L.bundle_id, [...words.flatMap((v) => [v.audio_slow || v.audio, v.audio_example, v.audio_tron]), ...L.questions.flatMap((q) => [q.audio, q.audio_right, ...Object.values(q.explain_audio || {})])]).catch(() => {});
  // Phần tiếng dân tộc chỉ hiện khi gói ghi rõ người bản ngữ đã duyệt.
  const ethnicOK = state.manifest?.qa?.reviewed_by_native_speaker === true;
  const show = async (i) => {
    P.word = Math.max(0, Math.min(words.length - 1, i));
    const v = words[P.word], lang = v.lang || 'vi', pic = await imgTag(v.image, v.word);
    if (!alive()) return;
    const eth = ethnicOK && v.ethnic_meaning, last = P.word === words.length - 1;
    dots(words.map((w, k) => (k === P.word ? 'now' : P.heard.includes(w.id) ? 'done' : '')), `Thẻ ${P.word + 1} trên ${words.length}`);
    main.innerHTML = `<section class="learn"><div class="card1">
      <button class="pic" id="see" aria-label="Nghe từ ${esc(v.word)}">${pic}</button>
      <div class="txt">${v.parts ? frame(v.parts, v.join) : ''}<h1 class="word${v.word.length > 6 && !v.letter ? ' long' : ''}" lang="${esc(lang)}">${v.letter ? big(v.letter) : esc(v.word)}</h1>
        ${v.letter ? `<p class="inword">${mark(v.word, v.letter)}</p>` : ''}
        ${lang === 'vi' ? '' : `<p class="mean">${esc(v.meaning)}</p>`}
        ${eth ? `<p class="ethnic">${esc(v.ethnic_meaning)}${v.ethnic_audio ? ` <button class="btn small ghost" id="eth">${ICON.play}Nghe</button>` : ''}</p>` : ''}
        ${v.example ? `<button class="example" id="ex" lang="${esc(lang)}">${esc(v.example)}</button>` : ''}
        <div class="act"><button class="btn round dark" id="prev" aria-label="Thẻ trước" ${P.word ? '' : 'disabled'}>${ICON.back}</button>
          <button class="btn round primary speaker" id="hear" aria-label="Nghe lại">${ICON.play}</button>
          <button class="btn round dark" id="next" aria-label="${last ? 'Làm bài tập' : 'Thẻ tiếp theo'}">${ICON.next}</button></div></div></div></section>`;
    const word = { path: v.audio, text: v.word, rate: 1, lang };
    const slow = { path: v.audio, slow: v.audio_slow, text: v.word, rate: 0.7, lang };
    // Ghép chữ: đánh vần trước, đọc trơn sau (theo sách giáo viên).
    const whole = v.audio_tron && { path: v.audio_tron, text: v.word, rate: 1, lang };
    const sentence = whole || { path: v.audio_example, text: v.example, rate: 1, lang };
    const here = () => alive() && P.word === i0;
    const i0 = P.word;
    let taps = 0;
    const heard = async () => { if (!P.heard.includes(v.id)) P.heard.push(v.id); await touch(); await saveProgress(); };
    // Bấm loa lần đầu nghe thường, lần sau nghe chậm, rồi lặp lại.
    $('#hear').onclick = $('#see').onclick = () => { taps++; say(taps % 2 ? word : whole || slow); heard(); };
    if ($('#ex')) $('#ex').onclick = () => { taps++; say(sentence); heard(); };
    if ($('#eth')) $('#eth').onclick = () => { taps++; say({ path: v.ethnic_audio, text: '' }); };
    $('#prev').onclick = () => { audio.stop(); show(P.word - 1); };
    $('#next').onclick = async () => {
      audio.stop(); await touch(); await saveProgress();
      if (last) go('#/bai-tap'); else show(P.word + 1);
    };
    // Mở thẻ là tự đọc từ rồi đọc câu; em bấm gì thì dừng phần tự đọc.
    (async () => {
      await audio.pause(250, here);
      if (!here() || taps) return;
      const ok = await audio.play({ bundle: L.bundle_id, ...word });
      if (!ok || !sentence.text) return;
      await audio.pause(500, () => here() && !taps);
      if (here() && !taps) audio.play({ bundle: L.bundle_id, ...sentence });
    })();
  };
  await show(P.word);
}

/** Giáo viên mở cho cả lớp nghe: không gắn với thẻ học sinh nào, không ghi kết quả. */
export async function playAll(main, alive, l, done) {
  state.lesson = l.lesson; state.manifest = l.manifest;
  await handsFree(main, alive, () => { state.lesson = null; done(); });
}
/** Tự đọc lần lượt các từ, nghỉ 2,5 giây sau mỗi từ để các em nhắc lại. Lặp tới khi bấm Dừng. */
async function handsFree(main, alive, done) {
  const words = state.lesson.vocabulary;
  let on = true, lock = null;
  const running = () => on && alive();
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* máy không hỗ trợ giữ sáng màn hình */ }
  main.innerHTML = `<section class="free"><p class="lead">Nghe rồi nhắc lại theo máy</p><div class="pic" id="fp"></div><h1 class="word" id="fw"></h1><p class="mean" id="fs"></p>
    <button class="btn primary big" id="fx">${ICON.stop}Dừng</button><p class="hint">Để màn hình sáng. Khóa màn hình có thể làm ngừng tiếng.</p></section>`;
  const finish = () => { on = false; audio.stop(); lock?.release?.().catch(() => {}); if (alive()) done(); };
  $('#fx').onclick = finish;
  await touch();
  while (running()) {
    for (const v of words) {
      const pic = await imgTag(v.image, v.word);
      if (!running()) return;
      $('#fp').innerHTML = pic; $('#fw').textContent = v.letter ? `${v.letter} – ${v.word}` : v.word;
      const lang = v.lang || 'vi', word = { path: v.audio, slow: v.audio_slow, text: v.word, rate: 0.7, lang };
      $('#fw').className = 'word' + (v.letter || v.word.length > 6 ? ' long' : '');
      for (const [opt, label] of v.audio_tron ? [[{ ...word, rate: 1 }, 'Đánh vần'], [{ path: v.audio_tron, text: v.word, rate: 1, lang }, 'Đọc trơn']] : [[word, 'Nghe'], [word, 'Nghe lần nữa'], [{ path: v.audio_example, text: v.example, rate: 1, lang }, v.example]]) {
        if (!opt.text) continue;
        $('#fs').textContent = label;
        keepAwake();
        const ok = await say(opt);
        if (!running()) return;
        if (!ok) return finish();
        $('#fs').textContent = 'Em nhắc lại nhé';
        await audio.pause(2500, running);
        if (!running()) { lock?.release?.().catch(() => {}); return; }
      }
    }
  }
}

/* ---------- 4. Bài tập ---------- */
export async function quiz(main, alive) {
  const L = state.lesson, P = ses.progress, start = await rewards(), play = isGame(L);
  let total = start.total;
  if (!alive()) return;
  const list = play ? pickRound(L, P.round) : L.questions;
  if (play) P.round = list.map((q) => q.id);
  const nextQ = () => list.findIndex((q) => !P.done.includes(q.id));
  const cheer = async (q) => {            // khen, chấm chuỗi đúng, nút sang câu sau
    const fb = $('#fb'), lastOne = nextQ() < 0, w = await rewards(), up = w.total > total, run = up ? RUN : w.streak(L.bundle_id), text = play ? '' : q.explain_right;
    total = w.total; paintStars(w);
    if (!alive()) return;
    fb.className = '';
    fb.innerHTML = `<div class="fb ok"><span class="cheer">${animalOf(state.student).svg}</span><p><b>Đúng rồi, bé giỏi quá!</b>${text ? ` ${esc(text)}` : ''}<span class="run" role="img" aria-label="${run} câu đúng liền">${Array.from({ length: RUN }, (_, k) => `<i class="${k < run ? 'on' : ''}"></i>`).join('')}${up ? '<em>+1 điểm</em>' : ''}</span></p><button class="btn round dark" id="go" aria-label="${lastOne ? 'Hoàn thành' : 'Câu tiếp theo'}">${ICON.next}</button></div>`;
    const here = $('#go');
    fireworks(up ? 2 : 1, audio.bang);
    // Khen trước, rồi đọc lại đáp án. Em bấm sang câu khác thì thôi, không đọc đè.
    praise().then(() => {
      if (!alive() || !here.isConnected) return;
      if (play) { const v = L.vocabulary.find((x) => x.id === q.correct); say({ path: v.audio, text: v.word, rate: 1 }); }
      else if (q.audio_right || q.explain_right) say({ path: q.audio_right, text: q.explain_right, rate: 1 });
    });
    here.onclick = () => { here.remove(); clearFireworks(); audio.stop(); show(); };
    fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const K = play && { ...kit(), answer: record, right: cheer,
    wrong: async (q, id) => {             // đọc tên hình vừa chạm, rồi nhắc lại câu hỏi
      const fb = $('#fb'), v = L.vocabulary.find((x) => x.id === id);
      fb.className = 'in';                // gợi ý nằm dưới cảnh, không che hình
      fb.innerHTML = `<div class="fb"><p>${esc(q.explain_wrong[id])}</p></div>`;
      const box = fb.firstElementChild, on = () => alive() && box.isConnected;
      await say({ path: v.audio, text: v.word, rate: 1 });
      await audio.pause(250, on);
      if (on() && !document.documentElement.classList.contains('speaking') && !$('.won', main)) say({ path: q.audio, text: q.prompt, rate: 1 });
    } };
  const show = async () => {
    const i = nextQ();
    if (i < 0) return finish();
    if (play) { dots(list.map((x, k) => (k === i ? 'now' : P.done.includes(x.id) ? 'done' : '')), `Câu ${i + 1} trên ${list.length}`); return round(main, alive, K, list[i]); }
    const q = L.questions[i], pics = await Promise.all(q.options.map((o) => o.image ? imgTag(o.image, '') : '')), hint = q.image ? await imgTag(q.image, '') : '';
    if (!alive()) return;
    dots(L.questions.map((x, k) => (k === i ? 'now' : P.done.includes(x.id) ? 'done' : '')), `Câu ${i + 1} trên ${L.questions.length}`);
    main.innerHTML = `<section class="quiz">
      <div class="ask"><button class="btn primary round" id="hq" aria-label="Nghe câu hỏi">${ICON.play}</button><h1>${esc(q.prompt)}</h1></div>
      ${hint ? `<div class="qpic${q.frame || q.options.every((o) => !o.image) && L.subject_id === 'tieng-viet' ? ' sq' : ''}">${hint}</div>` : ''}
      ${q.frame ? frame(q.frame, q.join) : ''}
      <div class="opts n${q.options.length}">${q.options.map((o, k) => `<button class="opt${pics[k] ? '' : ' plain'}" data-id="${esc(o.id)}">${pics[k] ? `<span class="pic">${pics[k]}</span>` : ''}<b>${o.tone ? `${glyph(o.tone)}<small>${esc(o.text)}</small>` : esc(o.text)}</b></button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div></section>`;
    const ask_ = () => say({ path: q.audio, text: q.prompt, rate: 1 });
    $('#hq').onclick = ask_;
    ask_();
    let busy = false;
    $$('.opt', main).forEach((b) => { b.onclick = async () => {
      if (busy || b.disabled) return;
      busy = true;
      const choice = b.dataset.id, correct = await record(q, choice);
      const fb = $('#fb');
      if (correct) {
        b.classList.add('right');
        const gap = $('.gap', main), right = q.options.find((o) => o.id === choice);
        if (gap) { gap.innerHTML = glyph(right.tone || right.text); gap.classList.add('full'); }
        $$('.opt', main).forEach((x) => { x.disabled = true; });
        await cheer(q);
      } else {
        // Đọc gợi ý, làm mờ hình vừa chọn; em chạm hình khác luôn, không phải bấm thêm nút.
        const text = q.explain_wrong[choice], play = () => say({ path: q.explain_audio?.[choice], text, rate: 1 });
        b.classList.add('tried'); b.disabled = true;
        fb.innerHTML = `<div class="fb"><button class="btn round primary" id="he" aria-label="Nghe gợi ý">${ICON.play}</button><p>${esc(text)}</p></div>`;
        play();
        $('#he').onclick = play;
      }
      fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      busy = false;
    }; });
  };
  const finish = async () => {
    const was = await rewards();
    ses.rec.completed = true; await touch();
    const now = await rewards(), id = L.bundle_id;
    const newStar = !was.lessons.has(id), more = now.total - start.total, bonus = Math.floor(now.total / NEED) > Math.floor(start.total / NEED), lit = bonus && !now.points ? NEED : now.points;
    await db.clearProgress(state.student, L.bundle_id);
    const a = animalOf(state.student);
    if (!alive()) return;
    dots(list.map(() => 'done'), 'Đã xong bài');
    main.innerHTML = `<section class="done"><div class="pic">${a.svg}</div><h1>${bonus ? `Đủ ${NEED} điểm rồi!` : 'Em học xong rồi!'}</h1>
      <div class="gift">${ICON.star}${bonus && newStar ? ICON.star : ''}</div>
      <p class="won">${bonus ? `Em được ${newStar ? 2 : 1} ngôi sao` : newStar ? 'Em được 1 ngôi sao' : 'Bài này em đã có sao'}</p>
      <div class="pts" role="img" aria-label="${lit} trên ${NEED} điểm">${Array.from({ length: NEED }, (_, k) => `<i class="${k < lit ? 'on' : ''}${k < lit && k >= lit - more ? ' new' : ''}"></i>`).join('')}</div>
      <p class="how">${more > 0 ? `Em được thêm ${more} điểm` : `Đúng ${RUN} câu liền, em được 1 điểm`}</p>
      <div class="row center"><button class="btn primary big" id="more">Học tiếp</button><button class="btn ghost big" id="hand">Đưa máy cho bạn</button></div></section>`;
    $('.pic', main).style.background = a.bg;
    paintStars(now);
    if (newStar || more > 0) { fireworks(bonus ? 4 : 2, audio.bang); $('#stars').classList.add('up'); setTimeout(() => $('#stars').classList.remove('up'), 1200); }
    $('#hand').onclick = () => leaveStudent();
    $('#more').onclick = () => go('#/mon');
    quietPush();
  };
  await show();
}
