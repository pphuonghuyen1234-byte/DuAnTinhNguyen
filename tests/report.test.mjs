import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../public/js/report.js';
const q = (id) => ({ id, prompt: id, options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], correct: 'a' });
const L = { bundle_id: 'X', questions: [q('q1'), q('q2'), q('q3')] };
const S = (id, student, ts, completed, duration_ms = 60000) => ({ id, student, ts, completed, duration_ms, bundle_id: 'X' });
const A = (session, student, question, correct, t = 1) => ({ session, student, question, correct, choice: correct ? 'a' : 'b', try: t, bundle_id: 'X' });

test('không có dữ liệu thì không chia cho 0', () => {
  const r = buildReport(L, [], []);
  assert.deepEqual([r.participants, r.completion, r.avgMs, r.top.length], [0, null, null, 0]);
});
test('chỉ tính lần chọn đầu, lượt gần nhất', () => {
  const r = buildReport(L, [S('s1', 'HS-01', 1, true, 60000), S('s2', 'HS-01', 2, true, 120000), S('s3', 'HS-02', 1, true, 0)],
    [A('s1', 'HS-01', 'q1', false), A('s2', 'HS-01', 'q1', true), A('s2', 'HS-01', 'q2', false), A('s2', 'HS-01', 'q2', true, 2), A('s2', 'HS-01', 'q3', true), A('s3', 'HS-02', 'q1', false), A('s3', 'HS-02', 'q2', false), A('s3', 'HS-02', 'q3', true)]);
  assert.equal(r.participants, 2); assert.equal(r.completion, 100); assert.equal(r.avgMs, 90000);
  assert.deepEqual(r.top.map((x) => [x.id, x.wrong, x.total]), [['q2', 2, 2], ['q1', 1, 2]]);
  assert.deepEqual(r.support.map((x) => x.student), ['HS-02']);
});
test('mở 2 lượt chưa xong thì cần hỗ trợ; danh sách xếp theo mã', () => {
  const r = buildReport(L, [S('a', 'HS-09', 1, false), S('b', 'HS-09', 2, false), S('c', 'HS-03', 1, false), S('d', 'HS-03', 2, false), S('e', 'HS-01', 1, false)], []);
  assert.deepEqual(r.support.map((x) => x.student), ['HS-03', 'HS-09']); assert.equal(r.completion, 0);
});
test('lọc theo thời gian và theo bài', () => { assert.equal(buildReport(L, [S('a', 'HS-01', 5, true), { ...S('b', 'HS-02', 50, true), bundle_id: 'Y' }], [], 10).participants, 0); });
