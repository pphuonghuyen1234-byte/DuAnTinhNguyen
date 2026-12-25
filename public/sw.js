// Service worker: cache vỏ ứng dụng (bài học nằm trong IndexedDB), ưu tiên cache để chạy không cần mạng.
/* BUILD:START (npm run build tự ghi lại phần này) */
const REV = 'fa1f8ab441e7';
const FILES = [
 "./",
 "assets/illustrations/dai-dien/cao-nho.webp",
 "assets/illustrations/dai-dien/chim-se.webp",
 "assets/illustrations/dai-dien/cu-nho.webp",
 "assets/illustrations/dai-dien/gau-nau.webp",
 "assets/illustrations/dai-dien/ho-con.webp",
 "assets/illustrations/dai-dien/huou-con.webp",
 "assets/illustrations/dai-dien/khi-con.webp",
 "assets/illustrations/dai-dien/nhim-nho.webp",
 "assets/illustrations/dai-dien/rua-con.webp",
 "assets/illustrations/dai-dien/soc-nho.webp",
 "assets/illustrations/dai-dien/tho-trang.webp",
 "assets/illustrations/dai-dien/voi-con.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/bo-nong.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/chim-cong.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/chim-tu-cang.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/chuot-tui.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/cuu-bong.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/dai-bang.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/ha-ma-tim.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/khung-long.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/ngong-trang.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/oc-sen.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/qua.webp",
 "assets/illustrations/dong-vat/chim-va-thu-hoang-da/voi-hong.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/bach-tuoc.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-heo.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-ho-kinh.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-kiem.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-map.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-ngua.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-noc.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-soc.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-tim.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-vang.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-voi.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-xanh-bien.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ca-xanh-la.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/cua-do.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/ech-vay-tay.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/mooc.webp",
 "assets/illustrations/dong-vat/duoi-nuoc-va-bien/tom-hum.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/bo-sua.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/cho-vang.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/ga-mai.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/ga-no.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/lon-hong.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/meo-den.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/meo-nau.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/ngua-nau.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/ngua-van.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/te-giac.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/tho-nau.webp",
 "assets/illustrations/dong-vat/nong-trai-va-thu-nuoi/vit-co-xanh.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/ga-con-nhay.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/gau-meo.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/gau-trang.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/gau-truc.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/giun-tim.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/hai-ly.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/huou-cao-co.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/khi-dot.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/muc-tim.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/ran-xanh.webp",
 "assets/illustrations/dong-vat/thu-rung-va-tu-nhien/rong-xanh.webp",
 "assets/illustrations/mon-hoc/ky-nang-song.webp",
 "assets/illustrations/mon-hoc/tieng-anh.webp",
 "assets/illustrations/mon-hoc/tieng-viet.webp",
 "assets/illustrations/mon-hoc/toan.webp",
 "assets/illustrations/mon-hoc/vui-kham-pha.webp",
 "assets/illustrations/trang-dau/co-giao.webp",
 "assets/illustrations/trang-dau/hai-em.webp",
 "audio/cham-hinh.mp3",
 "audio/khen1.mp3",
 "audio/ky-nang-song.mp3",
 "audio/tieng-anh.mp3",
 "audio/tieng-viet.mp3",
 "audio/toan.mp3",
 "audio/vui-kham-pha.mp3",
 "css/app.css",
 "fonts/be-vietnam-pro-latin-400-normal.woff2",
 "fonts/be-vietnam-pro-latin-600-normal.woff2",
 "fonts/be-vietnam-pro-latin-700-normal.woff2",
 "fonts/be-vietnam-pro-latin-800-normal.woff2",
 "fonts/be-vietnam-pro-vietnamese-400-normal.woff2",
 "fonts/be-vietnam-pro-vietnamese-600-normal.woff2",
 "fonts/be-vietnam-pro-vietnamese-700-normal.woff2",
 "fonts/be-vietnam-pro-vietnamese-800-normal.woff2",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "js/about.js",
 "js/animals.js",
 "js/app.js",
 "js/audio.js",
 "js/bundle.js",
 "js/db.js",
 "js/door.js",
 "js/fireworks.js",
 "js/game.js",
 "js/insight.js",
 "js/lan.js",
 "js/listfile.js",
 "js/monitor.js",
 "js/report.js",
 "js/rewards.js",
 "js/roster.js",
 "js/scene.js",
 "js/student.js",
 "js/subjects.js",
 "js/teacher.js",
 "js/util.js",
 "js/vendor/jszip.min.js",
 "js/xlsx.js",
 "manifest.json",
 "sample-lessons/index.json"
];
/* BUILD:END */
const CACHE = 'ban-sang-' + REV;

self.addEventListener('install', (e) => {
  // addAll thất bại một tệp là hủy cả bản cài, nên không bao giờ có trạng thái "offline một nửa".
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ban-sang-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Không tự thay bản đang chạy giữa buổi học; chờ người dùng bấm "Cập nhật".
self.addEventListener('message', (e) => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== scope.origin || url.pathname.startsWith(scope.pathname + 'api/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
