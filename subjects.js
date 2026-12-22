// Bốn môn đầu tiên. Thêm môn: thêm một dòng ở đây và một tệp audio/<id>.mp3 đọc tên môn.
const svg = (d) => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#0F2922" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const SUBJECTS = [
  { id: 'tieng-viet', name: 'Tiếng Việt', bg: '#DCEBE2', icon: svg('<path d="M32 18c-7-6-16-7-24-5v34c8-2 17-1 24 5 7-6 16-7 24-5V13c-8-2-17-1-24 5zM32 18v34" fill="#fff"/><path d="M15 23c4-.500 7 0 10 2M15 32c4-.500 7 0 10 2M49 23c-4-.500-7 0-10 2M49 32c-4-.500-7 0-10 2" stroke="#2F7D6B"/>') },
  { id: 'toan', name: 'Toán', bg: '#FBE8C6', icon: svg('<rect x="9" y="9" width="46" height="46" rx="10" fill="#fff"/><path d="M21 17v12M15 23h12M38 23h11M17 37l8 8M25 37l-8 8M38 38h11M38 45h11" stroke="#B85A04"/>') },
  { id: 'ky-nang-song', name: 'Kĩ năng sống', bg: '#F6DDDA', icon: svg('<path d="M32 54S9 41 9 25a12 12 0 0 1 23-5 12 12 0 0 1 23 5c0 16-23 29-23 29z" fill="#fff"/><path d="M22 31l7 7 13-14" stroke="#A33A1D"/>') },
  { id: 'tieng-anh', name: 'Tiếng Anh', bg: '#D9E6F3', icon: svg('<path d="M8 12h48v32H34L22 55V44H8z" fill="#fff"/><path d="M17 36l5-15 5 15M19 31h6M34 21v15h5a4 4 0 0 0 0-8h-5 4a3.500 3.500 0 0 0 0-7zM51 24a5 5 0 1 0 0 9" stroke="#2F6FA3" stroke-width="3"/>') },
];
const OTHER = { id: 'khac', name: 'Bài khác', bg: '#ECE7DB', icon: svg('<rect x="12" y="10" width="40" height="44" rx="6" fill="#fff"/><path d="M21 23h22M21 32h22M21 41h13"/>') };
export const subjectOf = (lesson) => SUBJECTS.find((s) => s.id === lesson.subject_id) || OTHER;
export const allSubjects = [...SUBJECTS, OTHER];
