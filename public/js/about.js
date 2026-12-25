// Trang giới thiệu cho nhà trường và đối tác.
export async function about(main) {
  main.innerHTML = `<article class="about">
    <header class="hero"><h1>Bài học cho học sinh tiểu học ở nơi chưa có mạng</h1>
      <p>Bản Sáng là dự án phi lợi nhuận, hỗ trợ học sinh tiểu học vùng cao ôn tập trên máy dùng chung của trường. Bốn môn đầu tiên: Tiếng Việt, Toán, Kĩ năng sống và Tiếng Anh.</p>
      <div class="row"><a class="btn primary big" href="#/">Xem thử bài mẫu</a><a class="btn light big" href="#/giao-vien">Mở phần Giáo viên</a></div></header>
    <section class="status"><h2>Dự án đang ở đâu</h2><ul>
      <li>Đây là bản MVP thử nghiệm, chưa có trường pilot xác nhận.</li>
      <li>Chưa có số liệu về hiệu quả học tập.</li>
      <li>Tiếng Việt lớp 1 có bảng chữ cái, học chữ, ghép chữ, ghép từ đến Bài 30 của sách; ba môn còn lại mỗi môn một bài, đều cho lớp 1 và 2. Mục Vui khám phá có bốn trò chơi: màu sắc, con vật, loại quả, phương tiện. Các lớp 3, 4, 5 chưa có bài.</li>
      <li>Bài mẫu chưa được giáo viên tiểu học duyệt. Giọng đọc hiện là giọng máy: bài Tiếng Việt tạo bằng ElevenLabs (elevenlabs.io), các bài khác và phần trò chơi bằng Supertonic 3.</li>
      <li>Hình minh họa của nhóm Bản Sáng, phần lớn tạo bằng công cụ AI.</li>
      <li>Không có AI chấm chữa. Nội dung song ngữ chỉ bật khi có người bản ngữ kiểm duyệt.</li></ul></section>
    <section><h2>Đưa bài học đến lớp bằng hai cách</h2><div class="cols">
      <div><h3>Mạng LAN xanh</h3><p>Một máy của trường làm Local Hub. Các máy cùng mạng nội bộ nhận bài và gửi kết quả về, không cần Internet.</p></div>
      <div><h3>USB dự phòng</h3><p>Giáo viên chọn file .zip trong USB. Ứng dụng kiểm tra từng tệp trước khi lưu, gói lỗi bị từ chối và bài cũ được giữ nguyên.</p></div></div></section>
    <section><h2>Giáo viên vẫn là người dạy</h2><p>Học sinh nghe, nhìn hình và làm câu hỏi ngắn. Giáo viên nhận một trang A4 cho biết câu nào cả lớp hay nhầm để ôn lại trên lớp. Bản Sáng không chấm điểm, không xếp hạng học sinh.</p></section>
    <section><h2>Dữ liệu của trẻ em</h2><p>Giáo viên chỉ nhập tên gọi ở lớp, khi phụ huynh đã đồng ý. Ứng dụng không hỏi họ, ngày sinh, ảnh, vị trí hay mật khẩu của học sinh. Hiện tên và kết quả chỉ nằm trong máy của lớp, không gửi lên Internet. Em nào chưa có sự đồng ý thì học thử bằng thẻ hình, không cần tên. Giáo viên xóa được toàn bộ dữ liệu của một em khi phụ huynh yêu cầu.</p></section>
    <section><h2>Bản Sáng đang tìm</h2><p>Một trường phổ thông dân tộc bán trú để khảo sát, giáo viên tiểu học duyệt bài và người bản ngữ kiểm duyệt nội dung tiếng dân tộc.</p></section>
  </article>`;
}
