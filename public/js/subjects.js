// Bốn môn học và mục Vui khám phá. Thêm môn: thêm một dòng ở đây và một tệp audio/<id>.mp3 đọc tên môn.
const svg = (d) => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#0F2922" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const hinh = (src) => `<img src="${src}" alt="" draggable="false">`;
export const SUBJECTS = [
  { id: 'tieng-viet', name: 'Tiếng Việt', bg: '#DCEBE2', icon: hinh('assets/illustrations/mon-hoc/tieng-viet.webp') },
  { id: 'toan', name: 'Toán', bg: '#FBE8C6', icon: hinh('assets/illustrations/mon-hoc/toan.webp') },
  { id: 'ky-nang-song', name: 'Kĩ năng sống', bg: '#F6DDDA', icon: hinh('assets/illustrations/mon-hoc/ky-nang-song.webp') },
  { id: 'tieng-anh', name: 'Tiếng Anh', bg: '#D9E6F3', icon: hinh('assets/illustrations/mon-hoc/tieng-anh.webp') },
  { id: 'vui-kham-pha', name: 'Vui khám phá', bg: '#E4DCF2', icon: hinh('assets/illustrations/mon-hoc/vui-kham-pha.webp') },
];
const OTHER = { id: 'khac', name: 'Bài khác', bg: '#ECE7DB', icon: svg('<rect x="12" y="10" width="40" height="44" rx="6" fill="#fff"/><path d="M21 23h22M21 32h22M21 41h13"/>') };
export const subjectOf = (lesson) => SUBJECTS.find((s) => s.id === lesson.subject_id) || OTHER;
export const allSubjects = [...SUBJECTS, OTHER];
