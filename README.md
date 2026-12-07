# CalculusLab

**Hệ thống hỗ trợ giảng dạy và học tập trực quan môn Giải tích 1 & 2**

Đồ án học phần **Phát triển ứng dụng Web cơ bản – CSE122** (Trường Đại học Thủy Lợi), do nhóm **3 sinh viên** thực hiện. Sản phẩm là ứng dụng web frontend đa trang (**HTML5 + Modular CSS3 + JavaScript ES Modules thuần**), hỗ trợ **4 vai trò** với dữ liệu qua lớp Mock API (LocalStorage khởi tạo từ `db.json`) và lưu ảnh bài làm bằng **IndexedDB**.

> **Trạng thái hiện tại:** Đã triển khai hoàn chỉnh mã nguồn cho **24/24 màn hình**, **8 chế độ đồ thị Canvas 2D**, **20 module CSS**, dữ liệu bài giảng bám sát giáo trình Giải tích 1–2 ĐH Thủy Lợi, bộ mockup SVG cho **24/24 màn hình** và **10/10 kiểm thử tự động pass**. Các hạng mục cần nhóm hoàn tất thêm trước khi nộp: điền tên/MSSV thật, đồng bộ gói SVG lên Figma trực tuyến, lập board Trello/Notion, đẩy nhánh/PR lên GitHub, hoàn thiện `docs/ai-usage-report.md` và quay video OBS từng màn hình.

---

## 1. Giới thiệu & Bối cảnh

CalculusLab giúp giảng viên biên soạn học liệu trực quan, giao và chấm bài tập/đề thi (gồm cả ảnh bài giải trên giấy), đồng thời giúp sinh viên tiếp cận các khái niệm **Giải tích 1–2** thông qua đồ thị tương tác, lời giải từng bước và thẻ công thức Flashcard.

### Bốn vấn đề giải quyết
- **P1 – Khó hình dung kiến thức:** Minh họa trực tiếp giới hạn, tiếp tuyến, cát tuyến, tổng Riemann, chuỗi Taylor, tọa độ cực, đường mức, Gradient và trường vectơ.
- **P2 – Học liệu phân tán:** Tổ chức tập trung theo Khóa học → Chương → Bài giảng → Bài tập/Đề kiểm tra → Tiến độ cá nhân.
- **P3 – Phản hồi chậm:** Tách bạch chấm tự động trắc nghiệm và hàng chờ chấm tự luận/ảnh bài làm kèm nhận xét và cảnh báo học tập.
- **P4 – Thiếu công cụ tự học:** Cung cấp lời giải từng bước, thẻ công thức có câu đố nhanh và phòng đồ thị khám phá tự do.

Xem chi tiết đề xuất tại [docs/project-proposal.md](docs/project-proposal.md) và đặc tả học liệu tại [lessons/giai_tich_1.md](lessons/giai_tich_1.md), [lessons/giai_tich_2.md](lessons/giai_tich_2.md).

---

## 2. Vai trò và Luồng nghiệp vụ End-to-End

| Vai trò | Trách nhiệm chính |
| --- | --- |
| **Khách** | Xem trang chủ, danh sách & đề cương chi tiết từng khóa học, phòng đồ thị công khai; đăng ký tài khoản sinh viên |
| **Sinh viên** | Đăng ký khóa, học bài tương tác (đồ thị + ví dụ từng bước), luyện tập & nộp ảnh giấy, làm đề có đồng hồ bền, xem điểm/tiến độ, ôn thẻ công thức |
| **Giảng viên** | Soạn & xuất bản bài giảng kèm đồ thị, quản lý ngân hàng câu hỏi, tạo & giao bài tập/đề, chấm tự luận/ảnh, xem thống kê lớp |
| **Quản trị viên** | Duyệt/từ chối/vô hiệu hóa tài khoản, tạo/sắp xếp/lưu trữ khóa học & chương, theo dõi dashboard & cấu hình hệ thống |

Các luồng xuyên suốt đã chạy trên cùng bộ dữ liệu (`db.json` + LocalStorage):
1. **Đăng ký & Duyệt:** Khách đăng ký (`register.html`) → Trạng thái `pending` → Admin duyệt (`admin-users.html`) → Sinh viên đăng nhập (`login.html`).
2. **Học & Nộp bài:** Sinh viên đăng ký khóa (`courses.html`) → Học bài & kéo đồ thị (`lesson-view.html`) → Làm bài/nộp ảnh (`practice.html` / `exam-taking.html`) → Giảng viên chấm (`grading.html`) → Sinh viên nhận thông báo (`notifications.html`) & xem điểm (`my-progress.html`).
3. **Biên soạn học liệu:** Admin tạo khóa/chương (`admin-courses.html`) → Giảng viên soạn/xuất bản bài (`lesson-editor.html`) → Tạo câu hỏi (`question-bank.html`) → Giao bài/đề (`assignment-manager.html`) → Xem thống kê (`class-stats.html`).

---

## 3. Danh sách 24 màn hình & Phân công

Chi tiết kiểm kê, mockup SVG Desktop/Mobile và reviewer xem tại [docs/screen-list.md](docs/screen-list.md) và [docs/team-assignment.md](docs/team-assignment.md).

| Nhóm | Màn hình | Số trang | Phụ trách |
| --- | --- | ---: | --- |
| **Khách & Sinh viên** | `index.html`, `pages/courses.html`, `pages/gallery.html`, `pages/lesson-view.html`, `pages/practice.html`, `pages/exam-taking.html`, `pages/my-progress.html`, `pages/flashcards.html` | 8 | **SV1** |
| **Giảng viên & Thông báo** | `pages/lesson-editor.html`, `pages/assignment-manager.html`, `pages/grading.html`, `pages/class-stats.html`, `pages/question-bank.html`, `pages/notifications.html` | 6 | **SV2** |
| **Admin & Dùng chung** | `pages/admin-users.html`, `pages/admin-courses.html`, `pages/admin-dashboard.html`, `pages/login.html`, `pages/register.html`, `pages/forgot-password.html`, `pages/profile.html` *(gộp sẵn Cài đặt)*, `pages/settings.html`, `pages/403.html`, `pages/404.html` | 10 | **SV3** |

---

## 4. Truyền đạt kiến thức trực quan

| Hình thức | Màn hình áp dụng | Tương tác đã triển khai |
| --- | --- | --- |
| **Đồ thị Canvas 2D (8 chế độ)** | `lesson-view.html`, `gallery.html`, `lesson-editor.html` | Tiếp tuyến & đạo hàm, Giới hạn & cát tuyến (có điểm rỗng/bước nhảy), Tổng Riemann so sánh Newton–Leibniz, Đa thức Taylor/Maclaurin, Đường cong cực, Đường mức & Gradient $\nabla f$, Miền tích phân bội hai đổi thứ tự quét, Trường vectơ & Định lý Green; có nút `+`/`−` trên ảnh và click-to-wheel zoom |
| **Lời giải từng bước** | `practice.html`, `exam-taking.html`, ví dụ trong `lesson-view.html` | Tiến/lùi qua từng bước lập luận, tô nổi bước hiện tại, ví dụ kèm đồ thị nhúng |
| **Flashcard & Câu đố nhanh** | `flashcards.html` | 8 thẻ công thức GT1 & GT2 lật hai mặt, lọc chủ đề, trộn thẻ và câu đố kiểm tra ngay |

---

## 5. Kiến trúc công nghệ & Cấu trúc thư mục

- **Frontend:** HTML5 ngữ nghĩa, **Modular CSS3** (20 file điều phối qua `css/main.css`), JavaScript ES Modules thuần (không cần bundler, không dùng `eval()`).
- **Lưu trữ:** `db.json` (15 thực thể chuẩn hóa trong [docs/data-contract.md](docs/data-contract.md)) → LocalStorage (`calculuslab.app.v2`) + **IndexedDB** (`calculuslab-images`) cho ảnh bài giải JPG/PNG (kiểm tra chữ ký tệp & giới hạn 5 MB).
- **Kiểm thử:** Node.js Test Runner + `jsdom` + `fake-indexeddb`.

```text
cse122-calculuslab-TLUer/
├── index.html                    # Trang chủ (entry point gốc)
├── db.json                       # Dữ liệu khởi tạo 15 thực thể (Giải tích 1 & 2)
├── package.json                  # Lệnh npm start / npm test
├── README.md
├── strategy.md                   # Kế hoạch làm việc nhóm 6 tuần
├── pages/                        # 23 màn hình con (tổng 24 màn hình)
├── css/                          # Kiến trúc Modular CSS (20 file)
│   ├── main.css                  # Đầu mối import 9 lớp theo thứ tự cascade
│   ├── variables.css             # Biến màu sắc, font, spacing, dark mode
│   ├── reset.css
│   ├── global.css
│   ├── typography.css
│   ├── layout.css
│   ├── responsive.css            # Breakpoints 1280px, 1050px, 680px
│   ├── components/               # header, buttons, forms, cards, tables, modal, loading
│   ├── pages/                    # home, auth, lesson, assessment
│   └── utilities/                # animations, helpers
├── js/
│   ├── main.js                   # Điểm khởi chạy ứng dụng
│   ├── app.js                    # Router, phân quyền, chế độ bảo trì & mô phỏng lỗi/rỗng
│   ├── api.js                    # Lớp Mock API (CRUD, snapshot đề thi, chấm điểm)
│   ├── images.js                 # Lưu/đọc/xóa ảnh bài giải trên IndexedDB
│   ├── graph.js                  # Động cơ đồ thị Canvas 2D (8 chế độ + zoom)
│   ├── ui.js                     # Thành phần giao diện chung, header dính, modal, toast, biểu đồ
│   └── pages/                    # public.js, common.js, student.js, teacher.js, admin.js
├── scripts/
│   ├── serve.mjs                 # Static HTTP server cục bộ (cổng 4173)
│   └── create-pages.py           # Script sinh đồng bộ 24 trang HTML
├── tests/
│   ├── api.test.mjs              # Kiểm thử luồng nghiệp vụ, phân quyền, snapshot/timer
│   ├── images.test.mjs           # Kiểm thử IndexedDB và chữ ký tệp ảnh
│   └── ui.test.mjs               # Kiểm thử render 24 màn hình & biểu mẫu đăng ký
├── docs/
│   ├── project-proposal.md       # Đề xuất dự án
│   ├── team-assignment.md        # Phân công nhóm & bảng công việc Trello/Notion
│   ├── screen-list.md            # Bảng kiểm kê 24 màn hình
│   └── data-contract.md          # Hợp đồng dữ liệu 15 thực thể
├── design/                       # Bộ thiết kế SVG 24/24 màn hình, prototype & plugin Figma
└── lessons/                      # Giáo trình PDF gốc & tài liệu chuẩn hóa GT1, GT2
```

---

## 6. Hướng dẫn chạy và kiểm thử

### Yêu cầu môi trường
- **Node.js ≥ 18** (khuyến nghị Node 20/22).

### Chạy ứng dụng cục bộ
```bash
npm install
npm start
```
Mở trình duyệt tại **`http://localhost:4173`** (không mở trực tiếp qua `file://` vì ứng dụng đọc `db.json` bằng `fetch()` và dùng ES Modules).

### Chạy bộ kiểm thử tự động
```bash
npm test
```
Kết quả kỳ vọng: **10/10 test pass** (`tests/api.test.mjs`, `tests/images.test.mjs`, `tests/ui.test.mjs`).

### Tài khoản demo sẵn có trong `db.json`
*(Hoặc bấm nút điền nhanh **Sinh viên / Giảng viên / Admin** ngay trên trang `login.html`)*

| Vai trò | Email | Mật khẩu demo | Trạng thái | Ghi chú kiểm thử |
| --- | --- | --- | --- | --- |
| Quản trị viên | `admin@tlu.edu.vn` | `admin123` | `active` | Duyệt tài khoản, quản lý khóa/chương, cấu hình |
| Giảng viên (GT1) | `gv.hau@tlu.edu.vn` | `teacher123` | `active` | Soạn bài, giao bài tập/đề, chấm bài GT1 |
| Giảng viên (GT2) | `gv.tho@tlu.edu.vn` | `teacher123` | `active` | Phụ trách Giải tích 2, chấm bài & thống kê |
| Sinh viên | `sv.an@e.tlu.edu.vn` | `student123` | `active` | Đã đăng ký GT1 & GT2, có điểm mẫu & bài nháp |
| Sinh viên | `sv.binh@e.tlu.edu.vn` | `student123` | `active` | Có bài tự luận đang chờ chấm để demo chấm bài |
| Sinh viên | `sv.chi@e.tlu.edu.vn` | `student123` | `pending` | Dùng để demo Admin duyệt tài khoản |
| Sinh viên | `sv.dung@e.tlu.edu.vn` | `student123` | `rejected` | Dùng để kiểm tra thông báo từ chối đăng nhập |
| Sinh viên | `sv.em@e.tlu.edu.vn` | `student123` | `disabled` | Dùng để kiểm tra thông báo tài khoản bị khóa |

> Đăng nhập, phân quyền và khôi phục mật khẩu là mô phỏng frontend phục vụ học tập; không lưu mật khẩu thật. Bạn có thể khôi phục dữ liệu mẫu bất cứ lúc nào trong trang **Hồ sơ → Khôi phục dữ liệu mẫu**.

---

## 7. Quy trình Git, Board & Minh chứng OBS

- **Nhánh Git:** `main` (ổn định) ← `dev` (tích hợp) ← `feature/<ma-task>-<mo-ta>`.
- **Board công việc:** 5 cột `TỒN ĐỌNG → CẦN LÀM → ĐANG LÀM → CHỜ DUYỆT → HOÀN THÀNH` (xem sẵn 13 task khởi động `CL-01` → `CL-13` trong [docs/team-assignment.md](docs/team-assignment.md)).
- **Video OBS:** Mỗi màn hình thực tế một video riêng đặt tên `SV1-01-screen-name.mp4`, `SV2-01-screen-name.mp4`, `SV3-01-screen-name.mp4` gồm khuôn mặt/giọng nói, mockup, giải thích code, sửa trực tiếp 1 thay đổi nhỏ tại chỗ và commit.

---

## 8. Khai báo sử dụng AI

Trong quá trình xây dựng nguyên mẫu, nhóm có sử dụng công cụ AI (OpenAI Codex và Google Antigravity) để hỗ trợ khởi tạo cấu trúc tài liệu, sinh mockup SVG, triển khai/tái cấu trúc mã nguồn Modular CSS và viết kiểm thử tự động. Toàn bộ thành viên cần tự đọc hiểu, kiểm chứng phần việc phụ trách và ghi nhận chi tiết prompt/chỉnh sửa/kiểm chứng vào tệp `docs/ai-usage-report.md` trước khi nộp.

---

## 9. Tiến độ và tiêu chí nghiệm thu

- [x] Khởi tạo README, đề xuất dự án ([docs/project-proposal.md](docs/project-proposal.md)) và chiến lược nhóm ([strategy.md](strategy.md)).
- [x] Chuẩn hóa học liệu Giải tích 1 & 2 bám sát giáo trình TLU ([lessons/giai_tich_1.md](lessons/giai_tich_1.md), [lessons/giai_tich_2.md](lessons/giai_tich_2.md)).
- [x] Xây dựng hợp đồng dữ liệu ([docs/data-contract.md](docs/data-contract.md)), `db.json` và lớp Mock API + IndexedDB.
- [x] Sinh đủ bộ mockup SVG Desktop/Mobile cho **24/24 màn hình** và bản bấm thử [design/prototype.html](design/prototype.html).
- [x] Triển khai đủ **24/24 màn hình**, điều hướng, phân quyền, Modular CSS và responsive.
- [x] Hoàn thành 3 hình thức trực quan bắt buộc (8 chế độ đồ thị Canvas 2D có zoom, lời giải từng bước, flashcard).
- [x] Hoàn thành bộ kiểm thử tự động (`npm test`: 10/10 pass).
- [ ] Điền họ tên/MSSV thật trong [docs/team-assignment.md](docs/team-assignment.md) và duyệt [docs/screen-list.md](docs/screen-list.md).
- [ ] Chạy plugin đồng bộ đủ 24/24 màn hình lên Figma trực tuyến.
- [ ] Hoàn thiện minh chứng Git/PR giữa 3 thành viên, board công việc, `docs/ai-usage-report.md`, deploy demo và 24 video OBS.

### Thang điểm tham khảo từ đề bài

| Tiêu chí | Tỷ trọng |
| --- | --- |
| Đầy đủ nghiệp vụ và chất lượng frontend | 30% |
| Truyền đạt kiến thức trực quan | 25% |
| Video OBS và khả năng làm lại khi bảo vệ | 30% |
| Git/GitHub, board công việc và khai báo AI | 15% |

---

## 10. Liên kết dự án

| Hạng mục | Tình trạng / Liên kết |
| --- | --- |
| **Figma** | [CalculusLab · CSE122 · Nhóm 3](https://www.figma.com/design/yzhk8F54pFBEUo02Q4DAbW/CalculusLab) *(đã có sẵn plugin sync đủ 24 màn hình trong [design/figma-flow-plugin/](design/figma-flow-plugin/README.md))* |
| **Bản bấm thử thiết kế cục bộ** | [design/prototype.html](design/prototype.html) & [design/index.html](design/index.html) |
| **GitHub** | `[Điền liên kết kho GitHub của nhóm]` |
| **Website demo** | `[Điền liên kết GitHub Pages / Netlify / Vercel]` |
| **Trello / Jira / Notion** | `[Điền liên kết Board công việc]` |
| **Thư mục video OBS** | `[Điền liên kết Google Drive / OneDrive chứa 24 video OBS]` |
