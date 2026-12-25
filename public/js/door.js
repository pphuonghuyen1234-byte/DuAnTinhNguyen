// Cửa vào: Học sinh hay Giáo viên, em chọn tên, cô đưa danh sách lớp.
import { $, $$, esc, toast, download } from './util.js';
import { xlsx } from './xlsx.js';
import { readFile, readText, group, className } from './listfile.js';
import { roster, inClass, currentClass, setClass, addClass, addStudents, animalOf } from './roster.js';
import { state, go, keepAwake } from './app.js';
import { needTeacher } from './teacher.js';
import * as db from './db.js';
import { reckon } from './rewards.js';

const BACK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export const topline = (to, extra = '') => `<div class="topline"><a class="bic" href="${to}" aria-label="Quay lại">${BACK}</a>${extra}</div>`;

/* ---------- Hai ô lớn ---------- */
export async function door(main) {
  main.innerHTML = `<section class="door"><h1>Em là ai?</h1><div class="squares">
      <a class="square kidsq" href="#/hoc-sinh"><img src="assets/illustrations/trang-dau/hoc-sinh.webp" alt="" width="717" height="655"><b>Học sinh</b></a>
      <a class="square teachsq" href="#/giao-vien"><img src="assets/illustrations/trang-dau/giao-vien.webp" alt="" width="726" height="658"><b>Giáo viên</b></a></div>
    <nav class="foot"><a href="#/gioi-thieu">Về Bản Sáng</a></nav></section>`;
}

/* ---------- Em tên gì? ---------- */
export async function names(main, alive = () => true) {
  const c = currentClass(), list = c ? inClass(c.id) : [], many = roster().classes.length > 1;
  const ses = await db.all('sessions'), att = await db.all('attempts'), stars = (id) => { const n = reckon(id, ses, att).stars; return n ? `<small><svg class="sao s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700 5.700 21.100l1.300-7L1.800 9.200l7.100-.9z"/></svg> ${n}</small>` : ''; };
  if (!alive()) return;
  main.innerHTML = `<section class="names">${topline('#/', c && !many ? `<span class="chip2">${esc(c.name)}</span>` : '')}
    ${many ? `<div class="tabs center" role="group" aria-label="Lớp">${roster().classes.map((x) => `<button class="tab" data-c="${x.id}" aria-pressed="${x === c}">${esc(x.name)}</button>`).join('')}</div>` : ''}
    <h1>Em tên gì?</h1>
    ${list.length ? `<div class="kids">${list.map((s) => { const a = animalOf(s.id); return `<button class="kidcard" data-id="${s.id}"><span class="face">${a.svg}</span><b>${esc(s.name)}</b>${stars(s.id)}</button>`; }).join('')}</div>` : '<p class="note center">Lớp chưa có tên bạn nào. Nhờ cô thầy nhập tên giúp em nhé.</p>'}
    <div class="stack"><a class="btn big ${list.length ? 'ghost' : 'primary'}" href="#/them-ten">Không thấy tên em</a><a class="btn big ghost" href="#/thu">Học thử, không cần tên</a></div></section>`;
  $$('.kidcard', main).forEach((b) => {
    const a = animalOf(b.dataset.id);
    $('.face', b).style.background = a.bg;
    b.onclick = () => enter(b.dataset.id);
  });
  $$('.tab', main).forEach((b) => { b.onclick = async () => { await setClass(b.dataset.c); names(main); }; });
}
/** Chọn tên là vào học luôn, con vật đã được gán sẵn. */
function enter(id) {
  if (!state.lessons.length) return toast(state.loading ? 'Bài đang tải, em chờ một chút nhé.' : 'Máy chưa có bài học. Nhờ thầy cô nạp bài.', state.loading ? '' : 'bad');
  state.student = id;
  keepAwake();
  go('#/chon-bai');
}

/* ---------- Danh sách lớp: đưa file, dán, hoặc nhập từng em ---------- */
export async function addNames(main, alive) {
  if (!(await needTeacher(main, alive, () => addNames(main, alive)))) return;
  const c = currentClass(), back = state.fromTeacher ? '#/giao-vien' : '#/hoc-sinh';
  const agree = (t) => `<label class="agree"><input type="checkbox" id="yes"><span>${t}</span></label><p class="err" id="ferr" role="alert"></p>`;
  const err = (t) => { $('#ferr').textContent = t; $('#ferr').scrollIntoView({ block: 'center' }); };
  const single = () => {
    main.innerHTML = `<section class="names form">${topline(back)}<h1>Thêm một em</h1><form>
      <label class="field">Lớp<input id="cls" value="${esc(c?.name || '')}" placeholder="Ví dụ: Lớp 1A" maxlength="24" autocomplete="off" list="clss"></label><datalist id="clss">${roster().classes.map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <label class="field">Tên gọi ở lớp<input id="nm" maxlength="24" autocomplete="off"></label>
      <p class="hint">Chỉ ghi tên gọi, không ghi họ, ngày sinh. Trùng tên thì thêm một chữ, ví dụ Ngân B.</p>
      ${agree('Phụ huynh đã đồng ý cho lưu tên gọi và kết quả học')}
      <div class="stack"><button class="btn primary big">${state.fromTeacher ? 'Thêm em này' : 'Thêm và vào học'}</button><button type="button" class="btn ghost big" id="mode">Đưa danh sách cả lớp</button></div></form></section>`;
    $('#mode').onclick = many;
    $('form', main).onsubmit = async (e) => {
      e.preventDefault();
      if (!$('#cls').value.trim()) return err('Cô thầy ghi tên lớp giúp ạ.');
      if (!$('#nm').value.trim()) return err('Chưa có tên.');
      if (!$('#yes').checked) return err('Cần phụ huynh đồng ý rồi mới lưu tên. Chưa có thì cho em học thử, không cần tên.');
      const k = await addClass(className($('#cls').value)), { added, dup } = await addStudents([$('#nm').value], k.id);
      if (dup.length) return err(`Lớp đã có bạn tên ${dup[0]}. Thêm một chữ để phân biệt nhé.`);
      if (state.fromTeacher) { toast(`Đã thêm ${added[0].name}.`); return go(back); }
      enter(added[0].id);
    };
    $(c ? '#nm' : '#cls').focus();
  };
  const many = () => {
    main.innerHTML = `<section class="names form">${topline(back)}<h1>Danh sách nhà trường gửi</h1><form>
      <p>Chọn file Excel có cột <b>Họ và tên</b> và cột <b>Lớp</b>. Một file có nhiều lớp cũng được.</p>
      <div class="stack"><label class="btn primary big file">Chọn file Excel<input type="file" id="lf" accept=".xlsx,.csv,.txt"></label><button type="button" class="btn ghost" id="tpl">Tải file mẫu</button></div>
      <label class="field">Hoặc dán danh sách vào đây, mỗi dòng một em<textarea id="nm" rows="5" autocomplete="off"></textarea></label>
      <p class="err" id="ferr" role="alert"></p>
      <div class="stack"><button class="btn ghost big">Xem danh sách đã dán</button><button type="button" class="btn ghost big" id="mode">Thêm từng em</button></div>
      <p class="hint">Web chỉ giữ tên gọi và lớp. Họ, ngày sinh, địa chỉ trong file bị bỏ qua, file không gửi đi đâu.</p></form></section>`;
    $('#mode').onclick = single;
    $('#tpl').onclick = async () => download(await xlsx([{ name: 'Danh sách', widths: [8, 30, 10], rows: [['STT', 'Họ và tên', 'Lớp'], [1, 'Nguyễn Bảo An', '1A'], [2, 'Lò Thị Mai', '1A'], [3, 'Giàng A Páo', '1B']] }]), 'Mau danh sach lop.xlsx');
    $('#lf').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try { const g = await readFile(f); if (!g.length) return err('Không tìm thấy tên nào trong file. Thử file mẫu giúp mình.'); preview(g); } catch (x) { err(x.message); }
    };
    $('form', main).onsubmit = (e) => { e.preventDefault(); const g = group(readText($('#nm').value)); if (!g.length) return err('Chưa có tên nào.'); preview(g); };
  };
  /** Cô xem lại, sửa được trước khi lưu. */
  const preview = (gs) => {
    const count = () => $$('.cls1 textarea', main).reduce((n, t) => n + t.value.split('\n').filter((x) => x.trim()).length, 0), label = () => { $('#sv').textContent = `Lưu ${count()} em`; };
    main.innerHTML = `<section class="names form">${topline(back)}<h1>Xem lại danh sách</h1><form>
      <p>Đã rút thành tên gọi, em trùng tên có thêm một chữ. Cô thầy sửa trực tiếp được, mỗi dòng một em.</p>
      ${gs.map((g) => `<div class="cls1"><label class="field">Lớp<input value="${esc(g.cls || c?.name || '')}" placeholder="Ví dụ: Lớp 1A" maxlength="24" autocomplete="off"></label><label class="field">${g.names.length} em<textarea rows="${Math.min(g.names.length + 1, 14)}" autocomplete="off">${esc(g.names.join('\n'))}</textarea></label></div>`).join('')}
      ${agree('Nhà trường đã có sự đồng ý của phụ huynh các em trong danh sách này')}
      <div class="stack"><button class="btn primary big" id="sv"></button><button type="button" class="btn ghost big" id="again">Chọn file khác</button></div></form></section>`;
    label(); main.oninput = () => { if ($('#sv')) label(); };
    $('#again').onclick = many;
    $('form', main).onsubmit = async (e) => {
      e.preventDefault();
      const box = $$('.cls1', main).map((b) => ({ cls: className($('input', b).value), names: $('textarea', b).value.split('\n').map((x) => x.trim()).filter(Boolean) })).filter((x) => x.names.length);
      if (!box.length) return err('Danh sách đang trống.');
      if (box.some((x) => !x.cls)) return err('Còn lớp chưa có tên lớp.');
      if (!$('#yes').checked) return err('Cần có sự đồng ý của phụ huynh rồi mới lưu tên.');
      let add = 0, had = 0, first;
      for (const x of box) { const k = await addClass(x.cls), r = await addStudents(x.names, k.id); first ||= k; add += r.added.length; had += r.dup.length; }
      await setClass(first.id);
      toast(`Đã thêm ${add} em vào ${box.length} lớp.${had ? ` ${had} em đã có sẵn nên giữ nguyên.` : ''}`);
      go(back);
    };
    scrollTo(0, 0);
  };
  if (state.fromTeacher) many(); else single();
}
