// Lớp IndexedDB. Mỗi bản ghi học tập đều gắn mã HS-XX nên dùng chung máy không lẫn tiến độ.
import { uid, isStudentCode } from './util.js';

const NAME = 'ban-sang', VERSION = 1;
let dbp;

export function open() {
  dbp ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('lessons', { keyPath: 'bundle_id' });
      db.createObjectStore('files');                                  // khóa: "<bundle_id>/<đường dẫn>"
      for (const n of ['sessions', 'attempts']) db.createObjectStore(n, { keyPath: 'id' }).createIndex('student', 'student');
      db.createObjectStore('progress');                               // khóa: "<HS-XX>|<bundle_id>"
      db.createObjectStore('queue', { keyPath: 'key' });              // hàng đợi gửi lên Local Hub
      db.createObjectStore('tombstones', { keyPath: 'student' });     // dấu "đã xóa" để dữ liệu cũ không quay lại
      db.createObjectStore('meta');
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); resolve(r.result); };
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('Hãy đóng các tab Bản Sáng khác rồi mở lại.'));
  });
  return dbp;
}

/** Chạy fn(stores) trong một giao dịch: hoặc lưu hết, hoặc không lưu gì. */
async function tx(names, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(names, mode);
    const s = Object.fromEntries(names.map((n) => [n, t.objectStore(n)]));
    const out = fn(s, t);
    t.oncomplete = () => resolve(out && 'result' in Object(out) ? out.result : out);
    t.onerror = t.onabort = () => reject(t.error || new Error('Giao dịch bị hủy'));
  });
}
export const get = (store, key) => tx([store], 'readonly', (s) => s[store].get(key));
export const all = (store) => tx([store], 'readonly', (s) => s[store].getAll());
export const put = (store, val, key) => tx([store], 'readwrite', (s) => { s[store].put(val, key); });
export const meta = (k) => get('meta', k);
export const setMeta = (k, v) => put('meta', v, k);

export async function deviceId() {
  let d = await meta('device');
  if (!d) { d = 'may-' + uid().slice(-6); await setMeta('device', d); }
  return d;
}

/* ---------- Bài học ---------- */
/** Ghi bài và mọi tệp trong MỘT giao dịch: lỗi giữa chừng thì bài cũ còn nguyên. */
export function saveLesson({ manifest, lesson, files }, source) {
  const id = manifest.bundle_id;
  return tx(['lessons', 'files'], 'readwrite', (s) => {
    s.files.delete(IDBKeyRange.bound(id + '/', id + '/\uffff'));
    for (const [path, { bytes, type }] of files) s.files.put(new Blob([bytes], { type }), `${id}/${path}`);
    s.lessons.put({ bundle_id: id, bundle_version: manifest.bundle_version, manifest, lesson, source, imported_at: Date.now() });
  });
}
export const lessonFile = (id, path) => get('files', `${id}/${path}`);
export function deleteLesson(id) {
  return tx(['lessons', 'files'], 'readwrite', (s) => { s.lessons.delete(id); s.files.delete(IDBKeyRange.bound(id + '/', id + '/\uffff')); });
}

/* ---------- Tiến độ và kết quả ---------- */
const pkey = (student, bundle) => `${student}|${bundle}`;
export const getProgress = (student, bundle) => get('progress', pkey(student, bundle));
export const setProgress = (student, bundle, v) => put('progress', { ...v, student, bundle_id: bundle }, pkey(student, bundle));
export const clearProgress = (student, bundle) => tx(['progress'], 'readwrite', (s) => { s.progress.delete(pkey(student, bundle)); });

/** Lưu kết quả và đưa vào hàng đợi đồng bộ trong cùng giao dịch. */
export function record(store, rec) {
  return tx([store, 'queue'], 'readwrite', (s) => {
    s[store].put(rec);
    if (!rec.demo) s.queue.put({ key: `${store}:${rec.id}`, store, id: rec.id });
  });
}

/** Xóa sạch dữ liệu của một mã HS (quyền rút đồng thuận). */
export function eraseStudent(student, at = Date.now(), enqueue = true) {
  return tx(['sessions', 'attempts', 'progress', 'queue', 'tombstones'], 'readwrite', (s) => {
    for (const n of ['sessions', 'attempts']) {
      s[n].index('student').openCursor(IDBKeyRange.only(student)).onsuccess = (e) => {
        const c = e.target.result;
        if (!c) return;
        if (c.value.ts <= at) { s.queue.delete(`${n}:${c.value.id}`); c.delete(); }
        c.continue();
      };
    }
    s.progress.delete(IDBKeyRange.bound(student + '|', student + '|\uffff'));
    s.tombstones.put({ student, at });
    if (enqueue) s.queue.put({ key: `tombstones:${student}`, store: 'tombstones', id: student });
  });
}
export function eraseDemo() {
  return tx(['sessions', 'attempts'], 'readwrite', (s) => {
    for (const n of ['sessions', 'attempts']) s[n].openCursor().onsuccess = (e) => {
      const c = e.target.result;
      if (c) { if (c.value.demo) c.delete(); c.continue(); }
    };
  });
}
export const dequeue = (keys) => tx(['queue'], 'readwrite', (s) => { keys.forEach((k) => s.queue.delete(k)); });

/* ---------- Kiểm tra và gộp dữ liệu từ file JSON hoặc Local Hub ---------- */
const str = (v, max = 80) => typeof v === 'string' && v.length > 0 && v.length <= max;
const num = (v) => Number.isFinite(v) && v >= 0;
export function cleanSession(r) {
  if (!r || !str(r.id) || !isStudentCode(r.student) || !str(r.bundle_id) || !num(r.ts) || !num(r.duration_ms) || typeof r.completed !== 'boolean') return null;
  return { id: r.id, student: r.student, bundle_id: r.bundle_id, ts: r.ts, duration_ms: r.duration_ms, completed: r.completed, device: str(r.device) ? r.device : '' };
}
export function cleanAttempt(r) {
  if (!r || !str(r.id) || !str(r.session) || !isStudentCode(r.student) || !str(r.bundle_id) || !str(r.question) || !str(r.choice) || typeof r.correct !== 'boolean' || !(r.try >= 1) || !num(r.ts)) return null;
  return { id: r.id, session: r.session, student: r.student, bundle_id: r.bundle_id, question: r.question, choice: r.choice, correct: r.correct, try: r.try, ts: r.ts, device: str(r.device) ? r.device : '' };
}
export async function mergeResults(data) {
  const tombs = new Map((await all('tombstones')).map((t) => [t.student, t.at]));
  for (const t of data.tombstones || []) {
    if (!isStudentCode(t?.student) || !num(t.at) || (tombs.get(t.student) ?? -1) >= t.at) continue;
    await eraseStudent(t.student, t.at, false);
    tombs.set(t.student, t.at);
  }
  const alive = (r) => r && !(tombs.get(r.student) >= r.ts);
  const sessions = (data.sessions || []).map(cleanSession).filter(alive);
  const attempts = (data.attempts || []).map(cleanAttempt).filter(alive);
  await tx(['sessions', 'attempts'], 'readwrite', (s) => {
    sessions.forEach((r) => s.sessions.put(r));
    attempts.forEach((r) => s.attempts.put(r));
  });
  const given = (data.sessions || []).length + (data.attempts || []).length;
  return { sessions: sessions.length, attempts: attempts.length, skipped: given - sessions.length - attempts.length };
}
export async function exportResults() {
  const real = (r) => !r.demo;
  return {
    format: 'ban-sang-backup', version: 1, exported_at: new Date().toISOString(), device: await deviceId(),
    sessions: (await all('sessions')).filter(real), attempts: (await all('attempts')).filter(real), tombstones: await all('tombstones'),
  };
}
