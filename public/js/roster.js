// Danh sách lớp: tên gọi và nhân vật của từng em. Lưu trong máy (meta "roster"), tách khỏi kết quả học.
import * as db from './db.js';
import { ANIMALS, DUNG, nextAnimal } from './animals.js';
import { sha256js } from './util.js';

let R = { classes: [], students: [], cur: '' };
export const roster = () => R;
export async function loadRoster() { R = clean(await db.meta('roster')) || R; return R; }
const save = () => db.setMeta('roster', R);

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const code = (n = 8) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => ABC[x % 32]).join('');
/** Mã và con vật tính từ lớp và tên: đưa cùng một danh sách vào nhiều máy thì mỗi em vẫn đúng một mã, một con vật. */
const stamp = (key) => { const h = sha256js(new TextEncoder().encode('ban-sang|' + key.toLowerCase())), n = (i) => parseInt(h.slice(i * 2, i * 2 + 2), 16); return { code: Array.from({ length: 8 }, (_, i) => ABC[n(i) % 32]).join(''), animal: n(9) % DUNG.length }; };
/** Tên gọi: bỏ khoảng trắng thừa, tối đa 24 kí tự. */
export const tidy = (v) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 24);

export function clean(d) {
  if (!d || !Array.isArray(d.classes) || !Array.isArray(d.students)) return null;
  const classes = d.classes.filter((c) => c && /^[0-9A-Z]{8}$/.test(c.id) && tidy(c.name)).map((c) => ({ id: c.id, name: tidy(c.name) }));
  const ids = new Set(classes.map((c) => c.id));
  const students = d.students.filter((s) => s && /^HS-[0-9A-Z]{8}$/.test(s.id) && ids.has(s.class) && tidy(s.name))
    .map((s) => ({ id: s.id, name: tidy(s.name), class: s.class, avatar: Number.isInteger(s.avatar) && ANIMALS[s.avatar] ? s.avatar : DUNG[stamp(s.id).animal], ts: +s.ts || 0 }));
  // Em đang giữ con vật đã gộp thì nhận con được giữ lại; bạn cùng lớp dùng con đó rồi thì nhận con khác.
  for (const s of students) {
    const to = ANIMALS[s.avatar].gop;
    if (to === undefined) continue;
    const used = students.filter((x) => x !== s && x.class === s.class).map((x) => x.avatar);
    s.avatar = used.includes(to) || ANIMALS[to].kho ? nextAnimal(used.filter((i) => ANIMALS[i].gop === undefined), to) : to;
  }
  return { classes, students, cur: ids.has(d.cur) ? d.cur : classes[0]?.id || '' };
}

export const find = (id) => R.students.find((s) => s.id === id);
const vi = new Intl.Collator('vi');
export const inClass = (cid) => R.students.filter((s) => s.class === cid).sort((a, b) => vi.compare(a.name, b.name));
export const currentClass = () => R.classes.find((c) => c.id === R.cur) || R.classes[0];

/** Con vật của một mã. */
export function animalOf(id) {
  const s = find(id);
  if (s) return ANIMALS[s.avatar];
  return /^HS-\d{2}$/.test(id) ? ANIMALS[parseInt(id.slice(3), 10) - 1] || ANIMALS[0] : ANIMALS[0];
}
export function nameOf(id) {
  const s = find(id);
  return s ? s.name : /^HS-\d{2}$/.test(id) ? `Thẻ ${animalOf(id).name} (${id})` : `Mã ${id.slice(3)}`;
}

export async function addClass(name) {
  const n = tidy(name);
  if (!n) return null;
  const old = R.classes.find((c) => c.name.toLowerCase() === n.toLowerCase());
  if (old) { R.cur = old.id; await save(); return old; }
  const own = stamp('lop|' + n).code, c = { id: R.classes.some((x) => x.id === own) ? code() : own, name: n };
  R.classes.push(c); R.cur = c.id; await save();
  return c;
}
export async function setClass(id) { R.cur = id; await save(); }
export async function renameClass(id, name) { const c = R.classes.find((x) => x.id === id), n = tidy(name); if (c && n) { c.name = n; await save(); } }

/** Thêm một hay nhiều em. Trùng tên trong lớp thì báo lại để cô thêm chữ phân biệt. Trả về { added, dup } */
export async function addStudents(names, cid) {
  const have = new Set(inClass(cid).map((s) => s.name.toLowerCase())), added = [], dup = [];
  // Con vật chia đều trong lớp, không trùng cho tới khi dùng hết bộ hình.
  const used = inClass(cid).map((s) => s.avatar);
  const spread = (from) => { const i = nextAnimal(used, from); used.push(i); return i; };
  for (const raw of names) {
    const name = tidy(raw);
    if (!name) continue;
    if (have.has(name.toLowerCase())) { dup.push(name); continue; }
    have.add(name.toLowerCase());
    const k = stamp(`${cid}|${name}`), own = 'HS-' + k.code;
    added.push({ id: find(own) ? 'HS-' + code() : own, name, class: cid, avatar: spread(k.animal), ts: Date.now() });
  }
  R.students.push(...added); await save();
  return { added, dup };
}
export async function patch(id, v) { const s = find(id); if (s) { Object.assign(s, v); await save(); } }
/** Xóa em khỏi lớp cùng toàn bộ kết quả học. */
export async function removeStudent(id) {
  await db.eraseStudent(id);
  R.students = R.students.filter((s) => s.id !== id);
  await save();
}
/** Gộp danh sách từ file sao lưu: em đã có thì giữ bản đang có. */
export async function mergeRoster(d) {
  const x = clean(d);
  if (!x) return 0;
  const dead = new Set((await db.all('tombstones')).map((t) => t.student));
  for (const c of x.classes) if (!R.classes.some((y) => y.id === c.id)) R.classes.push(c);
  const add = x.students.filter((s) => !find(s.id) && !dead.has(s.id));
  R.students.push(...add); R.cur ||= x.cur; await save();
  return add.length;
}
