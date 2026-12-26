// Hai tab theo dõi của giáo viên: Tổng quan và Học sinh.
import { $, $$, esc, paint, toast, ask, download, fmtDate, fmtDuration } from './util.js';
import * as db from './db.js';
import { roster, inClass, currentClass, setClass, renameClass, nameOf, animalOf, find, patch, removeStudent, tidy } from './roster.js';
import { ANIMALS, DUNG, MUC } from './animals.js';
import { classStats, studentStats } from './insight.js';
import { xlsx } from './xlsx.js';
import { state, go } from './app.js';
import * as lan from './lan.js';

const STAR = '<svg class="sao s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700 5.700 21.100l1.300-7L1.800 9.200l7.100-.9z"/></svg>';
const HELP = { low: 'Cần giúp', stuck: 'Đang dở bài' };
const p = (v) => (v === null ? 'chưa có' : v + '%');
const face = (id, size = '') => { const a = animalOf(id); return `<span class="face ${size}" data-css="background:${a ? a.bg : '#EFEBE1'}">${a ? a.svg : '?'}</span>`; };
const lessonName = (x) => esc(x.group ? `${x.title}: ${x.group}` : x.title);
const gain = (r) => (r.stars || r.points ? ` <em class="gain">${[r.stars && `+${r.stars} sao`, r.points && `+${r.points} điểm`].filter(Boolean).join(', ')}</em>` : '');
let guest = false;                       // đang xem nhóm "Học thử"

/** Dữ liệu của nhóm đang chọn. */
async function load() {
  const sessions = (await db.all('sessions')).filter((s) => !s.demo), attempts = (await db.all('attempts')).filter((a) => !a.demo);
  const known = new Set(roster().students.map((s) => s.id)), others = [...new Set(sessions.map((s) => s.student))].filter((id) => !known.has(id)).sort();
  if (!others.length) guest = false;
  const c = currentClass();
  if (!c && others.length) guest = true;
  const ids = guest ? others : c ? inClass(c.id).map((s) => s.id) : [];
  return { sessions, attempts, others, c, ids, lessons: state.lessons.map((l) => l.lesson), title: guest ? 'Học thử' : c?.name || '' };
}
const picker = (d) => `<div class="row between tools"><label class="field inline">Lớp<select id="cls">${roster().classes.map((x) => `<option value="${x.id}" ${!guest && x === d.c ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${d.others.length ? `<option value="" ${guest ? 'selected' : ''}>Học thử, không có tên</option>` : ''}</select></label><a class="btn primary" id="add" href="#/them-ten">Đưa danh sách lớp</a></div>`;
function bindPicker(again) {
  $('#cls').onchange = async (e) => { guest = !e.target.value; if (!guest) await setClass(e.target.value); again(); };
  $('#add').onclick = () => { state.fromTeacher = true; };
}
const blank = `<div class="card center"><h2>Chưa có học sinh nào</h2><p>Đưa danh sách lớp nhà trường gửi vào đây. Mỗi em tự có một con vật, chọn tên là học được, kết quả sẽ hiện ở đây.</p><div class="row center"><a class="btn primary big" id="add" href="#/them-ten">Đưa danh sách lớp</a></div></div>`;
const startEmpty = (el) => { el.innerHTML = blank; $('#add').onclick = () => { state.fromTeacher = true; }; };

/* ---------- Tổng quan ---------- */
function chart(weeks) {
  const W = 400, H = 210, X = (i) => 72 + i * 60, Y = (v) => 172 - v * 1.4, day = (t) => new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
  const have = weeks.map((w, i) => ({ ...w, i })).filter((w) => w.rate !== null);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(have.map((w) => `Tuần ${day(w.from)}: ${w.rate}%`).join(', '))}">${[0, 50, 100].map((v) => `<path d="M48 ${Y(v)}H${W - 4}" class="gl"/><text x="42" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`).join('')}
    <polyline points="${have.map((w) => `${X(w.i)},${Y(w.rate)}`).join(' ')}"/>${have.map((w) => `<circle cx="${X(w.i)}" cy="${Y(w.rate)}" r="5.5"/><text class="v" x="${X(w.i)}" y="${Y(w.rate) - 11}" text-anchor="middle">${w.rate}%</text>`).join('')}
    ${weeks.map((w, i) => `<text x="${X(i)}" y="200" text-anchor="middle">${day(w.from)}</text>`).join('')}</svg>`;
}
export async function paneOverview(el, alive) {
  const d = await load();
  if (!alive()) return;
  if (!d.ids.length && !roster().classes.length) return startEmpty(el);
  const s = classStats(d.ids, d.sessions, d.attempts, d.lessons), kpi = [['Học trong 7 ngày', `${s.active}/${s.total}`, 'em'], ['Bài đã xong', s.ended, 'lượt'], ['Đúng ngay', p(s.rate), 'ở lần chọn đầu'], ['Thời gian một bài', fmtDuration(s.avgMs), 'trung bình']];
  el.innerHTML = `${picker(d)}<div class="kpis k2">${kpi.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join('')}</div>
    ${s.answers ? `<div class="grid2"><div class="card"><h2>Đúng ngay lần đầu, theo tuần</h2>${chart(s.weeks)}<p class="hint">Ngày ghi dưới là thứ Hai đầu tuần. Mỗi tuần các em học bài khác nhau, nên tăng hay giảm còn do bài khó hay dễ.</p></div>
      <div class="card"><h2>Học lại có tiến bộ không?</h2>${s.relearn.length ? `<table class="tbl"><thead><tr><th>Bài</th><th>Lần đầu</th><th>Gần nhất</th></tr></thead><tbody>${s.relearn.map((r) => `<tr><td>${lessonName(r)}<small>${r.kids} em</small></td><td>${r.first}%</td><td><b>${r.last}%</b> <span class="${r.last >= r.first ? 'good' : 'warn'}">${r.last > r.first ? '+' : ''}${r.last - r.first}</span></td></tr>`).join('')}</tbody></table>` : '<p>Chưa có em nào học xong một bài từ 2 lần. Cho các em học lại bài cũ sau vài ngày để so được.</p>'}</div></div>
      <div class="grid2"><div class="card"><h2>Hay nhầm nhất</h2>${s.mixups.length ? `<p class="tags">${s.mixups.map((m) => `<span>${esc(m.right)} và ${esc(m.wrong)} <small>${m.n} lần</small></span>`).join('')}</p>` : '<p>Chưa có câu nào chọn sai.</p>'}</div>
      <div class="card"><h2>Cần để ý</h2>${s.help.length ? `<div class="rows">${s.help.map(rowOf).join('')}</div><p class="hint">Cần giúp: 14 ngày qua đúng ngay dưới một nửa. Đang dở bài: mở một bài từ 2 lần mà chưa xong.</p>` : '<p>Hiện chưa có em nào.</p>'}</div></div>` : '<div class="card"><p>Lớp này chưa có kết quả học trên máy này.</p></div>'}
    <div class="row after"><button class="btn primary" id="xl" ${s.answers ? '' : 'disabled'}>Tải bảng Excel</button></div><p class="hint">Số liệu lấy từ kết quả có trên máy này. Đây là kết quả luyện tập trên web, chưa thay được bài kiểm tra ở lớp.</p>`;
  bindPicker(() => paneOverview(el, alive));
  bindRows(el, alive);
  $('#xl').onclick = async () => download(await sheet(d, s), `Ban Sang ${d.title} ${new Date().toISOString().slice(0, 10)}.xlsx`.replace(/[^\p{L}\p{N} ._-]/gu, ''));
}
export function sheet(d, s) {
  const dd = (t) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');
  return xlsx([
    { name: 'Học sinh', widths: [22, 9, 9, 13, 14, 12, 13, 16, 34], rows: [['Tên', 'Sao', 'Điểm', 'Bài đã xong', 'Số câu đã làm', 'Đúng ngay', 'Số ngày học', 'Học gần nhất', 'Hay nhầm'], ...s.students.map((x) => [nameOf(x.id), x.stars, x.points, x.done, x.answers, { pct: x.rate }, x.days, dd(x.last), x.mixups.slice(0, 3).map((m) => `${m.right} và ${m.wrong}`).join(', ')])] },
    { name: 'Sổ sao', widths: [22, 14, 44, 12, 12, 12, 12], rows: [['Tên', 'Ngày', 'Bài', 'Đúng ngay', 'Thêm sao', 'Thêm điểm', 'Xong bài'], ...s.students.flatMap((x) => x.recent.map((r) => [nameOf(x.id), dd(r.ts), r.group ? `${r.title}: ${r.group}` : r.title, r.n ? `${r.ok}/${r.n}` : '', r.stars, r.points, r.completed ? 'Xong' : 'Chưa']))] },
    { name: 'Theo tuần', widths: [16, 14, 14, 12], rows: [['Tuần từ ngày', 'Số em học', 'Số câu đã làm', 'Đúng ngay'], ...s.weeks.map((w) => [dd(w.from), w.kids, w.n, { pct: w.rate }])] },
    { name: 'Học lại', widths: [44, 9, 12, 14], rows: [['Bài', 'Số em', 'Lần đầu', 'Lần gần nhất'], ...s.relearn.map((r) => [r.group ? `${r.title}: ${r.group}` : r.title, r.kids, { pct: r.first }, { pct: r.last }])] },
    { name: 'Hay nhầm', widths: [20, 20, 10], rows: [['Đáp án đúng', 'Chọn nhầm', 'Số lần'], ...s.mixups.map((m) => [m.right, m.wrong, m.n])] },
  ]);
}

/* ---------- Học sinh ---------- */
const rowOf = (x) => `<button class="srow" data-s="${x.id}">${face(x.id)}<span class="t"><b>${esc(nameOf(x.id))}</b><small>${x.answers ? `${STAR} ${x.stars} sao, đúng ngay ${p(x.rate)}` : 'chưa học bài nào'}</small></span>${x.help ? `<em>${HELP[x.help]}</em>` : ''}</button>`;
/** Thẻ của từng em: con vật, tên em ở dưới, rồi tới kết quả. */
const cardOf = (x) => { const a = animalOf(x.id); return `<button class="kidcard tc" data-s="${x.id}"><span class="o" data-css="background:${a.bg}">${a.svg}${x.help ? `<em>${HELP[x.help]}</em>` : ''}</span><b>${esc(guest ? a.name : nameOf(x.id))}</b><small>${guest ? 'Học thử' : esc(a.name)}</small><small>${x.answers ? `${STAR} ${x.stars}, đúng ngay ${p(x.rate)}` : 'chưa học'}</small></button>`; };
/** Cô chọn con vật khác cho em, chỉ hiện con mà bạn cùng lớp chưa dùng, chia theo 4 mục. */
function pickAnimal(s) {
  const d = $('#dialog'), used = new Set(inClass(s.class).map((x) => x.avatar)), free = DUNG.filter((i) => !used.has(i));
  return new Promise((done) => {
    let got = -1;
    d.innerHTML = `<div class="pick"><h2>Đổi con vật cho ${esc(s.name)}</h2><p>${free.length ? 'Các con chưa có bạn nào trong lớp dùng.' : 'Lớp đã dùng hết bộ hình.'}</p><div class="kho">${MUC.map((m, k) => { const l = free.filter((i) => ANIMALS[i].muc === k); return l.length ? `<h3>${m}</h3><div class="con">${l.map((i) => `<button data-k="${i}" data-css="background:${ANIMALS[i].bg}" aria-label="${esc(ANIMALS[i].name)}">${ANIMALS[i].svg}</button>`).join('')}</div>` : ''; }).join('')}</div><div class="row end"><button class="btn ghost" id="dlg-no">Giữ nguyên</button></div></div>`;
    paint(d);
    $$('.con button', d).forEach((b) => { b.onclick = () => { got = +b.dataset.k; d.close(); }; });
    $('#dlg-no', d).onclick = () => d.close();
    d.onclose = () => done(got);
    d.showModal();
  });
}

/* ---------- Kho thẻ: cả bộ con vật, đưa danh sách lên thì web tự chia ---------- */
export async function paneCards(el, alive) {
  const d = await load();
  if (!alive()) return;
  const kids = guest || !d.c ? [] : inClass(d.c.id), of = (i) => kids.filter((s) => s.avatar === i).map((s) => s.name);
  const used = new Set(kids.map((s) => s.avatar)).size, all = ANIMALS.map((a, i) => ({ ...a, i })).filter((a) => a.gop === undefined);
  el.innerHTML = `${roster().classes.length ? picker(d) : '<div class="row between tools"><span></span><a class="btn primary" id="add" href="#/them-ten">Đưa danh sách lớp</a></div>'}
    <div class="card"><h2>Kho thẻ con vật</h2><p>${kids.length ? `${esc(d.c.name)} có ${kids.length} em, đã chia ${used} con vật. Còn ${DUNG.filter((i) => !of(i).length).length} con chưa dùng.` : 'Thầy cô đưa danh sách lớp lên, web tự chia cho mỗi em một thẻ. Trong một lớp không có hai em trùng con vật.'}</p></div>
    ${MUC.map((m, k) => `<h2 class="grp">${m}</h2><div class="kids tcs">${all.filter((a) => a.muc === k).map((a) => { const n = of(a.i); return `<div class="kidcard tc${n.length ? ' on' : ''}${a.kho && !n.length ? ' off' : ''}"><span class="o" data-css="background:${a.bg}">${a.svg}</span><b>${esc(n.join(', ') || a.name)}</b><small>${n.length ? esc(a.name) : a.kho ? 'Không tự chia' : 'Chưa dùng'}</small></div>`; }).join('')}</div>`).join('')}
    <p class="hint">Thẻ ghi "Không tự chia" là con vật có tên dễ bị bạn đem ra trêu, chỉ lưu trong kho.</p>`;
  paint(el);
  if ($('#cls')) bindPicker(() => paneCards(el, alive)); else $('#add').onclick = () => { state.fromTeacher = true; };
}
let open = '';
const bindRows = (el, alive) => { paint(el); $$('.srow,.tc', el).forEach((b) => { b.onclick = () => { open = b.dataset.s; paneStudents(el, alive); scrollTo(0, 0); }; }); };
export async function paneStudents(el, alive, fresh) {
  if (fresh) open = '';
  const d = await load();
  if (!alive()) return;
  if (open) return one(el, alive, d);
  if (!d.ids.length && !roster().classes.length) return startEmpty(el);
  const s = classStats(d.ids, d.sessions, d.attempts, d.lessons);
  el.innerHTML = `${picker(d)}${s.students.length ? `<p class="hint">${s.students.length} em, xếp theo tên. Bấm vào thẻ để xem kết quả hoặc đổi con vật.</p><div class="kids tcs">${s.students.map(cardOf).join('')}</div>` : '<div class="card"><p>Lớp này chưa có em nào.</p></div>'}${guest || !d.c ? '' : '<div class="row after"><button class="btn small ghost" id="ren">Đổi tên lớp</button></div>'}`;
  bindPicker(() => paneStudents(el, alive));
  bindRows(el, alive);
  if ($('#ren')) $('#ren').onclick = async () => { const n = await ask({ title: `Đổi tên ${d.c.name}`, body: 'Kết quả của các em vẫn giữ nguyên.', ok: 'Lưu', input: { label: 'Tên lớp mới' } }); if (n) { await renameClass(d.c.id, n); paneStudents(el, alive); } };
}
async function one(el, alive, d) {
  const id = open, x = studentStats(id, d.sessions, d.attempts, d.lessons), inList = find(id), again = () => paneStudents(el, alive);
  el.innerHTML = `<div class="row tools"><button class="btn ghost" id="bk">Về danh sách</button></div>
    <div class="card who1">${face(id, 'big')}<div><h2>${esc(nameOf(id))}</h2><p>${STAR} ${x.stars} sao, ${x.points}/5 điểm. Học ${x.days} ngày${x.last ? `, gần nhất ${fmtDate(x.last)}` : ''}.</p>${x.help ? `<p class="warn"><b>${HELP[x.help]}</b></p>` : ''}</div></div>
    ${x.answers ? `<div class="grid2"><div class="card"><h2>Đúng ngay lần đầu</h2>${x.subjects.map((q) => `<div class="meter"><span>${esc(q.name)}</span><i><u data-css="width:${q.rate}%" class="${q.rate < 50 ? 'lo' : ''}"></u></i><b>${q.rate}%</b><small>${q.n} câu</small></div>`).join('')}</div>
      <div class="card"><h2>Hay nhầm</h2>${x.mixups.length ? `<p class="tags">${x.mixups.map((m) => `<span>${esc(m.right)} và ${esc(m.wrong)} <small>${m.n} lần</small></span>`).join('')}</p>` : '<p>Chưa có câu nào chọn sai.</p>'}</div></div>` : ''}
    ${x.recent.length ? `<div class="card"><h2>Sổ sao và điểm</h2><p class="hint">Tự ghi mỗi khi em học. Học lại bài cũ thì chỉ cộng phần cao hơn lần trước.</p><ul class="recent">${x.recent.slice(0, 15).map((r) => `<li><b>${lessonName(r)}</b>${gain(r)}<span>${fmtDate(r.ts)}, ${fmtDuration(r.ms)}${r.n ? `, đúng ngay ${r.ok}/${r.n} câu` : ', mới nghe bài'}${r.completed ? '' : ', chưa xong'}</span></li>`).join('')}</ul></div>` : '<div class="card"><p>Em chưa học bài nào trên máy này.</p></div>'}
    <div class="row after">${inList ? `<button class="btn small ghost" id="rn">Sửa tên</button><button class="btn small ghost" id="av">Đổi con vật</button>` : ''}<button class="btn small danger" id="rm">Xóa em và kết quả</button></div>`;
  paint(el);
  $('#bk').onclick = () => { open = ''; again(); };
  if (inList) {
    $('#rn').onclick = async () => { const n = tidy(await ask({ title: 'Sửa tên gọi', body: `Đang là ${inList.name}.`, ok: 'Lưu', input: { label: 'Tên gọi mới' } })); if (n) { await patch(id, { name: n }); again(); } };
    $('#av').onclick = async () => { const k = await pickAnimal(inList); if (k >= 0) { await patch(id, { avatar: k }); again(); } };
  }
  $('#rm').onclick = async () => {
    if (!(await ask({ title: `Xóa ${nameOf(id)}?`, body: 'Tên, lượt học và câu trả lời của em sẽ bị xóa khỏi máy này, không khôi phục được.', ok: 'Xóa', danger: true, mustType: 'XOA' }))) return;
    await removeStudent(id); lan.quietPush(); toast('Đã xóa.'); open = ''; again();
  };
}
