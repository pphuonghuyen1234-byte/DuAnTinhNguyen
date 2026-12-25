// Ngôi sao và điểm của từng em.
// Không lưu riêng: tính lại từ kết quả học đã có, nên xóa dữ liệu của em thì sao cũng mất theo, đồng bộ cũng không bị cộng trùng.
export const RUN = 3;       // đúng ngay bấy nhiêu câu liên tiếp thì được 1 điểm
export const NEED = 5;      // đủ bấy nhiêu điểm thì đổi 1 sao

/** Dãy đúng/sai ở lần chọn đầu -> { points, streak }. Cứ đủ RUN câu liền là 1 điểm rồi đếm lại; sai thì chuỗi về 0. */
export function runs(marks) {
  let points = 0, streak = 0;
  for (const ok of marks) {
    streak = ok ? streak + 1 : 0;
    if (streak === RUN) { points++; streak = 0; }
  }
  return { points, streak };
}

/** Một "lượt" đi từ lúc bắt đầu tới khi xong bài; học dở hôm trước, hôm sau học tiếp vẫn là một lượt.
 *  Mỗi bài tính lượt nhiều điểm nhất, nên học lại một bài dễ không cộng dồn mãi được.
 *  Trả về { lessons: Set bài đã xong, best: Map bài -> điểm, total, stars, points, streak(bài),
 *  log: Map lượt học -> { stars, points } vừa được cộng ở lượt đó } */
export function reckon(student, sessions, attempts) {
  const mine = (r) => r.student === student && !r.demo;
  const tries = new Map();
  for (const a of attempts.filter(mine).sort((a, b) => a.ts - b.ts)) {
    if (!tries.has(a.session)) tries.set(a.session, []);
    tries.get(a.session).push(a);
  }
  const lessons = new Set(), best = new Map(), open = new Map(), log = new Map();
  let sum = 0;
  for (const s of sessions.filter(mine).sort((a, b) => a.ts - b.ts)) {
    const first = open.get(s.bundle_id) || new Map();           // câu -> lần chọn đầu tiên có đúng không, theo thứ tự làm
    for (const a of tries.get(s.id) || []) if (!first.has(a.question)) first.set(a.question, a.correct && a.try === 1);
    const { points } = runs(first.values());
    const more = Math.max(0, points - (best.get(s.bundle_id) || 0)), star = s.completed && !lessons.has(s.bundle_id) ? 1 : 0;
    if (more) best.set(s.bundle_id, points);
    log.set(s.id, { points: more, stars: star + Math.floor((sum + more) / NEED) - Math.floor(sum / NEED) });   // đủ 5 điểm thì thêm 1 sao
    sum += more;
    if (s.completed) { open.delete(s.bundle_id); lessons.add(s.bundle_id); } else open.set(s.bundle_id, first);
  }
  return { lessons, best, log, total: sum, stars: lessons.size + Math.floor(sum / NEED), points: sum % NEED, streak: (bundle) => runs(open.get(bundle)?.values() || []).streak };
}
