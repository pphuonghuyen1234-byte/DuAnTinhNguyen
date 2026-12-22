// Phát âm thanh: ưu tiên tệp trong gói bài học, sau đó mới tới giọng đọc của máy.
import { lessonFile } from './db.js';

let token = 0, current = null;
const urls = new Map();

export function stop() {
  token++;
  if (current) { current.pause(); current = null; }
  globalThis.speechSynthesis?.cancel();
  document.documentElement.classList.remove('speaking');
}
async function urlFor(bundle, path) {
  const k = `${bundle}/${path}`;
  if (!urls.has(k)) {
    const b = await lessonFile(bundle, path);
    if (!b) return null;
    urls.set(k, URL.createObjectURL(b));
  }
  return urls.get(k);
}
export function forget(bundle) {
  for (const [k, u] of urls) if (k.startsWith(bundle + '/')) { players.delete(u); URL.revokeObjectURL(u); urls.delete(k); }
}
export const fileUrl = urlFor;

/* Mỗi tệp có sẵn một thẻ Audio đã nạp, nên bấm là phát ngay, không bị khựng tiếng đầu. */
const players = new Map();
function player(url) {
  let a = players.get(url);
  if (!a) { a = new Audio(); a.preload = 'auto'; a.src = url; a.load(); players.set(url, a); }
  return a;
}
/** Nạp trước âm thanh của cả bài khi học sinh mở bài. */
export async function preload(bundle, paths) {
  for (const p of paths) { const u = p && await urlFor(bundle, p); if (u) player(u); }
}
/** Báo cho giao diện biết đang phát hay đã dừng, để nút loa sáng lên. */
const signal = (on) => document.documentElement.classList.toggle('speaking', on);

function playFile(url, rate, my) {
  return new Promise((resolve) => {
    const a = player(url);
    current = a;
    const done = (ok) => { a.onended = a.onpause = a.onerror = null; if (my === token) signal(false); resolve(ok); };
    a.playbackRate = rate;
    a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;   // đọc chậm mà không méo giọng
    a.onended = () => done(true);
    a.onpause = () => { if (my !== token) done(true); };
    a.onerror = () => { players.delete(url); done(false); };
    if (a.error) { players.delete(url); return done(false); }
    try { a.currentTime = 0; } catch { /* chưa nạp xong thì vốn đang ở đầu tệp */ }
    signal(true);
    a.play().catch((e) => done(e.name === 'AbortError'));
  });
}
function voice(lang) {
  const v = globalThis.speechSynthesis?.getVoices() || [];
  const vi = v.filter((x) => x.lang.slice(0, 2).toLowerCase() === lang);
  return vi.find((x) => x.localService) || vi[0] || null;
}
globalThis.speechSynthesis?.getVoices();   // gọi sớm để trình duyệt nạp danh sách giọng

function speak(text, rate, my, lang) {
  return new Promise((resolve) => {
    const vi = voice(lang);
    if (!vi || !text) return resolve(false);        // không đọc chữ bằng giọng của ngôn ngữ khác
    const u = new SpeechSynthesisUtterance(text);
    u.voice = vi; u.lang = vi.lang; u.rate = rate;
    const guard = setTimeout(() => done(true), 3000 + text.length * 250);
    const done = (ok) => { clearTimeout(guard); resolve(ok); };
    u.onend = () => done(true);
    u.onerror = () => done(my !== token);
    speechSynthesis.speak(u);
  });
}
/** Âm thanh của ứng dụng (tên môn), nằm sẵn trong cache. */
export function playApp(path) { stop(); return playFile(path, 1, token); }
/** Trả về false nếu không có cách nào phát được (giao diện sẽ báo rõ). */
/** slow: bản thu đọc chậm sẵn, rõ hơn nhiều so với để trình duyệt kéo giãn tiếng. */
export async function play({ bundle, path, slow, text, rate = 1, lang = 'vi' }) {
  stop();
  const my = token;
  if (slow && rate < 0.9 && await urlFor(bundle, slow)) {
    if (my !== token) return true;
    if (await playFile(await urlFor(bundle, slow), 1, my)) return true;
  }
  const url = path ? await urlFor(bundle, path) : null;
  if (my !== token) return true;
  if (url && await playFile(url, rate, my)) return true;
  if (my !== token) return true;
  return speak(text, rate, my, lang);
}
/** Chờ, nhưng dừng ngay nếu người dùng bấm dừng. */
export async function pause(ms, alive) {
  const end = Date.now() + ms;
  while (Date.now() < end && alive()) await new Promise((r) => setTimeout(r, 100));
}
