// Đọc danh sách lớp nhà trường gửi: Excel (.xlsx), CSV hoặc dán chữ. Chỉ giữ tên gọi, không giữ họ và các cột khác.
// Phần xử lý chữ là hàm thuần, có test trong tests/listfile.test.mjs.
const low = (v) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const words = (v) => String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\s'.-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
const cap = (w) => w[0].toUpperCase() + w.slice(1).toLowerCase();

/** "1a", "lớp 1A", "LỚP: 1a" -> "Lớp 1A" */
export function className(v) {
  const t = String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim(), m = t.match(/^(?:lớp\s*:?\s*)?(\d{1,2}\s?[\p{L}\d.]{0,4})$/iu);
  return (m ? 'Lớp ' + m[1].replace(/\s/g, '').toUpperCase() : t).slice(0, 24);
}
/** Rút họ tên đầy đủ thành tên gọi trong một lớp: "Nguyễn Bảo An" -> "Bảo An", "Lò Thị Mai" -> "Mai". Trùng thì thêm chữ đầu của họ. */
export function callNames(full, isFull = false) {
  const used = new Set();
  return full.map((v) => {
    const w = words(v).map(cap);
    if (!w.length) return '';
    let rest = w.length >= 3 || (isFull && w.length === 2) ? w.slice(1) : w;
    if (rest.length > 1 && /^(thị|văn)$/i.test(rest[0]) && w.length >= 3) rest = rest.slice(1);
    const base = rest.slice(-2).join(' '), tries = [base];
    if (rest.length < w.length) tries.push(`${base} ${w[0][0]}`);
    for (let i = 2; i < 40; i++) tries.push(`${base} ${i}`);
    const name = tries.find((x) => !used.has(low(x)));
    used.add(low(name));
    return name;
  });
}
const FULL = /^họ[\s,.].*tên/, TEN = /^tên/, HO = /^họ(?!.*tên)/, LOP = /^(tên )?lớp/;
const isName = (v) => { const w = words(v); return w.length > 0 && w.length <= 7 && !/\d/.test(v) && !/[:@/]/.test(v); };
/** rows: bảng chữ của một trang tính. Trả về [{ cls, full, isFull }] */
export function readTable(rows, sheet = '') {
  let h = -1, c = {};
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const r = rows[i].map(low), at = (re) => r.findIndex((x) => re.test(x));
    const k = { full: at(FULL), ten: r.findIndex((x) => TEN.test(x) && !LOP.test(x)), ho: at(HO), lop: at(LOP) };
    if (k.full >= 0 || k.ten >= 0) { h = i; c = k; break; }
  }
  // Tên lớp ghi trên đầu trang, ví dụ "DANH SÁCH LỚP 1A", hoặc là tên trang tính.
  let title = '';
  for (const r of rows.slice(0, h < 0 ? 5 : h)) for (const v of r) { const m = String(v ?? '').normalize('NFC').match(/lớp\s*:?\s*(\d{1,2}\s?[\p{L}\d.]{0,3})(?![\p{L}\d])/iu); if (m && !title) title = m[1]; }
  const fallback = title || (/\d/.test(sheet) && !/^(sheet|trang)/i.test(sheet) ? sheet : '');
  if (h < 0) {                                      // không có dòng tiêu đề: lấy cột có nhiều tên nhất
    const n = Math.max(0, ...rows.map((r) => r.length)), lop = [...Array(n).keys()].find((j) => rows.filter((r) => /^(lớp\s*)?\d{1,2}\s?\p{L}\d?$/iu.test(String(r[j] ?? '').trim())).length > rows.length / 2);
    const score = [...Array(n).keys()].map((j) => (j === lop ? -1 : rows.filter((r) => isName(String(r[j] ?? '')) && !/lớp|danh sách|trường/i.test(r[j])).length));
    c = { full: -1, ten: score.indexOf(Math.max(...score)), ho: -1, lop: lop ?? -1 };
  }
  const out = [];
  for (const r of rows.slice(h + 1)) {
    const g = (j) => (j >= 0 ? String(r[j] ?? '').trim() : ''), split = c.full < 0 && c.ho >= 0;
    const full = split ? `${g(c.ho)} ${g(c.ten)}`.trim() : c.full >= 0 ? g(c.full) : g(c.ten);
    if (!isName(full) || /danh sách|tổng (số|cộng)|giáo viên|trường|^lớp/i.test(full)) continue;
    out.push({ cls: className(g(c.lop) || fallback), full, isFull: split || c.full >= 0 });
  }
  return out;
}
/** Chữ dán vào hoặc file CSV. */
export function readText(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((x) => x.trim()), sep = ['\t', ';', ','].find((s) => lines.filter((l) => l.includes(s)).length > lines.length / 2);
  return readTable(lines.map((l) => (sep ? l.split(sep) : [l.replace(/^\s*\d+\s*[.)-]?\s*/, '')]).map((x) => x.trim().replace(/^"(.*)"$/, '$1'))));
}
/** Gom theo lớp và rút tên gọi: [{ cls, names }] */
export function group(list) {
  const m = new Map();
  for (const x of list) { if (!m.has(x.cls)) m.set(x.cls, []); m.get(x.cls).push(x); }
  return [...m].map(([cls, l]) => ({ cls, names: callNames(l.map((x) => x.full), l.every((x) => x.isFull)) })).sort((a, b) => a.cls.localeCompare(b.cls, 'vi', { numeric: true }));
}

/** Đọc .xlsx ngay trên máy, không gửi file đi đâu. */
async function readXlsx(buf) {
  const { loadZip } = await import('./bundle.js');
  const z = await (await loadZip()).loadAsync(buf), xml = async (p) => { const f = z.file(p); return f && new DOMParser().parseFromString(await f.async('string'), 'application/xml'); };
  const tags = (d, n) => [...d.getElementsByTagNameNS('*', n)], text = (e) => tags(e, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
  const wb = await xml('xl/workbook.xml');
  if (!wb) throw new Error('File này không phải Excel .xlsx.');
  const rel = new Map(tags(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')])), sst = await xml('xl/sharedStrings.xml'), S = sst ? tags(sst, 'si').map(text) : [];
  const out = [];
  for (const s of tags(wb, 'sheet')) {
    const id = [...s.attributes].find((a) => a.localName === 'id' && a.name !== 'sheetId')?.value, t = rel.get(id);
    const d = t && await xml(t.startsWith('/') ? t.slice(1) : 'xl/' + t);
    if (!d) continue;
    const rows = tags(d, 'row').slice(0, 3000).map((r) => { const line = []; for (const c of tags(r, 'c')) { const col = [...(c.getAttribute('r') || '').replace(/\d/g, '')].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1, k = c.getAttribute('t'), v = tags(c, 'v')[0]?.textContent ?? ''; if (col < 40) line[col >= 0 ? col : line.length] = k === 's' ? S[+v] ?? '' : k === 'inlineStr' ? text(c) : v; } return Array.from(line, (x) => x ?? ''); });
    out.push(...readTable(rows, s.getAttribute('name') || ''));
  }
  return out;
}
export async function readFile(file) {
  if (file.size > 5 * 1048576) throw new Error('File lớn hơn 5 MB. Chỉ cần file có cột tên và lớp.');
  if (/\.xlsx$/i.test(file.name)) { try { return group(await readXlsx(await file.arrayBuffer())); } catch (e) { throw new Error(e.message.startsWith('File') ? e.message : 'Không đọc được file Excel này.'); } }
  if (/\.(csv|txt)$/i.test(file.name)) return group(readText(await file.text()));
  throw new Error(/\.xls$/i.test(file.name) ? 'Đây là Excel đời cũ (.xls). Mở ra rồi lưu lại dạng .xlsx giúp mình.' : 'Chỉ nhận file .xlsx hoặc .csv.');
}
