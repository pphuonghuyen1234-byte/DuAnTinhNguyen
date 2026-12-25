import test from 'node:test';
import assert from 'node:assert/strict';
import { classStats, studentStats, weekOf } from '../public/js/insight.js';
const L = { bundle_id: 'A', title: 'Bài A', subject: 'Tiếng Việt', questions: [1, 2, 3, 4, 5].map((n) => ({ id: 'q' + n, correct: 'a', options: [{ id: 'a', text: 'd' }, { id: 'b', text: 'đ' }] })) };
const DAY = 86400000, now = new Date(2026, 11, 25, 10).getTime();
let n = 0;
function run(student, marks, ago, completed = true, demo) {
  const id = 's' + ++n, ts = now - ago * DAY;
  return { s: { id, student, bundle_id: 'A', ts, duration_ms: 300000, completed, demo }, a: [...marks].flatMap((m, i) => (m === '1' ? [['a', true, 1]] : [['b', false, 1], ['a', true, 2]]).map(([choice, correct, t]) => ({ session: id, student, bundle_id: 'A', question: 'q' + (i + 1), choice, correct, try: t, ts: ts + i, demo }))) };
}
const all = (...r) => [r.map((x) => x.s), r.flatMap((x) => x.a)];
test('tuần bắt đầu từ thứ Hai', () => assert.equal(new Date(weekOf(now)).getDay(), 1));
test('tỉ lệ tính theo lần chọn đầu, bỏ dữ liệu giả lập', () => { const [s, a] = all(run('X', '11001', 1), run('X', '00000', 1, true, true)); const c = classStats(['X'], s, a, [L], now); assert.equal(c.rate, 60); assert.equal(c.answers, 5); assert.equal(c.active, 1); assert.equal(c.ended, 1); });
test('tuần không ai học là null, không phải 0%', () => { const [s, a] = all(run('X', '11111', 0)); const w = classStats(['X'], s, a, [L], now).weeks; assert.equal(w.length, 6); assert.equal(w[5].rate, 100); assert.equal(w[0].rate, null); });
test('học lại: so lượt đầu với lượt gần nhất, chỉ em xong từ 2 lượt', () => { const [s, a] = all(run('X', '10000', 9), run('X', '11110', 2), run('Y', '11111', 2), run('X', '11111', 1, false)); assert.deepEqual(classStats(['X', 'Y'], s, a, [L], now).relearn, [{ title: 'Bài A', group: '', kids: 1, first: 20, last: 80 }]); });
test('hay nhầm gộp theo cặp', () => { const [s, a] = all(run('X', '00111', 1)); assert.deepEqual(studentStats('X', s, a, [L], now).mixups, [{ right: 'd', wrong: 'đ', n: 2 }]); });
test('cần giúp: đúng ngay dưới một nửa trong 14 ngày; dở bài từ 2 lượt', () => { let [s, a] = all(run('X', '00011', 1)); assert.equal(studentStats('X', s, a, [L], now).help, 'low'); [s, a] = all(run('X', '00011', 20)); assert.equal(studentStats('X', s, a, [L], now).help, ''); [s, a] = all(run('X', '1', 3, false), run('X', '1', 2, false)); assert.equal(studentStats('X', s, a, [L], now).help, 'stuck'); });
test('lớp trống không lỗi', () => { const c = classStats([], [], [], [L], now); assert.equal(c.rate, null); assert.equal(c.total, 0); assert.equal(c.avgMs, null); });
