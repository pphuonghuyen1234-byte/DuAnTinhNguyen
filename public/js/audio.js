// Phát âm thanh: ưu tiên tệp trong gói bài học, sau đó mới tới giọng đọc của máy.
// Cả ứng dụng dùng MỘT bộ phát (Web Audio). iPhone chỉ cho một thẻ audio phát khi vừa có người chạm vào,
// nên nếu mỗi tiếng dùng một thẻ riêng thì tiếng tự đọc và câu thứ hai hay bị chặn. Bộ phát chung chỉ cần mở khóa một lần.
import { lessonFile } from './db.js';

let token = 0, current = null;
const signal = (on) => document.documentElement.classList.toggle('speaking', on);   // để nút loa sáng lên

/* ---------- Bộ phát chung ---------- */
const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
let ctx = null;
function context() {
  if (!ctx && Ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* máy cũ không có */ }   // iPhone gạt nút im lặng vẫn nghe được bài
    ctx = new Ctx();
  }
  return ctx;
}
/** Bộ phát đã sẵn sàng chưa. Chưa ai chạm màn hình thì trình duyệt không cho phát, chờ tối đa 0,6 giây. */
async function awake() {
  const c = context();
  if (!c) return false;
  if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
  return c.state === 'running';
}
// Mở khóa ở lần chạm đầu tiên, và mở lại khi quay về từ ứng dụng khác hoặc sau cuộc gọi.
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => { const c = context(); if (c && c.state !== 'running') c.resume().catch(() => {}); }, { capture: true, passive: true });

export function stop() {
  token++;
  if (current) { const c = current; current = null; c(); }
  globalThis.speechSynthesis?.cancel();
  signal(false);
}

/* ---------- Tệp ---------- */
const urls = new Map();
export async function fileUrl(bundle, path) {
  const k = `${bundle}/${path}`;
  if (!urls.has(k)) {
    const b = await lessonFile(bundle, path);
    if (!b) return null;
    urls.set(k, URL.createObjectURL(b));
  }
  return urls.get(k);
}
export function forget(bundle) {
  for (const [k, u] of urls) if (k.startsWith(bundle + '/')) { URL.revokeObjectURL(u); urls.delete(k); }
  for (const k of [...buffers.keys()]) if (k.startsWith(bundle + '/')) buffers.delete(k);
}

/* Tiếng đã giải mã, giữ tối đa 90 đoạn gần nhất để máy yếu không đầy bộ nhớ. */
const buffers = new Map();
const KEEP = 90;
function buffer(key, load) {
  let p = buffers.get(key);
  if (p) buffers.delete(key);
  else {
    p = (async () => {
      const data = await load();
      if (!data) return null;
      const c = context();
      return new Promise((ok, no) => { const r = c.decodeAudioData(data, ok, no); r?.catch?.(() => {}); });   // dạng gọi cũ để Safari đời trước vẫn chạy
    })().catch(() => null).then((b) => { if (!b) buffers.delete(key); return b; });
  }
  buffers.set(key, p);
  while (buffers.size > KEEP) buffers.delete(buffers.keys().next().value);
  return p;
}
const lessonBuffer = (bundle, path) => buffer(`${bundle}/${path}`, async () => (await lessonFile(bundle, path))?.arrayBuffer());

/** Nạp trước âm thanh của bài khi học sinh mở bài, nên bấm là phát ngay. */
export async function preload(bundle, paths) {
  if (!context()) return;
  for (const p of new Set(paths.filter(Boolean).slice(0, KEEP - 10))) await lessonBuffer(bundle, p);
}

/** Phát một đoạn. Trả về khi đọc xong hoặc bị dừng. */
function playBuffer(buf, my) {
  return new Promise((resolve) => {
    const src = ctx.createBufferSource();
    let over = false, guard;
    const done = () => { if (over) return; over = true; clearTimeout(guard); src.onended = null; if (my === token) { current = null; signal(false); } resolve(true); };
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = done;
    guard = setTimeout(done, buf.duration * 1000 + 1500);   // có cuộc gọi xen vào thì vẫn không kẹt
    current = () => { try { src.stop(); } catch { /* đã dừng */ } src.disconnect(); done(); };
    signal(true);
    src.start();
  });
}

/* Dự phòng cho máy không có Web Audio: một thẻ audio dùng chung. */
let tag = null;
function playTag(url, rate, my) {
  return new Promise((resolve) => {
    const a = tag ||= new Audio();
    const done = (ok) => { a.onended = a.onerror = null; if (my === token) { current = null; signal(false); } resolve(ok); };
    a.onended = () => done(true);
    a.onerror = () => done(false);
    current = () => { a.pause(); done(true); };
    a.src = url;
    a.playbackRate = rate;
    signal(true);
    a.play().catch((e) => { if (my === token) done(e.name === 'AbortError'); });
  });
}

/* ---------- Giọng đọc của máy (chỉ khi bài thiếu tệp) ---------- */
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

/** Tiếng pháo nổ nhỏ, tự tạo nên không cần tệp. Phát chồng dưới lời khen, không ngắt lời đang đọc. */
export function bang() {
  if (!ctx || ctx.state !== 'running') return;
  const n = Math.floor(ctx.sampleRate * .35), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 7);
  const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = b; low.type = 'lowpass'; low.frequency.value = 900; g.gain.value = .16;
  src.connect(low); low.connect(g); g.connect(ctx.destination); src.start();
}
/** Âm thanh của ứng dụng (tên môn, nằm sẵn trong cache. */
export async function playApp(path) {
  stop();
  const my = token;
  if (!Ctx) return playTag(path, 1, my);
  const [ready, buf] = await Promise.all([awake(), buffer(path, async () => { const r = await fetch(path); return r.ok ? r.arrayBuffer() : null; })]);
  if (my !== token || !ready || !buf) return true;
  return playBuffer(buf, my);
}
/** Trả về false nếu không có cách nào phát được (giao diện sẽ báo rõ).
 *  slow: bản thu đọc chậm sẵn, dùng khi rate dưới 0,9. */
export async function play({ bundle, path, slow, text, rate = 1, lang = 'vi' }) {
  stop();
  const my = token;
  if (Ctx) {
    const ready = await awake();
    if (my !== token) return true;
    if (!ready) return true;                       // chưa ai chạm màn hình: im lặng, em bấm loa là nghe
    for (const p of rate < 0.9 && slow ? [slow, path] : [path]) {
      const buf = p && await lessonBuffer(bundle, p);
      if (my !== token) return true;
      if (buf) return playBuffer(buf, my);
    }
  }
  // Không giải mã được bằng Web Audio thì thử thẻ audio, rồi tới giọng của máy.
  const url = path ? await fileUrl(bundle, path) : null;
  if (my !== token) return true;
  if (url && await playTag(url, rate, my)) return true;
  if (my !== token) return true;
  return speak(text, rate, my, lang);
}
/** Chờ, nhưng dừng ngay nếu người dùng bấm dừng. */
export async function pause(ms, alive) {
  const end = Date.now() + ms;
  while (Date.now() < end && alive()) await new Promise((r) => setTimeout(r, 50));
}
