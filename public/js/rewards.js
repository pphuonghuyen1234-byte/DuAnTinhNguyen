// Ngôi sao và điểm của từng thẻ hình.
// Không lưu riêng: tính lại từ kết quả học đã có, nên xóa dữ liệu của em thì sao cũng mất theo, đồng bộ LAN cũng không bị cộng trùng.
export const NEED = 5;      // số câu đúng ngay lần đầu để được 1 điểm, và số điểm để đổi 1 sao

/** Một "lượt" đi từ lúc bắt đầu tới khi xong bài; học dở hôm trước, hôm sau học tiếp vẫn là một lượt.
 *  Trả về { lessons: Set bài đã xong, pointed: Set bài đã có điểm, stars, points } */
export function reckon(student, sessions, attempts) {
  const mine = (r) => r.student === student && !r.demo;
  const tries = new Map();
  for (const a of attempts.filter(mine).sort((a, b) => a.ts - b.ts)) {
    if (!tries.has(a.session)) tries.set(a.session, []);
    tries.get(a.session).push(a);
  }
  const lessons = new Set(), pointed = new Set(), open = new Map();
  for (const s of sessions.filter(mine).sort((a, b) => a.ts - b.ts)) {
    const first = open.get(s.bundle_id) || new Map();           // câu -> lần chọn đầu tiên có đúng không
    for (const a of tries.get(s.id) || []) if (!first.has(a.question)) first.set(a.question, a.correct && a.try === 1);
    if (!s.completed) { open.set(s.bundle_id, first); continue; }
    open.delete(s.bundle_id);
    lessons.add(s.bundle_id);
    if ([...first.values()].filter(Boolean).length >= NEED) pointed.add(s.bundle_id);
  }
  // Mỗi bài chỉ được 1 sao và 1 điểm, học lại không cộng thêm.
  return { lessons, pointed, stars: lessons.size + Math.floor(pointed.size / NEED), points: pointed.size % NEED };
}
