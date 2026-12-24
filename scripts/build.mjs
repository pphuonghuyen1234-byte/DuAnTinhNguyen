// 1) Tính size + sha256 cho mọi bài trong public/sample-lessons, ghi manifest.json.
// 2) Ghi danh sách tệp cần cache và mã phiên bản vào public/sw.js.
// Không cần cài thư viện. Chạy: npm run build
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PUB = fileURLToPath(new URL('../public/', import.meta.url));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const posix = (p) => p.split(sep).join('/');
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) out.push(...(e.isDirectory() ? await walk(join(dir, e.name)) : [join(dir, e.name)]));
  return out.sort();
}
const type = (p) => ({ json: 'lesson', mp3: 'audio', opus: 'audio', svg: 'image', webp: 'image', png: 'image', jpg: 'image', pdf: 'pdf' })[p.split('.').pop()] || 'other';

const ids = [];
for (const id of (await readdir(join(PUB, 'sample-lessons'))).sort()) {
  const dir = join(PUB, 'sample-lessons', id);
  if (!(await stat(dir)).isDirectory()) continue;
  const lesson = JSON.parse(await readFile(join(dir, 'lesson.json'), 'utf8'));
  const old = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8').catch(() => '{}'));
  const files = [];
  for (const f of await walk(dir)) {
    const path = posix(relative(dir, f));
    if (path === 'manifest.json' || path.split('/').some((x) => x.startsWith('.'))) continue;
    const b = await readFile(f);
    files.push({ path, type: type(path), size_bytes: b.length, sha256: sha(b) });
  }
  const m = {
    schema_version: '1.0', bundle_id: lesson.bundle_id, bundle_version: old.bundle_version || '1.0.0', created_at: old.created_at || new Date().toISOString().slice(0, 10),
    title: lesson.title, subject: lesson.subject, grade: lesson.grade, language: 'vi', estimated_minutes: lesson.estimated_minutes, files,
    qa: old.qa || { reviewed_by_teacher: false, reviewed_by_native_speaker: false, notes: 'Bản nháp, chưa duyệt chính thức. Giọng đọc là giọng máy, cần thu âm lại.' },
    license: old.license || { images: 'Hình vẽ của dự án Bản Sáng', audio: 'Giọng tổng hợp Supertonic 3 (Supertone Inc.), giọng nữ số 1' },
  };
  await writeFile(join(dir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
  ids.push({ id, version: m.bundle_version, subject: lesson.subject, order: lesson.order ?? 99 });
  console.log(`${id}: ${files.length} tệp, ${(files.reduce((n, f) => n + f.size_bytes, 0) / 1024).toFixed(0)} KB`);
}

// Thứ tự tải: bài đầu của mỗi môn trước, để em vào học được sớm; sau đó theo thứ tự bài.
ids.sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
const first = new Set(ids.filter((x, i) => ids.findIndex((y) => y.subject === x.subject) === i));
const index = [...first, ...ids.filter((x) => !first.has(x))].map(({ id, version }) => ({ id, version }));
await writeFile(join(PUB, 'sample-lessons/index.json'), JSON.stringify(index) + '\n');

const skip = new Set(['sw.js', 'index.html', '_headers', '_redirects', '404.html']);
const all = await walk(PUB), list = ['./'], h = createHash('sha256');
for (const f of all) {
  const p = posix(relative(PUB, f));
  if (p === 'sw.js' || p.split('/').some((x) => x.startsWith('.'))) continue;
  h.update(p).update(await readFile(f));
  // Bài học được lưu trong IndexedDB, không cache thêm lần nữa (trước đây phải tải hai lần).
  if (!skip.has(p) && !/^sample-lessons\/.+\//.test(p)) list.push(p);
}
const swf = join(PUB, 'sw.js'), sw = await readFile(swf, 'utf8');
const block = `/* BUILD:START (npm run build tự ghi lại phần này) */\nconst REV = '${h.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(list, null, 1)};\n/* BUILD:END */`;
await writeFile(swf, sw.replace(/\/\* BUILD:START[\s\S]*?BUILD:END \*\//, block));
console.log(`sw.js: ${list.length} tệp được cache`);
