// Local Hub cho mạng LAN, không cần Internet, không cần cài thêm thư viện.
// Chạy: node hub/server.mjs   (đổi cổng: PORT=9000 node hub/server.mjs)
import { createServer } from 'node:http';
import { readFile, writeFile, rename, mkdir, readdir, stat } from 'node:fs/promises';
import { join, extname, normalize, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { randomInt, timingSafeEqual } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(here, '..', 'public');
const DATA = process.env.HUB_DATA || join(here, 'data');
const PORT = Number(process.env.PORT || 8080);
const LESSONS = join(DATA, 'lessons'), RESULTS = join(DATA, 'results.json');
await mkdir(LESSONS, { recursive: true });

// Mã giáo viên: cần để xem kết quả cả lớp và phát bài mới. Cố định qua biến HUB_CODE nếu muốn.
const CODE = process.env.HUB_CODE || String(randomInt(100000, 1000000));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf' };

let db = { sessions: {}, attempts: {}, tombstones: {} };
try { db = JSON.parse(await readFile(RESULTS, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('results.json hỏng, dừng lại để không ghi đè:', e.message); process.exit(1); } }
let writing = Promise.resolve();
/** Ghi ra tệp tạm rồi đổi tên, tránh hỏng dữ liệu khi mất điện giữa chừng. */
const persist = () => (writing = writing.catch(() => {}).then(async () => { await writeFile(RESULTS + '.tmp', JSON.stringify(db)); await rename(RESULTS + '.tmp', RESULTS); }));

const code = (v) => /^HS-(?!00$)(\d{2}|[0-9A-Z]{8})$/.test(v), s = (v) => typeof v === 'string' && v.length > 0 && v.length <= 80, n = (v) => Number.isFinite(v) && v >= 0;
const okKey = (v) => s(v) && v !== '__proto__';
const okSession = (r) => r && okKey(r.id) && code(r.student) && s(r.bundle_id) && n(r.ts) && n(r.duration_ms) && typeof r.completed === 'boolean' && !r.demo;
const okAttempt = (r) => r && okKey(r.id) && s(r.session) && code(r.student) && s(r.bundle_id) && s(r.question) && s(r.choice) && typeof r.correct === 'boolean' && n(r.try) && n(r.ts) && !r.demo;

function body(req, max) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > max) { reject(Object.assign(new Error('Dữ liệu quá lớn'), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts)));
    req.on('error', reject);
  });
}
const json = (res, status, v) => { res.writeHead(status, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
const fail = (status, msg) => { throw Object.assign(new Error(msg), { status }); };

const tries = new Map();
function teacher(req) {
  const ip = req.socket.remoteAddress, t = tries.get(ip) || { n: 0, until: 0 };
  if (Date.now() < t.until) fail(429, 'Nhập sai quá nhiều lần, chờ 1 phút');
  const a = Buffer.from(String(req.headers['x-hub-code'] || '')), b = Buffer.from(CODE);
  if (a.length === b.length && timingSafeEqual(a, b)) return void tries.delete(ip);
  if (++t.n >= 5) { t.n = 0; t.until = Date.now() + 60000; }
  tries.set(ip, t);
  fail(401, 'Sai mã giáo viên');
}

async function api(req, res, path) {
  if (path === 'hub' && req.method === 'GET') return json(res, 200, { name: 'ban-sang-hub', version: 1 });
  if (path === 'lessons' && req.method === 'GET') {
    const out = [];
    for (const f of await readdir(LESSONS)) if (f.endsWith('.json')) out.push(JSON.parse(await readFile(join(LESSONS, f), 'utf8')));
    return json(res, 200, out);
  }
  const m = path.match(/^lessons\/([A-Za-z0-9][A-Za-z0-9_-]{2,40})$/);
  if (m && req.method === 'GET') {
    const f = await readFile(join(LESSONS, m[1] + '.zip')).catch(() => fail(404, 'Không có bài này'));
    res.writeHead(200, { 'content-type': 'application/zip', 'cache-control': 'no-store' });
    return res.end(f);
  }
  if (m && req.method === 'POST') {
    teacher(req);
    const version = String(new URL(req.url, 'http://x').searchParams.get('v') || '');
    if (!/^\d+\.\d+\.\d+$/.test(version)) fail(400, 'Thiếu phiên bản');
    const zip = await body(req, 25 * 1024 * 1024);
    if (zip.subarray(0, 2).toString() !== 'PK') fail(400, 'Không phải file ZIP');
    await writeFile(join(LESSONS, m[1] + '.zip.tmp'), zip);
    await rename(join(LESSONS, m[1] + '.zip.tmp'), join(LESSONS, m[1] + '.zip'));
    await writeFile(join(LESSONS, m[1] + '.json'), JSON.stringify({ bundle_id: m[1], bundle_version: version }));
    return json(res, 200, { ok: true });
  }
  if (path === 'tombstones' && req.method === 'GET') return json(res, 200, Object.values(db.tombstones));
  if (path === 'results' && req.method === 'GET') {
    teacher(req);
    return json(res, 200, { sessions: Object.values(db.sessions), attempts: Object.values(db.attempts), tombstones: Object.values(db.tombstones) });
  }
  if (path === 'results' && req.method === 'POST') {
    let d;
    try { d = JSON.parse(await body(req, 5 * 1024 * 1024)); } catch (e) { fail(e.status || 400, e.status ? e.message : 'JSON không hợp lệ'); }
    for (const t of Array.isArray(d.tombstones) ? d.tombstones : []) if (t && code(t.student) && n(t.at) && t.at <= Date.now() + 86400000) {
      db.tombstones[t.student] = { student: t.student, at: Math.max(t.at, db.tombstones[t.student]?.at || 0) };
      for (const k of ['sessions', 'attempts']) for (const r of Object.values(db[k])) if (r.student === t.student && r.ts <= t.at) delete db[k][r.id];
    }
    const alive = (r) => !(db.tombstones[r.student]?.at >= r.ts);
    for (const r of Array.isArray(d.sessions) ? d.sessions : []) if (okSession(r) && alive(r)) db.sessions[r.id] = r;
    for (const r of Array.isArray(d.attempts) ? d.attempts : []) if (okAttempt(r) && alive(r)) db.attempts[r.id] = r;
    await persist();                                    // chỉ báo thành công sau khi đã ghi xuống đĩa
    return json(res, 200, { ok: true });
  }
  fail(404, 'Không có đường dẫn này');
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.startsWith('/api/')) return await api(req, res, path.slice(5));
    if (path === '/teacher' || path === '/teacher/') { res.writeHead(302, { location: '/#/giao-vien' }); return res.end(); }
    const file = normalize(join(PUBLIC, path === '/' ? 'index.html' : path));
    if (!file.startsWith(PUBLIC + sep) || !(await stat(file).catch(() => null))?.isFile()) fail(404, 'Không tìm thấy');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    res.end(await readFile(file));
  } catch (e) {
    if (!res.headersSent) json(res, e.status || (e instanceof URIError ? 400 : 500), { error: e.status ? e.message : 'Lỗi máy chủ' });
    if (!e.status) console.error(e);
  }
}).listen(PORT, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log(`\nBản Sáng Local Hub đang chạy\n  Máy này:          http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Máy cùng mạng:    http://${ip}:${PORT}`));
  console.log(`  Mã giáo viên:     ${CODE}\n  Dữ liệu lưu tại:  ${DATA}\n`);
});
