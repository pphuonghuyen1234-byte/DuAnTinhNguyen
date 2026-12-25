// Gói toàn bộ web thành MỘT file HTML mở trực tiếp được (không cần máy chủ): node scripts/onefile.mjs <đường dẫn esbuild> <file ra>
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
const [, , esb, out] = process.argv, PUB = new URL('../public', import.meta.url).pathname;
const { build } = await import(pathToFileURL(esb).href);
const MIME = { mp3: 'audio/mpeg', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', json: 'application/json', pdf: 'application/pdf', woff2: 'font/woff2' };
const mime = (p) => MIME[p.split('.').pop()] || 'application/octet-stream', b64 = async (p) => (await readFile(join(PUB, p))).toString('base64');
const walk = async (d) => (await Promise.all((await readdir(join(PUB, d), { withFileTypes: true })).map((e) => (e.isDirectory() ? walk(join(d, e.name)) : [relative(PUB, join(PUB, d, e.name))])))).flat();
const files = {};
for (const p of [...await walk('sample-lessons'), ...await walk('audio')]) files[p] = await b64(p);
let css = await readFile(join(PUB, 'css/app.css'), 'utf8');
for (const m of new Set(css.match(/\.\.\/fonts\/[\w-]+\.woff2/g))) css = css.replaceAll(m, `data:font/woff2;base64,${await b64(m.slice(3))}`);
let js = (await build({ entryPoints: [join(PUB, 'js/app.js')], bundle: true, format: 'iife', minify: true, write: false, charset: 'utf8' })).outputFiles[0].text;
for (const p of await walk('assets')) js = js.replaceAll(p, `data:${mime(p)};base64,${await b64(p)}`);
const zip = await readFile(join(PUB, 'js/vendor/jszip.min.js'), 'utf8');
const safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const shim = `(()=>{const F=JSON.parse(document.getElementById('files').textContent),T=${JSON.stringify(MIME)},real=globalThis.fetch;globalThis.ONE_FILE=true;
globalThis.fetch=(u,o)=>{const p=String(u.url||u).replace(/^\\.\\//,'').split('?')[0];if(p in F){const s=atob(F[p]),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return Promise.resolve(new Response(b,{headers:{'content-type':T[p.split('.').pop()]||'application/octet-stream'}}))}
return /^https?:/.test(location.protocol)||/^(https?|blob|data):/.test(p)?real(u,o):Promise.reject(new TypeError('Bản một file không có mạng nội bộ'))}})();`;
let html = await readFile(join(PUB, 'index.html'), 'utf8');
const icon = `data:image/png;base64,${await b64('icons/icon-192.png')}`;
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '').replaceAll('icons/icon-192.png', () => icon)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script type="application/json" id="files">${JSON.stringify(files)}</script>\n<script>${safe(zip)}</script>\n<script>${safe(shim)}</script>\n<script>${safe(js)}</script>`);
await writeFile(out, html);
console.log(out, (html.length / 1048576).toFixed(1) + ' MB,', Object.keys(files).length, 'tệp nhúng');
