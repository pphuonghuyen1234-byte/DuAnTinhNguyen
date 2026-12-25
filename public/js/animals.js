// Con vật đại diện. Hình do nhóm Bản Sáng gửi, đã cắt nền.
// Mỗi em lưu SỐ THỨ TỰ của con vật trong danh sách này: chỉ thêm vào cuối, không đổi chỗ, không xóa giữa chừng.
export const MUC = ['Động vật dưới nước và biển', 'Chim và thú hoang dã', 'Thú rừng và động vật tự nhiên', 'Động vật nông trại và thú nuôi'];
const THU_MUC = ['duoi-nuoc-va-bien', 'chim-va-thu-hoang-da', 'thu-rung-va-tu-nhien', 'nong-trai-va-thu-nuoi'];
const pic = (src) => `<img class="av" src="${src}" alt="" draggable="false">`;
export const ANIMALS = [
  { name: 'Gấu Nâu', bg: '#edd7c0', svg: pic('assets/illustrations/dai-dien/gau-nau.webp'), muc: 2, loai: 'gau' },
  { name: 'Chim Sẻ', bg: '#d5e8f4', svg: pic('assets/illustrations/dai-dien/chim-se.webp'), muc: 1, loai: 'chim-se' },
  { name: 'Sóc Nhỏ', bg: '#fbdeb6', svg: pic('assets/illustrations/dai-dien/soc-nho.webp'), muc: 2, loai: 'soc' },
  { name: 'Thỏ Trắng', bg: '#e3e7e6', svg: pic('assets/illustrations/dai-dien/tho-trang.webp'), muc: 3, loai: 'tho' },
  { name: 'Hươu Con', bg: '#f9eabe', svg: pic('assets/illustrations/dai-dien/huou-con.webp'), muc: 1, loai: 'huou' },
  { name: 'Voi Con', bg: '#d9e1ec', svg: pic('assets/illustrations/dai-dien/voi-con.webp'), muc: 1, loai: 'voi' },
  { name: 'Nhím Nhỏ', bg: '#e9dccc', svg: pic('assets/illustrations/dai-dien/nhim-nho.webp'), muc: 2, loai: 'nhim' },
  { name: 'Hổ Con', bg: '#fee8ae', svg: pic('assets/illustrations/dai-dien/ho-con.webp'), muc: 2, loai: 'ho' },
  { name: 'Cáo Nhỏ', bg: '#fedac0', svg: pic('assets/illustrations/dai-dien/cao-nho.webp'), muc: 2, loai: 'cao' },
  { name: 'Rùa Con', bg: '#dbeacb', svg: pic('assets/illustrations/dai-dien/rua-con.webp'), muc: 0, loai: 'rua' },
  { name: 'Cú Nhỏ', bg: '#e5d8ec', svg: pic('assets/illustrations/dai-dien/cu-nho.webp'), muc: 1, loai: 'cu' },
  { name: 'Khỉ Con', bg: '#eedcc4', svg: pic('assets/illustrations/dai-dien/khi-con.webp'), muc: 2, loai: 'khi' },
];
/** 12 thẻ đầu dùng cho Học thử, khi chưa có danh sách lớp. */
export const GUEST = ANIMALS.slice(0, 12);

// Bộ hình dự trữ, chia 4 mục như ảnh nhóm gửi: tên tệp, tên gọi, loài, màu nền.
// Số 0 ở cuối: chỉ lưu trong kho, không tự gán cho em (tên con vật dễ bị bạn đem ra trêu).
const KHO = [
  [
    ['ca-ho-kinh', 'Cá Hổ Kình', 'ca-kinh', '#FFE3A8'], ['ech-vay-tay', 'Ếch Xanh', 'ech', '#CFE6F5'], ['cua-do', 'Cua Đỏ', 'cua', '#CDEBE2'],
    ['rua-nau', 'Rùa Nâu', 'rua', '#CFE6F5'], ['ca-soc', 'Cá Sọc', 'ca-soc', '#CDEBE2'], ['ca-xanh-la', 'Cá Xanh Lá', 'ca', '#E3DAF1'],
    ['mooc', 'Moóc Nâu', 'mooc', '#CDEBE2'], ['bach-tuoc', 'Bạch Tuộc', 'bach-tuoc', '#CFE6F5'], ['ech-ngoi', 'Ếch Cốm', 'ech', '#E3DAF1'],
    ['ca-heo', 'Cá Heo', 'ca-heo', '#D9EBC9'], ['ca-noc', 'Cá Nóc', 'ca-noc', '#E9EDC3'], ['ca-ngua', 'Cá Ngựa', 'ca-ngua', '#D9EBC9'],
    ['rua-xanh', 'Rùa Biển', 'rua', '#F8D5DC'], ['ca-tim', 'Cá Tím', 'ca', '#E9EDC3'], ['ca-xanh-bien', 'Cá Xanh Biển', 'ca', '#D9EBC9'],
    ['ca-voi', 'Cá Voi', 'ca-voi', '#FFE3A8'], ['tom-hum', 'Tôm Hùm', 'tom', '#CDEBE2'], ['ca-vang', 'Cá Vàng', 'ca-vang', '#CFE6F5'],
    ['ca-map', 'Cá Mập', 'ca-map', '#FFE3A8'], ['ca-kiem', 'Cá Kiếm', 'ca-kiem', '#F8D5DC'],
  ],
  [
    ['oc-sen', 'Ốc Sên', 'oc', '#CDEBE2', 0], ['ha-ma-tim', 'Hà Mã Tím', 'ha-ma', '#E9EDC3', 0], ['bo-nong', 'Bồ Nông', 'bo-nong', '#CDEBE2'],
    ['cuu-bong', 'Cừu Bông', 'cuu', '#CFE6F5'], ['gau-ngoi', 'Gấu Mật', 'gau', '#CDEBE2'], ['chim-cong', 'Chim Công', 'cong', '#FCDCC4'],
    ['cu-meo', 'Cú Mèo', 'cu', '#CDEBE2'], ['dai-bang', 'Đại Bàng', 'dai-bang', '#E3DAF1'], ['qua', 'Quạ Đen', 'qua', '#FFE3A8', 0],
    ['khung-long', 'Khủng Long', 'khung-long', '#CFE6F5'], ['chim-tu-cang', 'Chim Tu Căng', 'tu-cang', '#FCDCC4'], ['huou-sung', 'Hươu Sừng', 'huou', '#E3DAF1'],
    ['chuot-tui', 'Chuột Túi', 'chuot-tui', '#CFE6F5'], ['ha-ma-xam', 'Hà Mã Xám', 'ha-ma', '#FFE3A8', 0], ['voi-xam', 'Voi Xám', 'voi', '#CDEBE2'],
    ['ngong-trang', 'Ngỗng Trắng', 'ngong', '#CFE6F5'], ['voi-hong', 'Voi Hồng', 'voi', '#CDEBE2'], ['ga-con-vay', 'Gà Con', 'ga', '#CFE6F5'],
    ['chim-xanh', 'Chim Xanh', 'chim-se', '#D9EBC9'],
  ],
  [
    ['gau-trang', 'Gấu Trắng', 'gau-trang', '#FCDCC4'], ['soc-om-hat', 'Sóc Nâu', 'soc', '#CDEBE2'], ['soc-chuot', 'Sóc Chuột', 'soc', '#CFE6F5'],
    ['khi-dot', 'Khỉ Đột', 'khi', '#F8D5DC', 0], ['muc-tim', 'Mực Tím', 'muc', '#E9EDC3'], ['gau-meo', 'Gấu Mèo', 'gau-meo', '#E3DAF1'],
    ['ho-vang', 'Hổ Vàng', 'ho', '#CDEBE2'], ['khi-nhay', 'Khỉ Nâu', 'khi', '#CFE6F5'], ['hai-ly', 'Hải Ly', 'hai-ly', '#CDEBE2'],
    ['tom-hum-nghieng', 'Tôm Đỏ', 'tom', '#CFE6F5'], ['huou-cao-co', 'Hươu Cao Cổ', 'huou-cao-co', '#CDEBE2'], ['ran-xanh', 'Rắn Xanh', 'ran', '#CFE6F5', 0],
    ['rong-xanh', 'Rồng Xanh', 'rong', '#E3DAF1'], ['gau-truc', 'Gấu Trúc', 'gau-truc', '#CDEBE2'], ['gau-bong', 'Gấu Bông', 'gau', '#CFE6F5'],
    ['gau-truc-om-bong', 'Gấu Trúc Nhỏ', 'gau-truc', '#CDEBE2'], ['giun-tim', 'Giun Tím', 'giun', '#CFE6F5', 0], ['ga-con-nhay', 'Gà Bông', 'ga', '#E3DAF1'],
    ['soc-dat', 'Sóc Đất', 'hai-ly', '#CDEBE2'], ['khi-vui', 'Khỉ Vui', 'khi', '#CFE6F5'],
  ],
  [
    ['meo-nau', 'Mèo Nâu', 'meo', '#E3DAF1'], ['vit-con', 'Vịt Con', 'vit', '#CDEBE2'], ['ngua-nau', 'Ngựa Nâu', 'ngua', '#CFE6F5'],
    ['cho-vang', 'Chó Vàng', 'cho', '#E3DAF1'], ['cun-con', 'Cún Con', 'cho', '#CDEBE2'], ['vit-co-xanh', 'Vịt Cổ Xanh', 'vit', '#CFE6F5'],
    ['tho-nau', 'Thỏ Nâu', 'tho', '#CDEBE2'], ['bo-sua', 'Bò Sữa', 'bo', '#CFE6F5', 0], ['ngua-van', 'Ngựa Vằn', 'ngua-van', '#CDEBE2'],
    ['bo-sua-nho', 'Bò Sữa Nhỏ', 'bo', '#CFE6F5', 0], ['meo-den', 'Mèo Đen', 'meo', '#CDEBE2'], ['ngua-chay', 'Ngựa Phi', 'ngua', '#CFE6F5'],
    ['lon-hong', 'Lợn Hồng', 'lon', '#E3DAF1', 0], ['nai-con', 'Nai Con', 'huou', '#CDEBE2'], ['ga-con-mao', 'Gà Con Mào', 'ga', '#CFE6F5'],
    ['te-giac', 'Tê Giác', 'te-giac', '#E3DAF1'], ['ga-no', 'Gà Mới Nở', 'ga', '#CFE6F5'], ['ga-mai', 'Gà Mái', 'ga-mai', '#CDEBE2', 0],
    ['lon-con', 'Lợn Con', 'lon', '#CFE6F5', 0],
  ],
];
KHO.forEach((nhom, muc) => nhom.forEach(([tep, name, loai, bg, dung = 1]) => ANIMALS.push({ name, bg, svg: pic(`assets/illustrations/dong-vat/${THU_MUC[muc]}/${tep}.webp`), muc, loai, kho: !dung })));

/** Số thứ tự các con vật được tự gán cho em. */
export const DUNG = ANIMALS.map((a, i) => i).filter((i) => !ANIMALS[i].kho);
/** Chọn con vật cho một em. used: số thứ tự các con vật bạn cùng lớp đang dùng.
    Ưu tiên hình chưa ai dùng, rồi loài chưa ai dùng, rồi mục đang ít bạn nhất; ngang nhau thì đi tiếp từ start. */
export function nextAnimal(used, start = 0, not = -1) {
  const count = (f) => used.reduce((m, i) => m.set(f(i), (m.get(f(i)) || 0) + 1), new Map());
  const hinh = count((i) => i), loai = count((i) => ANIMALS[i]?.loai), muc = count((i) => ANIMALS[i]?.muc);
  const cost = (i) => (hinh.get(i) || 0) * 1e6 + (loai.get(ANIMALS[i].loai) || 0) * 1e3 + (muc.get(ANIMALS[i].muc) || 0);
  let best = -1;
  for (let k = 0; k < DUNG.length; k++) {
    const i = DUNG[(start + k) % DUNG.length];
    if (i !== not && (best < 0 || cost(i) < cost(best))) best = i;
  }
  return best;
}
