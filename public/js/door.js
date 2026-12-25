// Cửa vào: Học sinh hay Giáo viên, chọn tên, cô nhập tên giúp, chọn nhân vật.
import { $, $$, esc, toast } from './util.js';
import { ANIMALS } from './animals.js';
import { roster, find, inClass, currentClass, setClass, addClass, addStudents, animalOf, patch } from './roster.js';
import { state, go, keepAwake } from './app.js';
import { needTeacher } from './teacher.js';
import * as db from './db.js';
import { reckon } from './rewards.js';

const BACK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export const topline = (to, extra = '') => `<div class="topline"><a class="bic" href="${to}" aria-label="Quay lại">${BACK}</a>${extra}</div>`;

/* ---------- Hai ô lớn ---------- */
export async function door(main) {
  main.innerHTML = `<section class="door"><h1>Em là ai?</h1><div class="squares">
      <a class="square kidsq" href="#/hoc-sinh"><img src="img/hoc-sinh.svg" alt="" width="240" height="170"><b>Học sinh</b></a>
      <a class="square teachsq" href="#/giao-vien"><img src="img/giao-vien.svg" alt="" width="240" height="170"><b>Giáo viên</b></a></div>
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
    ${list.length ? `<div class="kids">${list.map((s) => { const a = animalOf(s.id); return `<button class="kidcard" data-id="${s.id}"><span class="face"${a ? '' : ' data-new'}>${a ? a.svg : '?'}</span><b>${esc(s.name)}</b>${stars(s.id)}</button>`; }).join('')}</div>` : '<p class="note center">Lớp chưa có tên bạn nào. Nhờ cô thầy nhập tên giúp em nhé.</p>'}
    <div class="stack"><a class="btn big ${list.length ? 'ghost' : 'primary'}" href="#/them-ten">Cô thầy nhập tên giúp em</a><a class="btn big ghost" href="#/thu">Học thử, không cần tên</a></div></section>`;
  $$('.kidcard', main).forEach((b) => {
    const a = animalOf(b.dataset.id);
    if (a) $('.face', b).style.background = a.bg;
    b.onclick = () => enter(b.dataset.id);
  });
  $$('.tab', main).forEach((b) => { b.onclick = async () => { await setClass(b.dataset.c); names(main); }; });
}
/** Em đã có nhân vật thì vào học luôn, chưa có thì chọn nhân vật. */
function enter(id) {
  state.pending = id;
  if (!animalOf(id)) return go('#/nhan-vat');
  if (!state.lessons.length) return toast(state.loading ? 'Bài đang tải, em chờ một chút nhé.' : 'Máy chưa có bài học. Nhờ thầy cô nạp bài.', state.loading ? '' : 'bad');
  state.student = id; state.pending = null;
  keepAwake();
  go('#/chon-bai');
}

/* ---------- Em chọn nhân vật ---------- */
export async function pickAnimal(main) {
  const s = find(state.pending);
  if (!s) return go('#/hoc-sinh');
  let cur = -1;
  main.innerHTML = `<section class="names">${topline('#/hoc-sinh', `<span class="chip2">${esc(s.name)}</span>`)}<h1>Em chọn nhân vật nhé!</h1>
    <div class="heroes">${ANIMALS.map((a, i) => `<button class="hero1" data-i="${i}" aria-label="${esc(a.name)}" aria-pressed="false">${a.svg}</button>`).join('')}</div>
    <div class="stack"><button class="btn primary big" id="in" disabled>Vào học</button></div></section>`;
  $$('.hero1', main).forEach((b, i) => {
    b.style.background = ANIMALS[i].bg;
    b.onclick = () => { cur = i; $$('.hero1', main).forEach((x, k) => x.setAttribute('aria-pressed', k === i)); $('#in').disabled = false; };
  });
  $('#in').onclick = async () => { await patch(s.id, { avatar: cur }); enter(s.id); };
}

/* ---------- Cô nhập tên giúp ---------- */
export async function addNames(main, alive) {
  if (!(await needTeacher(main, alive, () => addNames(main, alive)))) return;
  const c = currentClass(), back = state.fromTeacher ? '#/giao-vien' : '#/hoc-sinh';
  let many = !!state.fromTeacher;
  const draw = () => {
    main.innerHTML = `<section class="names form">${topline(back, c ? `<span class="chip2">${esc(c.name)}</span>` : '')}<h1>Thêm học sinh</h1><form>
      <label class="field">Lớp<input id="cls" value="${esc(c?.name || '')}" placeholder="Ví dụ: Lớp 1A" maxlength="24" autocomplete="off" list="clss"></label><datalist id="clss">${roster().classes.map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <label class="field">${many ? 'Tên gọi ở lớp, mỗi dòng một em' : 'Tên gọi ở lớp'}${many ? '<textarea id="nm" rows="8" autocomplete="off"></textarea>' : '<input id="nm" maxlength="24" autocomplete="off">'}</label>
      <p class="hint">Chỉ ghi tên gọi, không ghi họ, ngày sinh. Trùng tên thì thêm một chữ, ví dụ Ngân B.</p>
      <label class="agree"><input type="checkbox" id="yes"><span>Phụ huynh đã đồng ý cho lưu tên gọi và kết quả học</span></label>
      <p class="err" id="ferr" role="alert"></p>
      <div class="stack"><button class="btn primary big">${many ? 'Thêm cả danh sách' : 'Thêm và chọn nhân vật'}</button><button type="button" class="btn ghost big" id="mode">${many ? 'Thêm từng em' : 'Thêm nhiều em một lúc'}</button></div></form></section>`;
    $('#mode').onclick = () => { many = !many; draw(); };
    $('form', main).onsubmit = async (e) => {
      e.preventDefault();
      const err = (t) => { $('#ferr').textContent = t; }, list = $('#nm').value.split(many ? '\n' : /$^/).map((x) => x.trim()).filter(Boolean);
      if (!$('#cls').value.trim()) return err('Cô thầy ghi tên lớp giúp ạ.');
      if (!list.length) return err('Chưa có tên nào.');
      if (!$('#yes').checked) return err('Cần phụ huynh đồng ý rồi mới lưu tên. Chưa có thì cho em học thử, không cần tên.');
      const k = await addClass($('#cls').value), { added, dup } = await addStudents(list, k.id);
      if (dup.length) toast(`Đã có bạn tên ${dup.join(', ')} trong lớp. Thêm một chữ để phân biệt nhé.`, 'bad');
      if (!added.length) return;
      if (many) { if (!dup.length) toast(`Đã thêm ${added.length} em.`); return go(back); }
      state.pending = added[0].id;
      go('#/nhan-vat');
    };
    $(c ? '#nm' : '#cls').focus();
  };
  draw();
}
