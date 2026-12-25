import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { clean } from '../public/js/roster.js';
import { ANIMALS, GUEST, DUNG, MUC, nextAnimal } from '../public/js/animals.js';
const lop = (n, seed = 0) => { const u = []; for (let k = 0; k < n; k++) u.push(nextAnimal(u, (k * 37 + seed) % DUNG.length)); return u; };
test('12 thẻ đầu giữ nguyên chỗ, vì em đã lưu số thứ tự', () => assert.deepEqual(GUEST.map((a) => a.name), ['Gấu Nâu', 'Chim Sẻ', 'Sóc Nhỏ', 'Thỏ Trắng', 'Hươu Con', 'Voi Con', 'Nhím Nhỏ', 'Hổ Con', 'Cáo Nhỏ', 'Rùa Con', 'Cú Nhỏ', 'Khỉ Con']));
const RIENG = ANIMALS.filter((a) => a.gop === undefined);
test('64 con khác nhau, đủ hình, tên không trùng; 26 chỗ đã gộp vẫn giữ số thứ tự', () => {
  assert.equal(ANIMALS.length, 90); assert.equal(RIENG.length, 64); assert.equal(new Set(RIENG.map((a) => a.name)).size, 64); assert.equal(new Set(RIENG.map((a) => a.svg)).size, 64);
  for (const a of RIENG) { const src = a.svg.match(/src="([^"]+)"/)[1]; assert.ok(existsSync(new URL('../public/' + src, import.meta.url)), src); assert.ok(MUC[a.muc] && a.loai); }
  for (const a of ANIMALS) if (a.gop !== undefined) assert.equal(ANIMALS[a.gop].gop, undefined);
});
test('em đang giữ con đã gộp thì được đổi, cả lớp vẫn không trùng', () => {
  const id = (n) => 'HS-0000000' + n, d = clean({ classes: [{ id: 'AAAAAAAA', name: 'Lớp 1A' }], students: [11, 58, 70, 36].map((avatar, n) => ({ id: id(n + 1), name: 'Em ' + n, class: 'AAAAAAAA', avatar })) });
  const v = d.students.map((s) => s.avatar); assert.equal(v[0], 11); assert.equal(new Set(v).size, 4); for (const i of v) assert.equal(ANIMALS[i].gop, undefined);
});
test('lớp 45 em: không trùng hình, không trùng loài', () => { for (let s = 0; s < 40; s++) { const u = lop(45, s); assert.equal(new Set(u).size, 45); assert.equal(new Set(u.map((i) => ANIMALS[i].loai)).size, 45); } });
test('lớp đông hơn thì vẫn không trùng hình cho tới khi hết bộ', () => { const u = lop(DUNG.length); assert.equal(new Set(u).size, DUNG.length); assert.equal(lop(DUNG.length + 5).length, DUNG.length + 5); });
test('chia đều bốn mục', () => { const c = [0, 0, 0, 0]; lop(24, 3).forEach((i) => c[ANIMALS[i].muc]++); assert.ok(Math.max(...c) - Math.min(...c) <= 1, c.join()); });
test('không tự gán con vật chỉ để trong kho', () => { for (const i of lop(120)) assert.ok(!ANIMALS[i].kho); });
test('đổi con vật thì ra con khác, chưa bạn nào dùng', () => { const u = lop(30), ban = u.slice(1), moi = nextAnimal(ban, DUNG.indexOf(u[0]) + 1, u[0]); assert.notEqual(moi, u[0]); assert.ok(!ban.includes(moi)); });
test('ba bài con vật: đủ hình, đủ tiếng, không trùng tên', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const id of ['VK-CV-02', 'VK-CV-03', 'VK-CV-04']) {
    const d = new URL(`../public/sample-lessons/${id}/`, import.meta.url), L = JSON.parse(await readFile(new URL('lesson.json', d), 'utf8'));
    assert.equal(new Set(L.vocabulary.map((v) => v.word)).size, L.vocabulary.length); assert.equal(L.questions.length, L.vocabulary.length);
    for (const v of L.vocabulary) for (const f of [v.image, v.audio]) assert.ok(existsSync(new URL(f, d)), f);
    for (const q of L.questions) { assert.ok(existsSync(new URL(q.audio, d))); assert.ok(q.prompt.toLowerCase().startsWith(L.vocabulary.find((v) => v.id === q.correct).word)); }
  }
});
test('không viết style thẳng trong HTML: web thật có CSP sẽ chặn', async () => {
  const { readdir, readFile } = await import('node:fs/promises'), d = new URL('../public/js/', import.meta.url);
  for (const f of (await readdir(d)).filter((x) => x.endsWith('.js'))) assert.ok(!/<[^>\n]*\sstyle="/.test(await readFile(new URL(f, d), 'utf8')), f);
});
