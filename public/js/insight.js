// Số liệu theo dõi lớp và từng em. Hàm thuần, có test trong tests/insight.test.mjs.
// Mọi tỉ lệ đều tính theo LẦN CHỌN ĐẦU TIÊN của mỗi câu, vì chọn lại thì cuối cùng em nào cũng đúng.
import { reckon } from './rewards.js';

const DAY = 86400000;
export const weekOf = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const pct = (ok, n) => (n ? Math.round((ok / n) * 100) : null);
const rateOf = (list) => pct(list.filter((a) => a.correct).length, list.length);
const by = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };

/** Cặp hay nhầm: [{ right, wrong, n }], nhiều nhất đứng trước. */
export function mixups(firsts, lessons) {
  const Q = new Map();
  for (const l of lessons) for (const q of l.questions) Q.set(`${l.bundle_id}|${q.id}`, q);
  const m = new Map();
  for (const a of firsts) {
    if (a.correct) continue;
    const q = Q.get(`${a.bundle_id}|${a.question}`), r = q?.options.find((o) => o.id === q.correct)?.text, w = q?.options.find((o) => o.id === a.choice)?.text;
    if (!r || !w) continue;
    const k = [r, w].sort().join('|');                       // d nhầm đ hay đ nhầm d đều là một cặp
    const e = m.get(k) || { right: r, wrong: w, n: 0 };
    e.n++; m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

/** Một em. */
export function studentStats(id, sessions, attempts, lessons, now = Date.now()) {
  const ses = sessions.filter((s) => s.student === id && !s.demo).sort((a, b) => b.ts - a.ts), firsts = attempts.filter((a) => a.student === id && !a.demo && a.try === 1);
  const L = new Map(lessons.map((l) => [l.bundle_id, l])), bySes = by(firsts, (a) => a.session), w = reckon(id, sessions, attempts);
  const subjects = [...by(firsts.filter((a) => L.has(a.bundle_id)), (a) => L.get(a.bundle_id).subject)].map(([name, list]) => ({ name, rate: rateOf(list), n: list.length }));
  const lately = firsts.filter((a) => a.ts > now - 14 * DAY), stuck = [...by(ses, (s) => s.bundle_id).values()].some((l) => l.length >= 2 && !l.some((s) => s.completed));
  return {
    id, stars: w.stars, points: w.points, done: w.lessons.size, rate: rateOf(firsts), answers: firsts.length,
    days: new Set(ses.map((s) => new Date(s.ts).toDateString())).size, last: ses[0]?.ts || 0, subjects, mixups: mixups(firsts, lessons).slice(0, 5),
    help: lately.length >= 5 && rateOf(lately) < 50 ? 'low' : stuck ? 'stuck' : '',
    recent: ses.map((s) => { const a = bySes.get(s.id) || []; return { ts: s.ts, title: L.get(s.bundle_id)?.title || s.bundle_id, group: L.get(s.bundle_id)?.group || '', ms: s.duration_ms, ok: a.filter((x) => x.correct).length, n: a.length, completed: s.completed, ...w.log.get(s.id) }; }),
  };
}

/** Cả nhóm học sinh. */
export function classStats(ids, sessions, attempts, lessons, now = Date.now()) {
  const set = new Set(ids), ses = sessions.filter((s) => set.has(s.student) && !s.demo), firsts = attempts.filter((a) => set.has(a.student) && !a.demo && a.try === 1);
  const students = ids.map((id) => studentStats(id, ses, firsts.length ? attempts.filter((a) => a.student === id) : [], lessons, now));
  const ended = ses.filter((s) => s.completed && s.duration_ms > 0), bySes = by(firsts, (a) => a.session);
  // Sáu tuần gần nhất, tuần bắt đầu từ thứ Hai. Tuần không có ai học thì rate = null, không vẽ thành 0%.
  const weeks = [];
  for (let i = 5, w0 = weekOf(now); i >= 0; i--) {
    const d = new Date(w0); d.setDate(d.getDate() - 7 * i);
    const from = d.getTime(), e = new Date(from); e.setDate(e.getDate() + 7);
    const list = firsts.filter((a) => a.ts >= from && a.ts < e.getTime());
    weeks.push({ from, rate: rateOf(list), n: list.length, kids: new Set(list.map((a) => a.student)).size });
  }
  // Học lại: chỉ so những em đã học XONG bài đó từ 2 lượt, lượt đầu với lượt gần nhất.
  const relearn = [];
  for (const l of lessons) {
    const pairs = [];
    for (const list of by(ses.filter((s) => s.bundle_id === l.bundle_id && s.completed), (s) => s.student).values()) {
      const r = list.sort((a, b) => a.ts - b.ts).map((s) => bySes.get(s.id)).filter((a) => a?.length).map(rateOf);
      if (r.length >= 2) pairs.push([r[0], r.at(-1)]);
    }
    if (pairs.length) { const avg = (k) => Math.round(pairs.reduce((n, p) => n + p[k], 0) / pairs.length); relearn.push({ title: l.title, group: l.group || '', kids: pairs.length, first: avg(0), last: avg(1) }); }
  }
  return {
    total: ids.length, active: new Set(ses.filter((s) => s.ts > now - 7 * DAY).map((s) => s.student)).size, ended: ses.filter((s) => s.completed).length,
    avgMs: ended.length ? ended.reduce((n, s) => n + s.duration_ms, 0) / ended.length : null, rate: rateOf(firsts), answers: firsts.length,
    weeks, relearn, mixups: mixups(firsts, lessons).slice(0, 5), students, help: students.filter((s) => s.help),
  };
}
