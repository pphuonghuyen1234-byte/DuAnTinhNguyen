// Tính Báo cáo Điểm mù. Hàm thuần, có test trong tests/report.test.mjs.

/**
 * Quy tắc:
 *  - Tham gia: có ít nhất một lượt học bài này trong khoảng thời gian đang xem.
 *  - Hoàn thành: có ít nhất một lượt trả lời đúng đủ mọi câu.
 *  - Câu sai: tính theo LẦN CHỌN ĐẦU TIÊN ở lượt học gần nhất của mỗi em.
 *  - Cần hỗ trợ: đúng lần đầu dưới một nửa số câu đã làm, hoặc mở bài từ 2 lượt mà chưa xong.
 */
export function buildReport(lesson, sessions, attempts, since = 0) {
  const bundle = lesson.bundle_id;
  const ses = sessions.filter((s) => s.bundle_id === bundle && s.ts >= since);
  const byStudent = new Map();
  for (const s of ses) (byStudent.get(s.student) || byStudent.set(s.student, []).get(s.student)).push(s);

  const firstTries = new Map();                        // "phiên|câu" -> lần chọn đầu
  for (const a of attempts) if (a.bundle_id === bundle && a.try === 1) firstTries.set(`${a.session}|${a.question}`, a);

  const stats = new Map(lesson.questions.map((q) => [q.id, { wrong: 0, total: 0, picks: {} }]));
  const support = [];
  let completed = 0;
  for (const [student, list] of byStudent) {
    list.sort((a, b) => b.ts - a.ts);
    const done = list.some((s) => s.completed);
    if (done) completed++;
    // Lượt gần nhất có làm câu hỏi (lượt chỉ nghe từ vựng không tính vào câu sai).
    const last = list.find((s) => lesson.questions.some((q) => firstTries.has(`${s.id}|${q.id}`)));
    const wrongWords = [];
    let answered = 0;
    if (last) for (const q of lesson.questions) {
      const a = firstTries.get(`${last.id}|${q.id}`);
      if (!a) continue;
      const st = stats.get(q.id);
      answered++; st.total++;
      if (!a.correct) {
        st.wrong++; st.picks[a.choice] = (st.picks[a.choice] || 0) + 1;
        wrongWords.push(q.label || q.options.find((o) => o.id === q.correct).text);
      }
    }
    const low = answered > 0 && (answered - wrongWords.length) / answered < 0.5;
    const stuck = !done && list.length >= 2;
    if (low || stuck) support.push({ student, words: wrongWords, reason: low ? 'low' : 'stuck' });
  }
  const finished = ses.filter((s) => s.completed && s.duration_ms > 0);
  const top = lesson.questions
    .map((q) => {
      const st = stats.get(q.id), pick = Object.entries(st.picks).sort((a, b) => b[1] - a[1])[0];
      return { id: q.id, prompt: q.label ? `${q.prompt} (${q.label})` : q.prompt, answer: q.options.find((o) => o.id === q.correct).text, wrong: st.wrong, total: st.total,
        confused: pick ? q.options.find((o) => o.id === pick[0])?.text || '' : '', tip: q.teacher_tip || '' };
    })
    .filter((q) => q.wrong > 0).sort((a, b) => b.wrong - a.wrong || b.wrong / b.total - a.wrong / a.total).slice(0, 3);
  return {
    participants: byStudent.size, completed,
    completion: byStudent.size ? Math.round((completed / byStudent.size) * 100) : null,
    avgMs: finished.length ? finished.reduce((n, s) => n + s.duration_ms, 0) / finished.length : null,
    support: support.sort((a, b) => a.student.localeCompare(b.student)),       // theo mã, không xếp hạng
    top, hasDemo: ses.some((s) => s.demo),
  };
}
