// Khởi động, định tuyến và thanh trạng thái.
import { $, ask, toast, esc } from './util.js';
import * as db from './db.js';
import { validateBundle, cmpVersion } from './bundle.js';
import { stop as stopAudio, forget } from './audio.js';
import { front, guest, choose, subject, learn, quiz, leaveStudent, inSession } from './student.js';
import { names, addNames } from './door.js';
import { loadRoster, roster, animalOf, nameOf } from './roster.js';
import { teacher, lockTeacher } from './teacher.js';
import { about } from './about.js';
import { clearFireworks } from './fireworks.js';

export const SAMPLES = 'sample-lessons/';
/** lessons: mọi bài trong máy; lesson/manifest: bài học sinh đang mở. */
export const state = { student: null, fromTeacher: false, subject: null, lessons: [], lesson: null, manifest: null, offlineReady: false, shellReady: false, loading: false, syncing: false };

/* ---------- Thanh trạng thái ---------- */
export function paintBar() {
  const b = $('#badge');
  const [cls, text] = state.syncing ? ['sync', 'Đang đồng bộ LAN']
    : !state.lessons.length ? ['wait', state.loading ? 'Đang tải bài học' : 'Chưa có bài học']
    : state.offlineReady ? ['on', 'Ngoại tuyến (Đã nạp bài)']
    : 'serviceWorker' in navigator ? ['wait', 'Đang tải để dùng offline'] : ['hub', 'Đã nạp bài, cần Local Hub'];
  b.className = 'badge ' + cls;
  b.textContent = text;
  const a = state.student && animalOf(state.student), w = $('#who');
  document.body.classList.toggle('kid', !!a);
  $('.brand').href = /^#?\/?$/.test(location.hash) ? '#/gioi-thieu' : '#/';     // ở trang đầu, bấm tên Bản Sáng để tới trang giới thiệu và chỗ thầy cô đăng nhập
  document.body.classList.toggle('front', !/giao-vien/.test(location.hash));   // trạng thái kĩ thuật chỉ hiện ở Cổng giáo viên
  $('#home').hidden = !a;
  if (!a || !state.lesson) dots([]);
  w.hidden = !a;
  const n = $('#name'); n.hidden = !a || !!state.lesson; n.textContent = !a ? '' : /^HS-\d{2}$/.test(state.student) ? a.name : nameOf(state.student);     // tên em đang học, hiện ở trang chọn môn, chọn bài
  if (a && w.dataset.who !== state.student) { w.dataset.who = state.student; w.innerHTML = a.svg; w.style.background = a.bg; w.setAttribute('aria-label', `${nameOf(state.student)}. Đổi bạn khác`); }
}
/** Các chấm tiến độ trên thanh đầu trang. */
export function dots(list, label = '') {
  const el = $('#dots');
  el.innerHTML = list.map((c) => `<i class="${c}"></i>`).join('');
  if (label) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
}
$('#home').onclick = () => { stopAudio(); go(state.lesson ? '#/mon' : state.subject ? '#/chon-bai' : roster().students.length ? '#/hoc-sinh' : '#/'); };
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
  // Mạng yếu hay rớt giữa chừng: mỗi tệp chờ tối đa 30 giây và thử lại 2 lần trước khi bỏ cuộc.
  const grab = async (p, left = 2) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(`${SAMPLES}${id}/${p}`, { signal: stop.signal });
      if (!r.ok) throw new Error(`Không tải được ${p}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (!left || navigator.onLine === false) throw e;
      await new Promise((ok) => setTimeout(ok, 800));
      return grab(p, left - 1);
    } finally { clearTimeout(t); }
  };
  const entries = new Map([['manifest.json', await grab('manifest.json')]]);
  const m = JSON.parse(new TextDecoder().decode(entries.get('manifest.json')));
  await Promise.all(m.files.map(async (f) => entries.set(f.path, await grab(f.path))));
  return validateBundle(entries);
}

const sampleIndex = async () => (await fetch(SAMPLES + 'index.json')).json();
export const sampleIds = async () => (await sampleIndex()).map((x) => x.id);
/** Nạp các bài mẫu chưa có trên máy này, tải ngầm từng bài. Bài nào xong thì hiện ngay; một bài lỗi không kéo theo bài khác.
 *  Bài giáo viên đã xóa thì không tự quay lại. Trả về số bài chưa tải được. */
let seeding = null;
export function seedSamples(force = false) {
  return seeding ??= seed(force).finally(() => { seeding = null; });
}
async function seed(force) {
  const seeded = (await db.meta('seeded')) || [], have = new Map((await db.all('lessons')).map((l) => [l.bundle_id, l]));
  const need = (await sampleIndex()).filter(({ id, version }) => {
    const old = have.get(id);
    // Bài mẫu cũ thì tự thay bằng bản mới; bài giáo viên nạp qua USB hoặc LAN thì không đụng tới.
    return old ? old.source === 'Bài mẫu' && cmpVersion(old.bundle_version, version) < 0 : force || !seeded.includes(id);
  });
  let left = 0;
  state.loading = need.length > 0;
  paintBar();
  const work = async () => {
    for (let x; (x = need.shift());) {
      try {
        const data = await fetchSample(x.id);
        if (state.lesson?.bundle_id === x.id) { left++; continue; }   // em đang học bài này: để lần sau thay, không đổi giữa chừng
        // Trong lúc tải, giáo viên có thể đã nạp bài cùng mã qua USB hoặc LAN: giữ bài của giáo viên.
        const now = await db.get('lessons', x.id);
        if (now && (now.source !== 'Bài mẫu' || cmpVersion(now.bundle_version, x.version) >= 0)) continue;
        await db.saveLesson(data, 'Bài mẫu');
        forget(x.id);
        if (!seeded.includes(x.id)) { seeded.push(x.id); await db.setMeta('seeded', seeded); }
        await loadLessons();
        refresh();
      } catch (e) { left++; console.warn('Chưa tải được bài', x.id, e.message); }
    }
  };
  await Promise.all([work(), work()]);
  state.loading = left > 0;
  return left;
}
/** Tải bài ngầm, còn thiếu thì tự thử lại khi có mạng. */
async function keepSeeding() {
  let left = 1;
  try { left = await seedSamples(); } catch (e) { console.warn('Bài mẫu:', e.message); }
  state.lessonsReady = !left;
  state.offlineReady = state.shellReady && state.lessonsReady;
  paintBar();
  refresh();
  if (left) setTimeout(keepSeeding, navigator.onLine === false ? 60000 : 15000);
}

/* ---------- Định tuyến ---------- */
const routes = { '': front, 'hoc-sinh': names, 'them-ten': addNames, thu: guest, 'chon-bai': choose, mon: subject, hoc: learn, 'bai-tap': quiz, 'giao-vien': teacher, 'gioi-thieu': about };
let rendering = 0;
export async function render() {
  const my = ++rendering;
  stopAudio();
  clearFireworks();
  const name = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (name !== 'giao-vien' && name !== 'them-ten') lockTeacher();
  if (name === 'hoc-sinh' || name === '') state.fromTeacher = false;
  if (/^(chon-bai|mon|hoc|bai-tap)$/.test(name) && !state.student) return void location.replace(roster().students.length ? '#/hoc-sinh' : '#/');
  if ((name === 'mon' && !state.subject) || (/^(hoc|bai-tap)$/.test(name) && !inSession())) return void location.replace('#/chon-bai');
  if (!/^(chon-bai|mon|hoc|bai-tap)$/.test(name) && state.student) await leaveStudent(false);
  const main = $('#main');
  try {
    await (routes[name] || front)(main, () => my === rendering);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="card pad"><h1>Chưa mở được trang này</h1><p>${esc(e.message)}</p><a class="btn primary" href="#/">Về trang đầu</a></div>`;
  }
  paintBar();
  scrollTo(0, 0);
}
/** Có thêm bài mới: vẽ lại trang chọn môn, chọn bài mà không đọc lại tiếng, không nhảy trang. */
let refreshing;
function refresh() {
  clearTimeout(refreshing);
  refreshing = setTimeout(async () => {
    const name = location.hash.replace(/^#\/?/, '').split('/')[0], fn = { '': front, thu: guest, 'chon-bai': choose, mon: subject }[name];
    if (!fn || (name !== 'thu' && name !== '' && !state.student) || (name === 'mon' && !state.subject)) return;
    const my = rendering, y = scrollY;
    await fn($('#main'), () => my === rendering, true);
    if (my === rendering) scrollTo(0, y);
  }, 250);
}
export const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
addEventListener('hashchange', render);

/* ---------- Máy dùng chung: 10 phút không chạm thì trả về trang chọn thẻ ---------- */
let idle;
export function keepAwake() { clearTimeout(idle); if (state.student) idle = setTimeout(async () => { await leaveStudent(); toast('Đã trả về trang chọn tên vì lâu không dùng.'); }, 600000); }
['pointerdown', 'keydown'].forEach((e) => addEventListener(e, keepAwake, { passive: true }));

/* ---------- Service worker ---------- */
async function setupSW() {
  // Bản gói một file HTML: mọi thứ đã nằm sẵn trong file.
  if (globalThis.ONE_FILE) { state.shellReady = true; state.offlineReady = !!state.lessonsReady; return paintBar(); }
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const offer = (w) => {
    const apply = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('skip-waiting'); };
    // Chưa ai chọn thẻ thì tự cập nhật luôn; đang có em học thì chờ người lớn bấm.
    if (!state.student && !/giao-vien/.test(location.hash)) return apply();
    $('#update').hidden = false;
    $('#update-btn').onclick = apply;
  };
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  const follow = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
  follow(reg.installing);                          // bản mới có thể đã bắt đầu cài trước khi kịp gắn trình nghe
  reg.addEventListener('updatefound', () => follow(reg.installing));
  await navigator.serviceWorker.ready;             // chỉ "ready" khi vỏ app đã nằm trong cache; bài học nằm trong IndexedDB
  state.shellReady = true;
  state.offlineReady = !!state.lessonsReady;
  paintBar();
}

// /teacher là đường dẫn dễ nhớ, đưa về định tuyến bằng dấu # để chạy được cả khi offline.
if (/\/teacher\/?$/.test(location.pathname)) history.replaceState(null, '', location.pathname.replace(/teacher\/?$/, '') + '#/giao-vien');

(async () => {
  // Hiện màn hình trước, tải bài sau: mạng yếu vẫn vào được ngay.
  state.loading = true;
  try { await loadRoster(); await loadLessons(); } catch (e) { toast('Máy không cho lưu dữ liệu. Hãy tắt chế độ ẩn danh.', 'bad'); }
  await render();
  setupSW().catch((e) => console.warn('Service worker:', e.message));
  navigator.storage?.persist?.().catch(() => {});  // xin trình duyệt đừng tự xóa bài khi đầy bộ nhớ
  keepSeeding();
})();
