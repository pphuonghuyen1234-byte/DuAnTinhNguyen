import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ANIMALS, GUEST, DUNG, MUC, nextAnimal } from '../public/js/animals.js';
const lop = (n, seed = 0) => { const u = []; for (let k = 0; k < n; k++) u.push(nextAnimal(u, (k * 37 + seed) % DUNG.length)); return u; };
test('12 thẻ đầu giữ nguyên chỗ, vì em đã lưu số thứ tự', () => assert.deepEqual(GUEST.map((a) => a.name), ['Gấu Nâu', 'Chim Sẻ', 'Sóc Nhỏ', 'Thỏ Trắng', 'Hươu Con', 'Voi Con', 'Nhím Nhỏ', 'Hổ Con', 'Cáo Nhỏ', 'Rùa Con', 'Cú Nhỏ', 'Khỉ Con']));
test('có đủ 90 con, đủ hình, tên không trùng', () => {
  assert.equal(ANIMALS.length, 90); assert.equal(new Set(ANIMALS.map((a) => a.name)).size, 90);
  for (const a of ANIMALS) { const src = a.svg.match(/src="([^"]+)"/)[1]; assert.ok(existsSync(new URL('../public/' + src, import.meta.url)), src); assert.ok(MUC[a.muc] && a.loai); }
});
test('lớp 45 em: không trùng hình, không trùng loài', () => { for (let s = 0; s < 40; s++) { const u = lop(45, s); assert.equal(new Set(u).size, 45); assert.equal(new Set(u.map((i) => ANIMALS[i].loai)).size, 45); } });
test('lớp đông hơn thì vẫn không trùng hình cho tới khi hết bộ', () => { const u = lop(DUNG.length); assert.equal(new Set(u).size, DUNG.length); assert.equal(lop(DUNG.length + 5).length, DUNG.length + 5); });
test('chia đều bốn mục', () => { const c = [0, 0, 0, 0]; lop(24, 3).forEach((i) => c[ANIMALS[i].muc]++); assert.ok(Math.max(...c) - Math.min(...c) <= 1, c.join()); });
test('không tự gán con vật chỉ để trong kho', () => { for (const i of lop(120)) assert.ok(!ANIMALS[i].kho); });
test('đổi con vật thì ra con khác, chưa bạn nào dùng', () => { const u = lop(30), ban = u.slice(1), moi = nextAnimal(ban, DUNG.indexOf(u[0]) + 1, u[0]); assert.notEqual(moi, u[0]); assert.ok(!ban.includes(moi)); });
