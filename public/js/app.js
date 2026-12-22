// Khởi động, định tuyến và thanh trạng thái.
import { $, ask, toast, esc } from './util.js';
import * as db from './db.js';
import { validateBundle, cmpVersion } from './bundle.js';
import { stop as stopAudio } from './audio.js';
import { home, choose, subject, learn, quiz, leaveStudent, inSession, animalOf } from './student.js';
import { teacher, lockTeacher } from './teacher.js';
import { about } from './about.js';

export const SAMPLES = 'sample-lessons/';
/** lessons: mọi bài trong máy; lesson/manifest: bài học sinh đang mở. */
export const state = { student: null, subject: null, lessons: [], lesson: null, manifest: null, offlineReady: false, syncing: false };

/* ---------- Thanh trạng thái ---------- */
export function paintBar() {
  const b = $('#badge');
  const [cls, text] = state.syncing ? ['sync', 'Đang đồng bộ LAN']
    : !state.lessons.length ? ['wait', 'Chưa có bài học']
    : state.offlineReady ? ['on', 'Ngoại tuyến (Đã nạp bài)']
    : 'serviceWorker' in navigator ? ['wait', 'Đang tải để dùng offline'] : ['hub', 'Đã nạp bài, cần Local Hub'];
  b.className = 'badge ' + cls;
  b.textContent = text;
  const a = state.student && animalOf(state.student), w = $('#who');
  document.body.classList.toggle('kid', !!a);
  document.body.classList.toggle('front', !/giao-vien/.test(location.hash));   // trạng thái kĩ thuật chỉ hiện ở Cổng giáo viên
  $('#home').hidden = !a;
  if (!a || !state.lesson) dots([]);
  w.hidden = !a;
  if (a && w.dataset.who !== state.student) { w.dataset.who = state.student; w.innerHTML = a.svg; w.style.background = a.bg; w.setAttribute('aria-label', `${a.name}. Đổi thẻ`); }
}
/** Các chấm tiến độ trên thanh đầu trang. */
export function dots(list, label = '') {
  const el = $('#dots');
  el.innerHTML = list.map((c) => `<i class="${c}"></i>`).join('');
  if (label) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
}
$('#home').onclick = () => { stopAudio(); go(state.lesson ? '#/mon' : state.subject ? '#/chon-bai' : '#/'); };
export const setSyncing = (v) => { state.syncing = v; paintBar(); };

$('#who').onclick = async () => {
  stopAudio();
  const swap = await ask({ title: 'Đổi bạn khác học?', body: 'Bài em đang học vẫn được lưu.', ok: 'Đổi bạn', cancel: 'Học tiếp' });
  if (swap) await leaveStudent();
};

/* ---------- Bài học ---------- */
/** Bài có "order" nhỏ đứng trước. */
export const byOrder = (list) => list.sort((a, b) => (a.lesson.order ?? 99) - (b.lesson.order ?? 99) || (a.bundle_id < b.bundle_id ? -1 : 1));
export async function loadLessons() {
  state.lessons = byOrder(await db.all('lessons'));
  paintBar();
}
/** Lấy bài mẫu đi kèm app, qua đúng bộ kiểm tra như gói nạp bằng USB. */
export async function fetchSample(id) {
  const grab = async (p) => { const r = await fetch(`${SAMPLES}${id}/${p}`); if (!r.ok) throw new Error(`Không tải được ${p}`); return new Uint8Array(await r.arrayBuffer()); };
  const entries = new Map([['manifest.json', await grab('manifest.json')]]);
  const m = JSON.parse(new TextDecoder().decode(entries.get('manifest.json')));
  await Promise.all(m.files.map(async (f) => entries.set(f.path, await grab(f.path))));
  return validateBundle(entries);
}

const sampleIndex = async () => (await fetch(SAMPLES + 'index.json')).json();
export const sampleIds = async () => (await sampleIndex()).map((x) => x.id);
/** Nạp các bài mẫu chưa từng có trên máy này. Bài giáo viên đã xóa thì không tự quay lại. */
export async function seedSamples(force = false) {
  const seeded = (await db.meta('seeded')) || [], have = new Map((await db.all('lessons')).map((l) => [l.bundle_id, l]));
  for (const { id, version } of await sampleIndex()) {
    const old = have.get(id);
    // Bài mẫu cũ thì tự thay bằng bản mới; bài giáo viên nạp qua USB hoặc LAN thì không đụng tới.
    if (old ? old.source !== 'Bài mẫu' || cmpVersion(old.bundle_version, version) >= 0 : !force && seeded.includes(id)) continue;
    await db.saveLesson(await fetchSample(id), 'Bài mẫu');
    if (!seeded.includes(id)) { seeded.push(id); await db.setMeta('seeded', seeded); }
  }
}

/* ---------- Định tuyến ---------- */
const routes = { '': home, 'chon-bai': choose, mon: subject, hoc: learn, 'bai-tap': quiz, 'giao-vien': teacher, 'gioi-thieu': about };
let rendering = 0;
export async function render() {
  const my = ++rendering;
  stopAudio();
  const name = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (name !== 'giao-vien') lockTeacher();
  if (/^(chon-bai|mon|hoc|bai-tap)$/.test(name) && !state.student) return void location.replace('#/');
  if ((name === 'mon' && !state.subject) || (/^(hoc|bai-tap)$/.test(name) && !inSession())) return void location.replace('#/chon-bai');
  if ((name === 'giao-vien' || name === 'gioi-thieu') && state.student) await leaveStudent(false);
  const main = $('#main');
  try {
    await (routes[name] || home)(main, () => my === rendering);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="card pad"><h1>Chưa mở được trang này</h1><p>${esc(e.message)}</p><a class="btn primary" href="#/">Về trang chọn thẻ</a></div>`;
  }
  paintBar();
  scrollTo(0, 0);
}
export const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
addEventListener('hashchange', render);

/* ---------- Máy dùng chung: 10 phút không chạm thì trả về trang chọn thẻ ---------- */
let idle;
export function keepAwake() { clearTimeout(idle); if (state.student) idle = setTimeout(async () => { await leaveStudent(); toast('Đã trả về trang chọn thẻ vì lâu không dùng.'); }, 600000); }
['pointerdown', 'keydown'].forEach((e) => addEventListener(e, keepAwake, { passive: true }));

/* ---------- Service worker ---------- */
async function setupSW() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const offer = (w) => {
    $('#update').hidden = false;
    $('#update-btn').onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('skip-waiting'); };
  };
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
  });
  await navigator.serviceWorker.ready;             // chỉ "ready" khi toàn bộ app đã nằm trong cache
  state.offlineReady = true;
  paintBar();
}

// /teacher là đường dẫn dễ nhớ, đưa về định tuyến bằng dấu # để chạy được cả khi offline.
if (/\/teacher\/?$/.test(location.pathname)) history.replaceState(null, '', location.pathname.replace(/teacher\/?$/, '') + '#/giao-vien');

(async () => {
  setupSW().catch((e) => console.warn('Service worker:', e.message));
  try {
    await seedSamples();
    navigator.storage?.persist?.().catch(() => {});  // xin trình duyệt đừng tự xóa bài khi đầy bộ nhớ
  } catch (e) { console.error(e); toast('Chưa nạp được bài mẫu. Nhờ giáo viên nạp gói qua USB.', 'bad'); }
  try { await loadLessons(); } catch (e) { toast('Máy không cho lưu dữ liệu. Hãy tắt chế độ ẩn danh.', 'bad'); }
  await render();
})();
