// Đọc, kiểm tra và đóng gói bài học (.zip). Phần kiểm tra không đụng DOM nên chạy được cả trong Node để test.
import { sha256 } from './util.js';

export const LIMITS = { warnBytes: 2 * 1024 * 1024, maxZip: 25 * 1024 * 1024, maxTotal: 60 * 1024 * 1024, maxFiles: 300 };
export const ERRORS = {
  E01: 'Thiếu manifest.json',
  E02: 'Sai mã sha256, tệp có thể đã hỏng khi chép',
  E03: 'Thiếu tệp trong gói',
  E04: 'Sai cấu trúc dữ liệu (schema)',
  E05: 'Gói quá lớn',
  E06: 'Phiên bản thấp hơn bài đang có',
  E07: 'Không đọc được file ZIP',
};
export class BundleError extends Error {
  constructor(code, detail = '') { super(`${code}: ${ERRORS[code]}${detail ? ` (${detail})` : ''}`); this.code = code; this.detail = detail; }
}

const TYPES = { json: 'application/json', mp3: 'audio/mpeg', opus: 'audio/ogg; codecs=opus', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', pdf: 'application/pdf' };
const mime = (p) => TYPES[p.split('.').pop().toLowerCase()] || 'application/octet-stream';
const td = new TextDecoder();
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const safePath = (p) => isStr(p) && !p.startsWith('/') && !p.includes('\\') && !p.split('/').includes('..');

export function cmpVersion(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
function parse(bytes, name) {
  try { return JSON.parse(td.decode(bytes).replace(/^\uFEFF/, '')); } catch { throw new BundleError('E04', `${name} không phải JSON hợp lệ`); }
}
function need(cond, detail) { if (!cond) throw new BundleError('E04', detail); }

function checkManifest(m) {
  need(m && typeof m === 'object', 'manifest.json rỗng');
  need(m.schema_version === '1.0', 'schema_version phải là "1.0"');
  need(/^[A-Za-z0-9][A-Za-z0-9_-]{2,40}$/.test(m.bundle_id), 'bundle_id');
  need(/^\d+\.\d+\.\d+$/.test(m.bundle_version), 'bundle_version phải có dạng 1.0.0');
  need(isStr(m.title), 'title');
  need(Array.isArray(m.files) && m.files.length > 0, 'files');
  m.files.forEach((f, i) => need(safePath(f?.path) && /^[0-9a-f]{64}$/i.test(f.sha256), `files[${i}] cần path và sha256`));
  need(m.qa && typeof m.qa.reviewed_by_teacher === 'boolean' && typeof m.qa.reviewed_by_native_speaker === 'boolean', 'qa.reviewed_by_teacher, qa.reviewed_by_native_speaker');
}
function checkLesson(l, m, listed) {
  need(l && l.bundle_id === m.bundle_id, 'bundle_id của lesson.json khác manifest.json');
  need(isStr(l.title), 'lesson.title');
  need(l.subject_id === undefined || isStr(l.subject_id), 'subject_id');
  need(Array.isArray(l.vocabulary) && l.vocabulary.length > 0, 'vocabulary');
  need(Array.isArray(l.questions) && l.questions.length > 0, 'questions');
  const ref = (p, where) => { if (!p) return; need(safePath(p), where); if (!listed.has(p)) throw new BundleError('E03', `${p}, dùng ở ${where}`); };
  const ids = new Set();
  l.vocabulary.forEach((v, i) => {
    const w = `vocabulary[${i}]`;
    need(isStr(v?.id) && isStr(v.word) && isStr(v.meaning), `${w} cần id, word, meaning`);
    need(!ids.has('v' + v.id), `${w} trùng id`); ids.add('v' + v.id);
    ref(v.image, w); ref(v.audio, w); ref(v.audio_slow, w); ref(v.audio_tron, w); ref(v.audio_example, w); ref(v.ethnic_audio, w);
  });
  l.questions.forEach((q, i) => {
    const w = `questions[${i}]`;
    need(isStr(q?.id) && isStr(q.prompt), `${w} cần id, prompt`);
    need(!ids.has('q' + q.id), `${w} trùng id`); ids.add('q' + q.id);
    need(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= (l.kind === 'game' ? 12 : 4), `${w} cần 2–4 lựa chọn`);
    q.options.forEach((o) => { need(isStr(o?.id) && isStr(o.text), `${w}.options`); ref(o.image, w); });
    need(new Set(q.options.map((o) => o.id)).size === q.options.length, `${w}.options trùng id`);
    need(q.options.some((o) => o.id === q.correct), `${w}.correct không khớp lựa chọn nào`);
    q.options.filter((o) => o.id !== q.correct).forEach((o) => need(isStr(q.explain_wrong?.[o.id]), `${w}.explain_wrong thiếu lời giải thích cho "${o.id}"`));
    ref(q.image, w); ref(q.audio, w); ref(q.audio_right, w); Object.values(q.explain_audio || {}).forEach((p) => ref(p, w));
  });
  ref(l.pdf_fallback, 'pdf_fallback');
}

/**
 * entries: Map<đường dẫn, Uint8Array>. Ném BundleError nếu hỏng; chưa ghi gì vào máy.
 * Trả về { manifest, lesson, files, warnings }.
 */
export async function validateBundle(entries) {
  if (!entries.has('manifest.json')) throw new BundleError('E01');
  const manifest = parse(entries.get('manifest.json'), 'manifest.json');
  checkManifest(manifest);
  const files = new Map();
  for (const f of manifest.files) {
    const bytes = entries.get(f.path);
    if (!bytes) throw new BundleError('E03', f.path);
    if ((await sha256(bytes)) !== f.sha256.toLowerCase()) throw new BundleError('E02', f.path);
    files.set(f.path, { bytes, type: mime(f.path) });
  }
  if (!entries.has('lesson.json') || !files.has('lesson.json')) throw new BundleError('E03', 'lesson.json');
  const lesson = parse(entries.get('lesson.json'), 'lesson.json');
  checkLesson(lesson, manifest, new Set(files.keys()));
  const warnings = [];
  const total = [...files.values()].reduce((n, f) => n + f.bytes.length, 0);
  if (total > LIMITS.warnBytes) warnings.push(`E05: gói ${(total / 1048576).toFixed(1)} MB, vượt mục tiêu 2 MB.`);
  if (!manifest.qa.reviewed_by_teacher) warnings.push('Bài chưa được giáo viên tiểu học duyệt.');
  return { manifest, lesson, files, warnings };
}

let zipLib;
export function loadZip() {
  if (globalThis.JSZip) return Promise.resolve(globalThis.JSZip);
  zipLib ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'js/vendor/jszip.min.js';
    s.onload = () => res(globalThis.JSZip);
    s.onerror = () => { zipLib = null; rej(new Error('Không tải được bộ giải nén')); };
    document.head.append(s);
  });
  return zipLib;
}

/** Giải nén ZIP thành entries. Chấp nhận gói có một thư mục bọc ngoài (TV12-GD-01/...). */
export async function readZip(data, size) {
  if (size > LIMITS.maxZip) throw new BundleError('E05', 'tối đa 25 MB');
  const JSZip = await loadZip();
  let zip;
  try { zip = await JSZip.loadAsync(data); } catch { throw new BundleError('E07'); }
  const list = Object.values(zip.files).filter((f) => !f.dir && !/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)/.test(f.name));
  if (list.length > LIMITS.maxFiles) throw new BundleError('E05', 'quá nhiều tệp');
  const declared = list.reduce((n, f) => n + (f._data?.uncompressedSize || 0), 0);
  if (declared > LIMITS.maxTotal) throw new BundleError('E05', 'dung lượng sau giải nén quá lớn');
  const tops = new Set(list.map((f) => f.name.split('/')[0]));
  const strip = tops.size === 1 && list.every((f) => f.name.includes('/')) ? [...tops][0].length + 1 : 0;
  const entries = new Map();
  for (const f of list) {
    try { entries.set(f.name.slice(strip), await f.async('uint8array')); } catch { throw new BundleError('E07', f.name); }
  }
  return entries;
}

/** Đóng gói lại từ dữ liệu trong máy: getFile(path) trả về Blob/Uint8Array. */
export async function writeZip(manifest, getFile) {
  const JSZip = await loadZip();
  const zip = new JSZip(), root = zip.folder(manifest.bundle_id);
  root.file('manifest.json', JSON.stringify(manifest, null, 2));
  for (const f of manifest.files) root.file(f.path, await getFile(f.path));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/zip' });
}
