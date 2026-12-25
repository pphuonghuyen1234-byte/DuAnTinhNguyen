// Cổng giáo viên (Local Hub): nạp bài, báo cáo, quản lý dữ liệu.
import { $, $$, esc, toast, ask, download, fmtDate, fmtDuration, sha256, isStudentCode } from './util.js';
import * as db from './db.js';
import { readZip, validateBundle, writeZip, cmpVersion, BundleError } from './bundle.js';
import { buildReport } from './report.js';
import * as lan from './lan.js';
import { forget } from './audio.js';
import { state, loadLessons, byOrder, setSyncing, fetchSample, sampleIds, seedSamples, render } from './app.js';
import { allSubjects, subjectOf } from './subjects.js';
import { playAll } from './student.js';
import { paneOverview, paneStudents } from './monitor.js';
import { nameOf, roster, removeStudent, mergeRoster } from './roster.js';

let unlocked = false, tab = 'tong-quan', since = 0, hub = null, hubCode = '', picked = '';
export const lockTeacher = () => { unlocked = false; hubCode = ''; };
const pinHash = (p) => sha256(new TextEncoder().encode('ban-sang:' + p));

/** Trang cần giáo viên: đã mở khóa thì trả về true, chưa thì hỏi mã PIN rồi gọi lại then. */
export async function needTeacher(main, alive, then) {
  const pin = await db.meta('pin');
  if (pin && !unlocked) {
    main.innerHTML = `<form class="card pin"><h1>Cổng giáo viên</h1><label class="field">Mã PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off"></label><p class="err" id="perr" role="alert"></p><button class="btn primary big">Mở</button></form>`;
    $('form', main).onsubmit = async (e) => {
      e.preventDefault();
      if ((await pinHash($('#pin').value)) === pin) { unlocked = true; then(); } else { $('#perr').textContent = 'Mã PIN chưa đúng.'; $('#pin').value = ''; }
    };
    $('#pin').focus();
    return false;
  }
  unlocked = true;
  return alive();
}
export async function teacher(main, alive) {
  if (!(await needTeacher(main, alive, render))) return;
  main.innerHTML = `<section class="teacher"><div class="row between"><h1>Cổng giáo viên</h1><div class="tabs" role="group" aria-label="Mục">
    ${[['tong-quan', 'Tổng quan'], ['hoc-sinh', 'Học sinh'], ['bao-cao', 'Từng bài'], ['nap', 'Nạp bài'], ['du-lieu', 'Dữ liệu']].map(([k, t]) => `<button class="tab" data-t="${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div></div><div id="pane"></div></section>`;
  $$('.tab', main).forEach((b) => { b.onclick = () => { tab = b.dataset.t; teacher(main, alive); }; });
  await ({ 'tong-quan': paneOverview, 'hoc-sinh': (e, a) => paneStudents(e, a, true), nap: paneLoad, 'bao-cao': paneReport, 'du-lieu': paneData })[tab]($('#pane'), alive);
}

/* ---------- Nạp học liệu ---------- */
async function paneLoad(el, alive) {
  const lessons = byOrder(await db.all('lessons')).sort((a, b) => allSubjects.indexOf(subjectOf(a.lesson)) - allSubjects.indexOf(subjectOf(b.lesson))), queue = await db.all('queue');
  const samples = await sampleIds().catch(() => []);
  hub = await lan.findHub();
  if (!alive()) return;
  el.innerHTML = `<div class="grid2">
    <div class="card"><h2>Mạng LAN xanh</h2><p class="tag">Kênh chính</p>
      <p>${hub ? '<b class="good">Đã kết nối Local Hub.</b> Bài mới và kết quả đi qua mạng nội bộ, không cần Internet.' : '<b>Chưa thấy Local Hub.</b> Để đồng bộ thật, mở ứng dụng từ địa chỉ của máy chạy Hub (xem README). Có thể bấm giả lập để xem cách hoạt động.'}</p>
      <p class="hint">${queue.length ? `${queue.length} bản ghi đang chờ gửi.` : 'Không có bản ghi nào chờ gửi.'}</p>
      <div class="row">${hub ? '<button class="btn primary" id="sync">Đồng bộ ngay</button><button class="btn ghost" id="pub">Phát mọi bài lên Hub</button>' : ''}<button class="btn ${hub ? 'ghost' : 'primary'}" id="sim">Giả lập đồng bộ LAN</button></div>
      <ul class="log" id="lanlog" aria-live="polite"></ul></div>
    <div class="card"><h2>Gói .ZIP qua USB</h2><p class="tag">Dự phòng</p><p>Cắm USB, chọn file bài học. Ứng dụng kiểm tra xong mới lưu.</p>
      <div class="row"><label class="btn primary file">Chọn file .zip<input type="file" id="zip" accept=".zip,application/zip"></label></div><div class="row"><label class="field inline">Gói mẫu<select id="which">${samples.map((i) => `<option>${esc(i)}</option>`).join('')}</select></label><button class="btn ghost" id="sample">Tải gói bài học mẫu (.zip)</button></div>
      <div id="zipres" aria-live="polite"></div></div></div>
    <div class="card"><h2>Bài trong máy</h2>${lessons.length ? `<ul class="lessons">${lessons.map((l) => `<li><div><b>${esc(subjectOf(l.lesson).name)}: ${esc(l.lesson.title)}</b><span>${esc(l.bundle_id)}, bản ${esc(l.bundle_version)}, nạp từ ${esc(l.source)} lúc ${fmtDate(l.imported_at)}</span>
      <span class="${l.manifest.qa.reviewed_by_teacher ? 'good' : 'warn'}">${l.manifest.qa.reviewed_by_teacher ? 'Giáo viên đã duyệt' : 'Bản nháp, chưa có giáo viên duyệt'}</span></div>
      <div class="row">${l.lesson.pdf_fallback ? `<button class="btn small ghost" data-pdf="${esc(l.bundle_id)}">Bản PDF A4</button>` : ''}<button class="btn small ghost" data-all="${esc(l.bundle_id)}">Cho cả lớp nghe</button><button class="btn small ghost" data-del="${esc(l.bundle_id)}">Xóa</button></div></li>`).join('')}</ul>` : '<p>Chưa có bài nào. Hãy chọn file .zip hoặc nạp lại bài mẫu.</p>'}${samples.some((i) => !lessons.find((l) => l.bundle_id === i)) ? '<button class="btn small ghost" id="reseed">Nạp lại bài mẫu còn thiếu</button>' : ''}</div>`;
  const again = () => paneLoad(el, alive);
  const log = (t, bad) => { const li = document.createElement('li'); li.textContent = t; if (bad) li.className = 'bad'; $('#lanlog')?.append(li); };

  $('#sim').onclick = async (e) => {
    if (!lessons.length) return toast('Cần có bài học trước.', 'bad');
    e.target.disabled = true; setSyncing(true);
    log('Giả lập: dữ liệu bên dưới không có thật, không gửi đi đâu.');
    try { await lan.simulate(lessons.map((l) => l.lesson), log); log('Xong. Mở tab Từng bài để xem.'); } catch (x) { log(x.message, true); } finally { setSyncing(false); e.target.disabled = false; }
  };
  const getCode = async () => { if (!hubCode) hubCode = (await ask({ title: 'Mã giáo viên của Hub', body: 'Mã 6 số hiện trên màn hình máy đang chạy Local Hub.', ok: 'Tiếp tục', cancel: 'Bỏ qua', input: { label: 'Mã giáo viên', mode: 'numeric' } })) || ''; return hubCode; };
  if (hub) {
    $('#sync').onclick = async (e) => {
      const c = await getCode();
      e.target.disabled = true; setSyncing(true);
      try {
        const r = await lan.sync(c);
        log(`Đã gửi ${r.sent} bản ghi. Bài mới: ${r.got.length ? r.got.join(', ') : 'không có'}.`);
        r.failed.forEach((f) => log(f, true));
        log(r.merged ? `Đã nhận ${r.merged.sessions} lượt học từ Hub.` : 'Chưa nhập mã giáo viên nên không tải kết quả cả lớp.');
        r.got.forEach(forget); await loadLessons();
      } catch (x) { if (x.status === 401) hubCode = ''; log(x.message, true); } finally { setSyncing(false); e.target.disabled = false; }
    };
    $('#pub').onclick = async () => {
      if (!lessons.length) return toast('Chưa có bài nào trong máy.', 'bad');
      const c = await getCode(); if (!c) return;
      try { for (const { bundle_id } of lessons) { const l = await db.get('lessons', bundle_id); if (!l) continue; await lan.publish(l.bundle_id, l.bundle_version, await writeZip(l.manifest, (p) => db.lessonFile(l.bundle_id, p)), c); log(`Đã phát ${l.bundle_id} lên Hub.`); } } catch (x) { if (x.status === 401) hubCode = ''; log(x.message, true); }
    };
  }
  $('#zip').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) await importZip(f, $('#zipres'), again);
  };
  $('#sample').onclick = async () => {
    const id = $('#which').value, own = lessons.find((l) => l.bundle_id === id);
    // Đã có trong máy thì đóng gói từ máy, không cần mạng.
    if (own) return download(await writeZip(own.manifest, (p) => db.lessonFile(id, p)), `${id}.zip`);
    try { const s = await fetchSample(id); download(await writeZip(s.manifest, (p) => s.files.get(p).bytes), `${s.manifest.bundle_id}.zip`); } catch (x) { toast(x.message, 'bad'); }
  };
  if ($('#reseed')) $('#reseed').onclick = async () => { try { if (await seedSamples(true)) toast('Còn bài chưa tải được. Kiểm tra mạng rồi thử lại.', 'bad'); await loadLessons(); again(); } catch (x) { toast(x.message, 'bad'); } };
  $$('[data-pdf]', el).forEach((b) => { b.onclick = async () => {
    const l = lessons.find((x) => x.bundle_id === b.dataset.pdf), blob = await db.lessonFile(l.bundle_id, l.lesson.pdf_fallback);
    if (blob) download(blob, l.lesson.pdf_fallback.split('/').pop());
  }; });
  $$('[data-all]', el).forEach((b) => { b.onclick = () => playAll(el, alive, lessons.find((x) => x.bundle_id === b.dataset.all), () => render()); });
  $$('[data-del]', el).forEach((b) => { b.onclick = async () => {
    if (!(await ask({ title: `Xóa bài ${b.dataset.del}?`, body: 'Bài sẽ biến mất khỏi máy này. Kết quả của học sinh vẫn được giữ.', ok: 'Xóa bài', danger: true }))) return;
    await db.deleteLesson(b.dataset.del); forget(b.dataset.del); await loadLessons(); again();
  }; });
}

export async function importZip(file, out, done) {
  out.innerHTML = '<p>Đang kiểm tra gói…</p>';
  try {
    const b = await validateBundle(await readZip(file, file.size));
    const old = await db.get('lessons', b.manifest.bundle_id);
    if (old && cmpVersion(b.manifest.bundle_version, old.bundle_version) < 0) {
      const ok = await ask({ title: 'E06: Phiên bản thấp hơn', body: `Máy đang có bản ${old.bundle_version}, file này là bản ${b.manifest.bundle_version}. Vẫn thay bằng bản cũ hơn?`, ok: 'Thay bằng bản cũ', danger: true });
      if (!ok) { out.innerHTML = '<p class="note">Đã giữ nguyên bài trong máy.</p>'; return; }
    }
    await db.saveLesson(b, 'USB');
    forget(b.manifest.bundle_id);
    await loadLessons();
    await done();
    const res = $('#zipres');
    if (res) res.innerHTML = `<div class="note ok"><b>Gói hợp lệ, đã lưu “${esc(b.lesson.title)}” bản ${esc(b.manifest.bundle_version)}.</b>${b.warnings.map((w) => `<br>${esc(w)}`).join('')}</div>`;
  } catch (e) {
    const known = e instanceof BundleError;
    out.innerHTML = `<div class="note bad"><b>${esc(known ? e.message : 'Chưa lưu được gói')}</b><br>${known ? 'Gói bị từ chối, bài cũ trong máy vẫn giữ nguyên. Hãy chép lại file từ nguồn gốc, không tự sửa file.' : esc(e.message)}</div>`;
  }
}

/* ---------- Báo cáo Điểm mù ---------- */
async function paneReport(el, alive) {
  if (!state.lessons.length) { el.innerHTML = '<div class="card"><p>Cần nạp bài học trước khi xem báo cáo.</p></div>'; return; }
  const [ses, att] = [await db.all('sessions'), await db.all('attempts')];
  // Chưa chọn bài thì mở bài vừa có học sinh học gần nhất.
  const recent = ses.filter((x) => !x.demo).sort((a, b) => b.ts - a.ts)[0]?.bundle_id;
  const byId = (id) => state.lessons.find((l) => l.bundle_id === id);
  const cur = (byId(picked) || byId(recent) || state.lessons.find((l) => subjectOf(l.lesson) === allSubjects[0]) || state.lessons[0]).lesson;
  const demo = ses.some((s) => s.demo && s.bundle_id === cur.bundle_id);      // có dữ liệu giả lập thì xem riêng, không trộn với dữ liệu thật
  const pick = (r) => !!r.demo === demo;
  const r = buildReport(cur, ses.filter(pick), att.filter(pick), since ? Date.now() - since * 86400000 : 0);
  if (!alive()) return;
  const kpi = [['Học sinh tham gia', r.participants, ''], ['Tỷ lệ hoàn thành', r.completion === null ? '–' : r.completion + '%', r.participants ? `${r.completed}/${r.participants} em` : ''], ['Thời gian TB/bài', fmtDuration(r.avgMs), 'tính lượt đã xong'], ['Cần hỗ trợ', r.support.length, 'em']];
  const top = r.top.length ? r.top.map((q, i) => `<li><span class="n">${i + 1}</span><div><b>${esc(q.prompt)}</b><p>${q.wrong}/${q.total} em chọn chưa đúng ở lần đầu. Đáp án: ${esc(q.answer)}${q.confused ? `, hay nhầm với “${esc(q.confused)}”` : ''}.</p>${q.tip ? `<p class="tip">Gợi ý ôn: ${esc(q.tip)}</p>` : ''}</div></li>`).join('') : '';
  const sup = r.support.map((s) => `<li><b>${esc(nameOf(s.student))}</b> ${s.words.length ? 'ôn: ' + s.words.map(esc).join(', ') : 'chưa làm xong bài'}</li>`).join('');
  const empty = '<p>Chưa có học sinh nào học bài này trong thời gian đã chọn.</p>';
  const bodyHTML = (screen) => `<div class="kpis">${kpi.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join('')}</div>
    ${r.participants ? `<h2>Câu cả lớp sai nhiều nhất</h2>${top ? `<ol class="top">${top}</ol>` : '<p>Chưa có câu nào bị chọn sai ở lần đầu.</p>'}
    <h2>Cần phụ đạo thêm</h2>${sup ? `<ul class="support">${sup}</ul><p class="hint">Không phải xếp hạng. Tiêu chí: đúng lần đầu dưới một nửa số câu, hoặc mở bài từ 2 lượt chưa xong.</p>` : '<p>Hiện chưa có em nào cần phụ đạo thêm.</p>'}` : screen ? empty : empty}`;
  const demoNote = demo ? '<div class="note warnbox"><b>Đang xem dữ liệu giả lập, không phải học sinh thật.</b> Dữ liệu thật vẫn còn trong máy. <button class="btn small ghost" id="undemo">Xóa dữ liệu giả lập</button></div>' : '';
  el.innerHTML = `<div class="row between tools"><label class="field inline">Bài<select id="rl">${state.lessons.map((l) => `<option value="${esc(l.bundle_id)}" ${l.lesson === cur ? 'selected' : ''}>${esc(subjectOf(l.lesson).name)}: ${esc(l.lesson.title)}</option>`).join('')}</select></label><label class="field inline">Thời gian<select id="since">${[[0, 'Tất cả'], [7, '7 ngày qua'], [30, '30 ngày qua']].map(([v, t]) => `<option value="${v}" ${v === since ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <button class="btn primary" id="pdf">Xuất PDF A4 đen trắng</button></div>${demoNote}<div class="card report"><p class="hint">${esc(cur.title)} (${esc(cur.bundle_id)})</p>${bodyHTML(true)}</div>`;
  $('#rl').onchange = (e) => { picked = e.target.value; paneReport(el, alive); };
  $('#since').onchange = (e) => { since = +e.target.value; paneReport(el, alive); };
  if ($('#undemo')) $('#undemo').onclick = async () => { await db.eraseDemo(); paneReport(el, alive); };
  $('#pdf').onclick = () => {
    $('#sheet').innerHTML = `<h1>Bản Sáng: Báo cáo Điểm mù</h1><p>${esc(subjectOf(cur).name)}: ${esc(cur.title)} (${esc(cur.bundle_id)}). ${since ? since + ' ngày qua' : 'Tất cả thời gian'}. In lúc ${fmtDate(Date.now())}.</p>${demo ? '<p class="demo">DỮ LIỆU GIẢ LẬP, KHÔNG PHẢI HỌC SINH THẬT</p>' : ''}${bodyHTML(false)}`;
    addEventListener('afterprint', () => { $('#sheet').innerHTML = ''; }, { once: true });
    print();
  };
}

/* ---------- Dữ liệu và bảo vệ trẻ em ---------- */
async function paneData(el, alive) {
  const ses = (await db.all('sessions')).filter((s) => !s.demo), cards = (await db.meta('cards')) || 12, pin = await db.meta('pin');
  const prog = await db.all('progress');
  const codes = [...new Set([...roster().students.map((s) => s.id), ...[...ses, ...prog].map((s) => s.student)])];
  if (!alive()) return;
  el.innerHTML = `<div class="grid2">
    <div class="card"><h2>Xóa dữ liệu của một em</h2><p>Dùng khi phụ huynh rút đồng thuận. Bản Sáng cam kết xóa trong 7 ngày kể từ khi nhận yêu cầu.</p>
      ${codes.length ? `<label class="field">Học sinh<select id="code">${codes.map((c) => `<option value="${esc(c)}">${esc(nameOf(c))}</option>`).join('')}</select></label><button class="btn danger" id="erase">Xóa toàn bộ dữ liệu</button>` : '<p class="hint">Chưa có dữ liệu học sinh trong máy này.</p>'}
      <details><summary>Mã không có trong danh sách?</summary><p>Mã có thể nằm ở máy khác. Nhập mã để đánh dấu xóa, dấu này sẽ gửi tới các máy khi đồng bộ LAN.</p><button class="btn small ghost" id="erase2">Nhập mã</button></details></div>
    <div class="card"><h2>Sao lưu</h2><p>File JSON có tên gọi, nhân vật và kết quả của các em. Cất cẩn thận, không gửi lên nhóm chung.</p><div class="row"><button class="btn primary" id="exp">Export JSON</button><label class="btn ghost file">Import JSON<input type="file" id="imp" accept=".json,application/json"></label></div><p class="hint">Nhập cùng một file nhiều lần không bị trùng. Em đã xóa sẽ không quay lại. Nhớ xóa cả file sao lưu cũ có mã đó.</p></div>
    <div class="card"><h2>Học thử và phiên học</h2><label class="field">Số thẻ học thử trên máy này<select id="cards">${[12, 24, 36, 48].map((n) => `<option ${n === cards ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="hint">Trên 12 thẻ sẽ chia theo nhóm màu.</p>
      ${prog.length ? `<label class="field">Cho học lại từ đầu<select id="rs">${prog.map((p) => `<option value="${esc(p.student)}|${esc(p.bundle_id)}">${esc(nameOf(p.student))}, ${esc(p.bundle_id)}</option>`).join('')}</select></label><button class="btn ghost" id="reset">Đặt lại phiên</button>` : '<p class="hint">Không có phiên học dở nào.</p>'}</div>
    <div class="card"><h2>Mã PIN của cổng này</h2><p>${pin ? 'Đang bật. Học sinh cần mã PIN mới vào được đây.' : 'Chưa đặt. Học sinh có thể mở cổng này trên máy dùng chung.'}</p><div class="row"><button class="btn ${pin ? 'ghost' : 'primary'}" id="setpin">${pin ? 'Đổi mã PIN' : 'Đặt mã PIN'}</button>${pin ? '<button class="btn ghost" id="nopin">Tắt mã PIN</button>' : ''}</div><p class="hint">PIN chỉ ngăn bấm nhầm, không mã hóa dữ liệu.</p></div></div>`;
  const again = () => paneData(el, alive);
  const erase = async (c) => {
    if (!(await ask({ title: `Xóa toàn bộ dữ liệu của ${nameOf(c)}?`, body: 'Tên, lượt học và câu trả lời của em sẽ bị xóa, không khôi phục được.', ok: 'Xóa', danger: true, mustType: 'XOA' }))) return;
    await removeStudent(c); lan.quietPush(); toast('Đã xóa dữ liệu của em trên máy này.'); again();
  };
  if ($('#erase')) $('#erase').onclick = () => erase($('#code').value);
  $('#erase2').onclick = async () => {
    const c = ((await ask({ title: 'Mã cần xóa', body: 'Ví dụ: HS-07', ok: 'Tiếp tục', input: { label: 'Mã học sinh' } })) || '').toUpperCase();
    if (!c) return; if (!isStudentCode(c)) return toast('Mã phải có dạng HS-01.', 'bad'); erase(c);
  };
  $('#exp').onclick = async () => { const d = { ...(await db.exportResults()), roster: roster() }; download(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }), `ban-sang-${d.device}-${d.exported_at.slice(0, 10)}.json`); };
  $('#imp').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      if (f.size > 20 * 1048576) throw new Error('File quá lớn.');
      let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('File không phải JSON hợp lệ.'); }
      if (d?.format !== 'ban-sang-backup' || d.version !== 1 || !Array.isArray(d.sessions) || !Array.isArray(d.attempts)) throw new Error('Đây không phải file sao lưu của Bản Sáng.');
      const r = await db.mergeResults(d);
      await mergeRoster(d.roster);
      toast(`Đã nhập ${r.sessions} lượt học, ${r.attempts} câu trả lời${r.skipped ? `, bỏ qua ${r.skipped} bản ghi` : ''}.`); again();
    } catch (x) { toast(x.message, 'bad'); }
  };
  $('#cards').onchange = async (e) => { await db.setMeta('cards', +e.target.value); toast('Đã đổi số thẻ.'); };
  if ($('#reset')) $('#reset').onclick = async () => { const [s, b] = $('#rs').value.split('|'); await db.clearProgress(s, b); toast(`${s} sẽ học lại từ đầu.`); again(); };
  $('#setpin').onclick = async () => {
    const p = await ask({ title: 'Đặt mã PIN', body: 'Dùng 4 đến 8 chữ số. Nếu quên, phải xóa dữ liệu trang web trong trình duyệt, nên hãy sao lưu trước.', ok: 'Lưu', input: { label: 'Mã PIN mới', mode: 'numeric' } });
    if (!p) return; if (!/^\d{4,8}$/.test(p)) return toast('PIN cần 4 đến 8 chữ số.', 'bad');
    await db.setMeta('pin', await pinHash(p)); toast('Đã đặt mã PIN.'); again();
  };
  if ($('#nopin')) $('#nopin').onclick = async () => { await db.setMeta('pin', ''); again(); };
}
