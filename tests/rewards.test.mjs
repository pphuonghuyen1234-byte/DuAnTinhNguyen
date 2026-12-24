import test from 'node:test';
import assert from 'node:assert/strict';
import { reckon } from '../public/js/rewards.js';
let n = 0;
/** marks: '1' đúng ngay, '0' sai rồi mới đúng */
function run(bundle, marks, { completed = true, student = 'HS-01', demo } = {}) {
  const ts = ++n * 1000, id = 's' + n;
  return { s: { id, student, bundle_id: bundle, ts, completed, demo }, a: [...marks].flatMap((m, i) => m === '.' ? [] : m === '1' ? [{ session: id, student, question: 'q' + (i + 1), correct: true, try: 1, ts: ts + i, demo }] : [{ session: id, student, question: 'q' + (i + 1), correct: false, try: 1, ts: ts + i, demo }, { session: id, student, question: 'q' + (i + 1), correct: true, try: 2, ts: ts + i + .5, demo }]) };
}
const R = (...runs) => { const w = reckon('HS-01', runs.map((r) => r.s), runs.flatMap((r) => r.a)); return [w.stars, w.points]; };
test('xong bài được 1 sao, đúng ngay 5 câu thêm 1 điểm', () => { assert.deepEqual(R(run('A', '11111')), [1, 1]); assert.deepEqual(R(run('A', '11011')), [1, 0]); });
test('bài 6 câu, đúng ngay 5 câu là được điểm', () => assert.deepEqual(R(run('A', '110111')), [1, 1]));
test('học lại không cộng thêm sao, nhưng lấy được điểm còn thiếu', () => assert.deepEqual(R(run('A', '10111'), run('A', '11111'), run('A', '11111')), [1, 1]));
test('đủ 5 điểm đổi 1 sao, điểm đếm lại', () => { const five = ['A', 'B', 'C', 'D', 'E'].map((b) => run(b, '11111')); assert.deepEqual(R(...five), [6, 0]); assert.deepEqual(R(...five, run('F', '11111')), [7, 1]); });
test('học dở hôm trước, hôm sau học tiếp là một lượt', () => { assert.deepEqual(R(run('A', '111..', { completed: false }), run('A', '...11')), [1, 1]); assert.deepEqual(R(run('A', '110..', { completed: false }), run('A', '..111')), [1, 0]); });
test('không tính bài dở, thẻ khác, dữ liệu giả lập', () => assert.deepEqual(R(run('A', '11111', { completed: false }), run('B', '11111', { student: 'HS-02' }), run('C', '11111', { demo: true })), [0, 0]));
