// Hàm dùng chung. Không phụ thuộc thư viện ngoài.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
/** Web thật chặn thuộc tính style viết thẳng trong HTML (CSP), nên ghi vào data-css rồi đặt bằng lệnh. */
export const paint = (root) => { for (const e of root.querySelectorAll('[data-css]')) { e.style.cssText = e.dataset.css; e.removeAttribute('data-css'); } };

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Mọi chữ lấy từ gói bài học hoặc file nhập vào phải qua hàm này trước khi đưa vào HTML. */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** HS-01…HS-99: thẻ học thử. HS-XXXXXXXX: mã ngẫu nhiên của em có tên trong lớp, nên hai máy khác nhau không trùng mã. */
export const isStudentCode = (v) => typeof v === 'string' && /^HS-(?!00$)(\d{2}|[0-9A-Z]{8})$/.test(v);

/** crypto.randomUUID chỉ có trên HTTPS; Local Hub chạy HTTP nên tự tạo mã. */
export function uid() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Date.now().toString(36) + '-' + [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function fmtDuration(ms) {
  if (!ms) return '–';
  return ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))} giây` : `${Math.round(ms / 60000)} phút`;
}
export const fmtDate = (ts) => new Date(ts).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

let toastTimer;
export function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 4500);
}

/** Hộp thoại xác nhận. Trả về true/false; nếu có `mustType` thì phải gõ đúng chuỗi đó. */
export function ask({ title, body, ok = 'Đồng ý', cancel = 'Để sau', danger = false, mustType = '', input = null }) {
  return new Promise((resolve) => {
    const d = $('#dialog');
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><p>${esc(body)}</p>
      ${mustType ? `<label class="field">Gõ <b>${esc(mustType)}</b> để xác nhận<input id="dlg-in" autocomplete="off" autocapitalize="characters"></label>` : ''}
      ${input ? `<label class="field">${esc(input.label)}<input id="dlg-in" inputmode="${input.mode || 'text'}" type="${input.type || 'text'}" autocomplete="off"></label>` : ''}
      <div class="row end"><button type="button" class="btn ghost" id="dlg-no">${esc(cancel)}</button>
      <button type="submit" class="btn ${danger ? 'danger' : 'primary'}" id="dlg-ok">${esc(ok)}</button></div></form>`;
    const inp = $('#dlg-in', d), okBtn = $('#dlg-ok', d);
    let result = input ? null : false;
    if (mustType) {
      okBtn.disabled = true;
      inp.oninput = () => { okBtn.disabled = inp.value.trim().toUpperCase() !== mustType.toUpperCase(); };
    }
    $('form', d).onsubmit = (e) => { e.preventDefault(); if (okBtn.disabled) return; result = input ? inp.value.trim() : true; d.close(); };
    $('#dlg-no', d).onclick = () => d.close();
    d.onclose = () => resolve(result);
    d.showModal();
    inp?.focus();
  });
}

/* ---------- SHA-256 ----------
   crypto.subtle bị trình duyệt tắt khi trang chạy HTTP (trường hợp Local Hub trong mạng LAN),
   nên có bản JS thuần để việc kiểm tra gói luôn hoạt động. */
const K = new Uint32Array(64), H0 = new Uint32Array(8);
{
  let n = 0;
  const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let c = 2; n < 64; c++) {
    let prime = true;
    for (let i = 2; i * i <= c; i++) if (c % i === 0) { prime = false; break; }
    if (!prime) continue;
    if (n < 8) H0[n] = frac(Math.sqrt(c));
    K[n++] = frac(Math.cbrt(c));
  }
}
export function sha256js(bytes) {
  const len = bytes.length, total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor(len / 536870912));
  dv.setUint32(total - 4, (len << 3) >>> 0);
  const h = new Uint32Array(H0), w = new Uint32Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10));
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
  }
  return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}
export async function sha256(bytes) {
  if (globalThis.crypto?.subtle) {
    const d = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  return sha256js(bytes);
}
