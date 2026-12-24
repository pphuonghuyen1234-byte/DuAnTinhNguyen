// Kênh "Mạng LAN xanh". Khi app được mở từ Local Hub (node hub/server.mjs), các lệnh dưới đây đồng bộ thật.
// Khi mở từ Cloudflare Pages, trình duyệt chặn HTTPS gọi sang HTTP trong LAN, nên chỉ có chế độ giả lập.
import * as db from './db.js';
import { uid } from './util.js';
import { readZip, validateBundle, cmpVersion } from './bundle.js';

async function api(path, opt = {}) {
  const r = await fetch('api/' + path, { cache: 'no-store', ...opt });
  const isJson = (r.headers.get('content-type') || '').includes('application/json');
  if (!r.ok) throw Object.assign(new Error((isJson && (await r.json()).error) || `Hub trả lỗi ${r.status}`), { status: r.status });
  return r;
}
export async function findHub() {
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 3000);
    const r = await api('hub', { signal: c.signal });
    clearTimeout(t);
    if (!(r.headers.get('content-type') || '').includes('application/json')) return null;
    const j = await r.json();
    return j.name === 'ban-sang-hub' ? j : null;
  } catch { return null; }
}

/** Gửi hàng đợi. Chỉ xóa khỏi hàng đợi sau khi Hub xác nhận đã lưu. */
async function push() {
  const q = await db.all('queue');
  if (!q.length) return 0;
  const body = { sessions: [], attempts: [], tombstones: [] };
  for (const i of q) { const r = await db.get(i.store, i.id); if (r) body[i.store].push(r); }
  await api('results', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  await db.dequeue(q.map((i) => i.key));
  return q.length;
}
async function pullLessons() {
  const list = await (await api('lessons')).json();
  const got = [], failed = [];
  for (const l of list) {
    const mine = await db.get('lessons', l.bundle_id);
    if (mine && cmpVersion(mine.bundle_version, l.bundle_version) >= 0) continue;
    try {
      const buf = await (await api('lessons/' + encodeURIComponent(l.bundle_id))).arrayBuffer();
      await db.saveLesson(await validateBundle(await readZip(buf, buf.byteLength)), 'LAN');
      got.push(l.bundle_id);
    } catch (e) { failed.push(`${l.bundle_id}: ${e.message}`); }
  }
  return { got, failed };
}
export async function sync(code = '') {
  const sent = await push();
  const { got, failed } = await pullLessons();
  let merged = null;
  if (code) merged = await db.mergeResults(await (await api('results', { headers: { 'x-hub-code': code } })).json());
  else await db.mergeResults({ tombstones: await (await api('tombstones')).json() });
  return { sent, got, failed, merged };
}
/** Gửi kết quả trong nền, im lặng nếu không có Hub. */
export async function quietPush() { try { if (await findHub()) await push(); } catch { /* giữ trong hàng đợi, lần sau gửi lại */ } }
export const publish = (id, version, blob, code) => api(`lessons/${encodeURIComponent(id)}?v=${version}`, { method: 'POST', headers: { 'x-hub-code': code, 'content-type': 'application/zip' }, body: blob });

/** Dữ liệu GIẢ LẬP để demo: gắn cờ demo, không gửi đi, không xuất ra file, xóa được bằng một nút. */
export async function simulate(lessons, onStep) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await db.eraseDemo();
  const plan = { 'Máy 02': [['HS-02', '111'], ['HS-03', '010'], ['HS-05', '110']], 'Máy 03': [['HS-07', '000'], ['HS-08', '101'], ['HS-09', '110']], 'Máy 04': [['HS-10', '111'], ['HS-11', '01'], ['HS-12', '110']] };
  const now = Date.now();
  for (const [device, rows] of Object.entries(plan)) {
    onStep(`${device}: đang nhận kết quả…`);
    await wait(700);
    for (const lesson of lessons) for (const [student, pattern] of rows) {
      // Mẫu 3 kí tự lặp cho đủ số câu của bài; mẫu ngắn hơn là em học dở.
      const done = pattern.length >= 3, marks = done ? lesson.questions.map((_, i) => pattern[i % 3]).join('') : pattern;
      const session = 'demo-' + uid();
      await db.record('sessions', { id: session, student, bundle_id: lesson.bundle_id, ts: now, duration_ms: 520000 + pattern.length * 30000 + parseInt(student.slice(3), 10) * 9000, completed: done, device, demo: true });
      for (let i = 0; i < lesson.questions.length && i < marks.length; i++) {
        const q = lesson.questions[i], ok = marks[i] === '1';
        const wrong = q.options.find((o) => o.id !== q.correct).id;
        await db.record('attempts', { id: 'demo-' + uid(), session, student, bundle_id: lesson.bundle_id, question: q.id, choice: ok ? q.correct : wrong, correct: ok, try: 1, ts: now, device, demo: true });
      }
    }
    onStep(`${device}: đã nhận ${rows.length} em`);
    await wait(300);
  }
}
