import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { sha256js } from '../public/js/util.js';
const mod = { exports: {} };
new Function('module', 'exports', await readFile(new URL('../public/js/vendor/jszip.min.js', import.meta.url), 'utf8'))(mod, mod.exports);
globalThis.JSZip = mod.exports;
const { validateBundle, readZip, writeZip, cmpVersion } = await import('../public/js/bundle.js');

const dir = new URL('../public/sample-lessons/TV12-GD-01/', import.meta.url);
async function sample() {
  const e = new Map([['manifest.json', new Uint8Array(await readFile(new URL('manifest.json', dir)))]]);
  for (const f of JSON.parse(new TextDecoder().decode(e.get('manifest.json'))).files) e.set(f.path, new Uint8Array(await readFile(new URL(f.path, dir))));
  return e;
}
const enc = (o) => new TextEncoder().encode(JSON.stringify(o));
const dec = (b) => JSON.parse(new TextDecoder().decode(b));
const sha = (b) => createHash('sha256').update(b).digest('hex');
/** Sửa lesson.json rồi cập nhật sha để lỗi rơi đúng vào bước kiểm tra schema. */
function editLesson(e, fn) {
  const l = dec(e.get('lesson.json')); fn(l); e.set('lesson.json', enc(l));
  const m = dec(e.get('manifest.json')); m.files.find((f) => f.path === 'lesson.json').sha256 = sha(e.get('lesson.json')); e.set('manifest.json', enc(m));
}
const rejects = (e, code) => assert.rejects(validateBundle(e), (x) => { assert.equal(x.code, code, x.message); return true; });

test('sha256 thuần JS khớp với Node ở mọi độ dài biên', () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000, 70001]) { const b = new Uint8Array(randomBytes(n)); assert.equal(sha256js(b), sha(b), `n=${n}`); }
});
test('bài mẫu hợp lệ', async () => {
  const b = await validateBundle(await sample());
  assert.equal(b.lesson.vocabulary.length, 6); assert.equal(b.lesson.questions.length, 5);
  assert.ok(b.lesson.vocabulary.every((v) => v.ethnic_meaning === '' && v.ethnic_audio === ''));
});
test('E01 thiếu manifest', async () => { const e = await sample(); e.delete('manifest.json'); await rejects(e, 'E01'); });
test('E02 sai sha256', async () => { const e = await sample(); const a = e.get('audio/bo.mp3').slice(); a[50] ^= 1; e.set('audio/bo.mp3', a); await rejects(e, 'E02'); });
test('E03 thiếu file', async () => { const e = await sample(); e.delete('images/me.webp'); await rejects(e, 'E03'); });
test('E03 bài dùng tệp không có trong manifest', async () => { const e = await sample(); editLesson(e, (l) => { l.vocabulary[0].audio = 'audio/la.mp3'; }); await rejects(e, 'E03'); });
test('E04 thiếu lời giải thích cho đáp án sai', async () => { const e = await sample(); editLesson(e, (l) => { delete l.questions[0].explain_wrong.a; }); await rejects(e, 'E04'); });
test('E04 đáp án đúng không tồn tại', async () => { const e = await sample(); editLesson(e, (l) => { l.questions[0].correct = 'z'; }); await rejects(e, 'E04'); });
test('E04 JSON hỏng', async () => { const e = await sample(); e.set('manifest.json', new TextEncoder().encode('{')); await rejects(e, 'E04'); });
test('đóng ZIP rồi mở lại được, có thư mục bọc ngoài', async () => {
  const e = await sample(), blob = await writeZip(dec(e.get('manifest.json')), (p) => e.get(p)), buf = await blob.arrayBuffer();
  assert.ok(buf.byteLength < 2 * 1024 * 1024);
  await validateBundle(await readZip(buf, buf.byteLength));
});
test('E07 không phải ZIP', async () => { await assert.rejects(readZip(new Uint8Array([1, 2, 3]), 3), (x) => x.code === 'E07'); });
test('so sánh phiên bản theo số', () => { assert.ok(cmpVersion('1.10.0', '1.9.0') > 0); assert.equal(cmpVersion('1.0.0', '1.0.0'), 0); });
test('mọi bài mẫu hợp lệ, đủ bốn môn và Vui khám phá', async () => {
  const root = new URL('../public/sample-lessons/', import.meta.url), subjects = new Set();
  for (const { id } of JSON.parse(await readFile(new URL('index.json', root), 'utf8'))) {
    const d = new URL(id + '/', root), raw = new Uint8Array(await readFile(new URL('manifest.json', d))), e = new Map([['manifest.json', raw]]);
    for (const f of dec(raw).files) e.set(f.path, new Uint8Array(await readFile(new URL(f.path, d))));
    const b = await validateBundle(e);
    subjects.add(b.lesson.subject_id);
    assert.ok(!b.warnings.some((w) => w.startsWith('E05')), id);
  }
  assert.deepEqual([...subjects].sort(), ['ky-nang-song', 'tieng-anh', 'tieng-viet', 'toan', 'vui-kham-pha']);
});
