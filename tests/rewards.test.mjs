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
test('đúng 3 câu liền được 1 điểm', () => { assert.deepEqual(R(run('A', '11100')), [1, 1]); assert.deepEqual(R(run('A', '11011')), [1, 0]); assert.deepEqual(R(run('A', '01110')), [1, 1]); });
test('6 câu đúng liền được 2 điểm', () => assert.deepEqual(R(run('A', '111111')), [1, 2]));
test('chưa xong bài vẫn có điểm, chưa có sao', () => assert.deepEqual(R(run('A', '111', { completed: false })), [0, 1]));
test('học lại không cộng dồn, lấy lượt nhiều điểm nhất', () => assert.deepEqual(R(run('A', '11011'), run('A', '11111'), run('A', '11111')), [1, 1]));
test('đủ 5 điểm đổi 1 sao, điểm đếm lại', () => { const five = ['A', 'B', 'C', 'D', 'E'].map((b) => run(b, '11111')); assert.deepEqual(R(...five), [6, 0]); assert.deepEqual(R(...five, run('F', '111111')), [7, 2]); });
test('học dở hôm trước, hôm sau học tiếp vẫn giữ chuỗi', () => assert.deepEqual(R(run('A', '011..', { completed: false }), run('A', '...10')), [1, 1]));
test('không tính thẻ khác, dữ liệu giả lập', () => assert.deepEqual(R(run('B', '11111', { student: 'HS-02' }), run('C', '11111', { demo: true })), [0, 0]));
test('sổ ghi sao và điểm từng lượt, cộng lại bằng tổng', () => {
  const r = [run('A', '11111'), run('A', '11111'), run('B', '111111'), run('C', '11111'), run('D', '11100', { completed: false }), run('D', '...11')];
  const w = reckon('HS-01', r.map((x) => x.s), r.flatMap((x) => x.a)), log = r.map((x) => w.log.get(x.s.id));
  assert.deepEqual(log.map((x) => [x.stars, x.points]), [[1, 1], [0, 0], [1, 2], [1, 1], [1, 1], [1, 0]]);
  assert.equal(log.reduce((n, x) => n + x.stars, 0), w.stars); assert.equal(log.reduce((n, x) => n + x.points, 0), w.total);
});
