# Chiến lược làm việc nhóm 3 thành viên – CalculusLab

Tài liệu này dựa trên [README.md](README.md) và đề bài CSE122. Mục đích là giúp nhóm phân công, triển khai và tích hợp được sản phẩm hoàn chỉnh, đồng thời mỗi thành viên hiểu và bảo vệ được phần mình làm.

**Trạng thái:** Kế hoạch đề xuất, chưa phải tiến độ đã thực hiện. Tạm gọi ba thành viên là SV1, SV2, SV3. Lộ trình giả định có 6 tuần; nhóm thay bằng lịch thật sau khi biết hạn nộp và thời gian rảnh của từng người.

## 1. Hướng triển khai chung

Nhóm chia trách nhiệm chính theo vai trò người dùng. Mỗi người tự làm đầy đủ thiết kế, HTML, CSS, JavaScript, dữ liệu, responsive và video của màn hình được giao. Không chia thành một người chỉ viết HTML, một người chỉ làm CSS và một người viết toàn bộ JavaScript, vì cách đó không đáp ứng yêu cầu mỗi sinh viên có một luồng end-to-end.

Triển khai một luồng nhỏ chạy xuyên suốt trước, sau đó mở rộng đủ 24 màn hình trong README. Không chờ tất cả trang đẹp mới nối dữ liệu.

Luồng tích hợp ưu tiên:

```mermaid
flowchart LR
    A[SV3: Tạo khóa và chương] --> B[SV2: Xuất bản bài và giao bài tập]
    B --> C[SV1: Học và nộp bài]
    C --> D[SV2: Chấm và phản hồi]
    D --> E[SV1: Xem điểm và tiến độ]
    D --> F[SV3: Xem báo cáo tổng]
```

Chọn một nội dung xuyên suốt để tích hợp trước: **Giải tích 1 → Đạo hàm → Đạo hàm và tiếp tuyến → Bài tập đạo hàm**. Sau khi luồng này chạy, bổ sung dữ liệu giới hạn, tích phân và các chức năng còn lại.

Ưu tiên phần bắt buộc và minh chứng. Chưa đưa AI, PWA hoặc API thật vào kế hoạch cốt lõi.

## 2. Phân công cụ thể

### 2.1. Ma trận trách nhiệm

| Thành viên | Vai trò chính | Nhiệm vụ nền tảng | Luồng phải tự giải thích/làm lại |
| --- | --- | --- | --- |
| SV1 | Khách và Sinh viên | Đồ thị Canvas/SVG, tương tác học tập, kiểm tra responsive phần học | Học bài → Làm bài → Nộp bài → Xem kết quả/tiến độ |
| SV2 | Giảng viên | Hợp đồng dữ liệu, lớp mock API, quy tắc bài nộp/chấm điểm | Soạn/xuất bản → Giao bài → Chấm → Phản hồi/thống kê |
| SV3 | Quản trị viên và trang dùng chung | Bố cục chung, điều hướng, đăng nhập/phân quyền mô phỏng, tích hợp/phát hành | Duyệt tài khoản → Gán vai trò → Quản lý khóa/chương → Xem báo cáo |

Người phụ trách nền tảng có trách nhiệm thiết kế, hướng dẫn và review phần dùng chung. Từng thành viên vẫn phải tự viết phần gọi API, xử lý sự kiện và validation cho màn hình của mình.

### 2.2. Danh sách màn hình và người chịu trách nhiệm

| Thành viên | Màn hình | Số trang |
| --- | --- | ---: |
| SV1 | `index.html`, `courses.html`, `gallery.html`, `lesson-view.html`, `practice.html`, `exam-taking.html`, `my-progress.html`, `flashcards.html` | 8 |
| SV2 | `lesson-editor.html`, `assignment-manager.html`, `grading.html`, `class-stats.html`, `question-bank.html`, `notifications.html` | 6 |
| SV3 | `admin-users.html`, `admin-courses.html`, `admin-dashboard.html`, `login.html`, `register.html`, `forgot-password.html`, `profile.html`, `settings.html`, `403.html`, `404.html` | 10 |

Đây là điều chỉnh đề xuất so với phân công dùng chung trong README: chuyển `login.html`, `register.html`, `forgot-password.html` từ SV1 sang SV3. Lý do là SV1 có nhiều tương tác khó; SV3 có thể triển khai thống nhất luồng đăng ký với duyệt tài khoản. Nhóm cần cập nhật README và `docs/screen-list.md` khi chốt phương án này.

Không đánh giá công bằng chỉ theo số trang: đồ thị, bộ đếm giờ và lời giải từng bước phức tạp hơn trang lỗi. Cuối mỗi tuần, xem thời gian thực tế và phần tồn để hỗ trợ nhau. Nếu chuyển hẳn quyền sở hữu màn hình, cập nhật bảng kiểm kê, task và người quay OBS; mỗi trang có một người chịu trách nhiệm chính.

### 2.3. Người viết và người review

| Người viết | Reviewer chính | Trọng tâm review |
| --- | --- | --- |
| SV1 | SV2 | Đáp án, tính điểm, lưu bài, đồng hồ và liên kết dữ liệu |
| SV2 | SV3 | CRUD, trạng thái, bố cục và tác động lên trang khác |
| SV3 | SV1 | Điều hướng, quyền truy cập, biểu mẫu và responsive |

Thay đổi lớp API cần SV2 xem; thay đổi bố cục hoặc đăng nhập cần SV3 xem; thay đổi mô phỏng toán cần SV1 xem. Reviewer phải chạy thử thay vì chỉ đọc diff. Nếu reviewer chính là người viết phần thay đổi, thành viên còn lại review.

## 3. Những việc phải chốt trước khi code

Tổ chức một buổi khởi động khoảng 60–90 phút, kết quả phải ghi được vào repo/board:

1. Điền tên, mã sinh viên, thời gian rảnh và hạn nộp thật.
2. Duyệt 24 màn hình, chủ sở hữu và luồng đi giữa các trang.
3. Chốt cách chạy, tên trường dữ liệu, trạng thái và quy tắc điểm.
4. Chốt màu, font, khoảng cách, nút, bảng, form, modal và thông báo.
5. Tạo board, GitHub, Figma/Canva và thư mục lưu OBS; điền liên kết.
6. Tạo nhiệm vụ có đầu ra và điều kiện nghiệm thu cụ thể.

Mỗi thành viên thiết kế mockup desktop/mobile cho phần được giao, sử dụng bộ thành phần chung. Duyệt bảng kiểm kê và mockup trước khi viết mã màn hình tương ứng; không dùng ảnh chụp sản phẩm sau khi code để thay thế bước thiết kế ban đầu.

## 4. Quy ước kỹ thuật để ba người ghép được với nhau

### 4.1. Chọn một phương án dữ liệu ban đầu

Đề xuất dùng **HTML/CSS/JavaScript thuần + lớp mock API bất đồng bộ + LocalStorage**, khởi tạo từ `db.json`. Phương án này phù hợp bản demo frontend và cho phép lưu kết quả sau khi tải lại trang mà chưa cần chạy một dịch vụ riêng.

- Tất cả trang đọc/ghi qua `js/api.js`; không tự tạo các bộ dữ liệu độc lập trong từng trang.
- SV2 thiết kế và triển khai `api.js`; SV1/SV3 thử gọi ngay bằng một trang của mình.
- Chạy qua HTTP bằng Live Server; không mở HTML trực tiếp qua `file://`.
- Lưu chung một khóa dữ liệu có phiên bản, ví dụ `calculuslab.db.v1`; dữ liệu phiên đăng nhập dùng khóa riêng.
- Chỉ nạp seed khi chưa có dữ liệu. Không ghi đè tiến độ và bài nộp mỗi lần mở trang.
- Có thao tác khôi phục dữ liệu mẫu với xác nhận trước khi xóa dữ liệu demo.
- Chọn cố định cùng giao thức, host và cổng cho cả nhóm khi hướng dẫn demo.

**Giới hạn phải hiểu:** LocalStorage không đồng bộ giữa máy, trình duyệt hoặc các origin khác nhau. Luồng liên vai trò sẽ demo tuần tự trên cùng trình duyệt/origin bằng cách đăng xuất và đăng nhập tài khoản khác. Tránh thao tác ghi đồng thời từ nhiều tab. Khi cần nhiều máy dùng chung dữ liệu, nhóm có thể chốt JSON Server sớm và giữ nguyên giao diện gọi `api.js`.

### 4.2. Hợp đồng API nội bộ

Ví dụ giao diện cần thống nhất trước khi code, chưa phải hàm đã có:

```js
await api.list('lessons', { courseId, status: 'published' });
await api.get('lessons', lessonId);
await api.create('submissions', payload);
await api.update('submissions', submissionId, changes);
```

Quy ước: `list` trả mảng (rỗng thì `[]`); `get/create/update` trả một bản ghi. Không tìm thấy bản ghi hoặc dữ liệu không hợp lệ thì Promise bị từ chối với lỗi có `code` và `message`. `update` chỉ cập nhật các trường truyền vào, giữ lại trường còn lại. Hủy/đóng/lưu trữ được thực hiện bằng cập nhật `status`.

Lớp mock có độ trễ ngắn để quan sát loading, đồng thời có chế độ bật lỗi/rỗng khi kiểm thử. Trang bắt lỗi, hiện thông báo và cho thử lại khi phù hợp. Không dùng lỗi ngẫu nhiên mặc định khiến buổi demo thất thường.

### 4.3. Dữ liệu và quan hệ

| Nhóm dữ liệu | Quan hệ tối thiểu | Người định nghĩa; cả nhóm cùng review |
| --- | --- | --- |
| `users`, `students` | Hồ sơ sinh viên tham chiếu `userId`; tài khoản có `role`, `status` | SV3 |
| `courses`, `chapters`, `enrollments` | Chương thuộc khóa; đăng ký gắn sinh viên với khóa | SV3 |
| `lessons`, `assignments`, `exams`, `questions` | Bài học thuộc chương; bài tập thuộc bài học; bài tập/đề tham chiếu câu hỏi | SV2 |
| `submissions` | Có `studentId`; thuộc một bài tập hoặc một đề; lưu câu trả lời, điểm và phản hồi | SV2 |
| `lessonProgress`, `flashcards`, `graphGallery` | Tiến độ gắn sinh viên–bài học; học liệu có chủ đề/nội dung | SV1 |
| `notifications`, `settings` | Thông báo theo người nhận; phân biệt cài đặt cá nhân và hệ thống | SV2 và SV3 |

Các quyết định phải ghi trong `docs/data-contract.md`:

- ID thống nhất một kiểu, đề xuất chuỗi; không so sánh lẫn số và chuỗi. Tham số URL được kiểm tra trước khi tìm dữ liệu.
- `createdAt`, `updatedAt` dùng chuỗi ISO; hạn nộp lưu thời điểm rõ múi giờ, hiển thị theo giờ Việt Nam.
- Role dùng `student`, `teacher`, `admin`; khách là trạng thái chưa đăng nhập.
- Tài khoản dùng `pending`, `active`, `rejected`, `disabled`. Tài khoản tự đăng ký là sinh viên chờ duyệt; không tự chọn quyền admin.
- Bài học dùng `draft`, `published`, `closed`. Sinh viên chỉ thấy bài phù hợp trạng thái xuất bản.
- Bài nộp dùng `draft`, `submitted`, `graded`, `invalidated`; `score: null` là chưa có điểm, không quy thành 0.
- Chỉ nộp cho đúng một đối tượng: bài tập hoặc đề. Không cho sửa đáp án sau khi nộp; chống nộp trùng theo quy tắc số lượt đã chốt.
- Mỗi đề có thời lượng và tổng trọng số câu hỏi. Điểm quy về thang 10; đề có tự luận hiển thị điểm tạm thời và chờ chấm đến khi hoàn tất.
- Tiến độ tính từ bài học đã hoàn thành trên tổng bài đã xuất bản trong khóa. Điểm trung bình dùng bài nộp đã chấm/hợp lệ theo quy tắc chọn lượt làm; hai khái niệm hiển thị riêng.

Sau khi chốt hợp đồng, thay đổi tên trường hoặc trạng thái phải báo trong nhóm, sửa tài liệu và liệt kê các trang bị ảnh hưởng trong PR.

### 4.4. Tách tệp để giảm xung đột

| Tệp/nhóm tệp | Đầu mối | Quy ước |
| --- | --- | --- |
| `css/style.css`, `css/responsive.css`, `js/main.js` | SV3 | Chỉ chứa nền tảng chung; sửa qua task/PR có thông báo |
| `js/api.js`, `db.json` | SV2 | Tổng hợp schema/seed từ cả nhóm; tránh ba người cùng sửa trực tiếp |
| `js/modules/auth.js` | SV3 | Phiên demo, kiểm tra vai trò, chuyển trang |
| `js/modules/graph.js` | SV1 | Đồ thị dùng lại cho gallery, học bài và xem trước khi soạn |
| `css/pages/<screen>.css`, `js/pages/<screen>.js` | Chủ màn hình | Mỗi trang tự quản lý phần riêng, tránh CSS toàn cục ảnh hưởng trang khác |
| `docs/screen-list.md` | SV3 tổng hợp | Mọi người gửi thông tin màn hình/minh chứng của mình |

Đây là các thư mục/tệp đề xuất bổ sung cho cấu trúc README. Dùng module JavaScript nhất quán. `index.html` ở gốc, trang khác trong `pages/`; kiểm tra riêng đường dẫn CSS/JS, ảnh và liên kết giữa hai cấp thư mục. Không hard-code đường dẫn ổ đĩa của một thành viên.

### 4.5. Giới hạn độ khó phần toán

SV1 triển khai trước một danh sách hàm được hỗ trợ như `x²`, `x³`, `sin(x)` và các tham số. Ghi rõ phạm vi trong giao diện; không hứa hỗ trợ mọi biểu thức toán. Không dùng `eval()` để chạy chuỗi người dùng nhập.

Chốt giao diện module đồ thị sớm để SV2 nhúng vào phần xem trước bài giảng. Kiểm tra bằng ví dụ biết trước: đạo hàm `x²` tại x = 1 có hệ số góc 2; tích phân `x²` trên [0, 1] bằng 1/3. Mô phỏng số cần ghi là xấp xỉ và dùng sai số phù hợp khi đối chiếu.

## 5. Lộ trình 6 tuần theo đầu ra

Mỗi tuần đều có bản chạy được trên `dev`. Điều kiện kết thúc tuần là kiểm tra đầu ra, không chỉ báo “đã code xong”.

| Tuần | SV1 | SV2 | SV3 | Mốc nghiệm thu chung |
| --- | --- | --- | --- | --- |
| 1 – Chốt thiết kế/nền tảng | Luồng học, mockup phần khách/sinh viên, thử module đồ thị sau khi duyệt thiết kế | Mockup giảng viên, schema, seed, API mẫu | Mockup admin/dùng chung, bộ thành phần, repo/board, shell và phiên demo | Có bảng kiểm kê duyệt, hợp đồng dữ liệu, mockup; cả ba chạy được nền tảng |
| 2 – Luồng tích hợp đầu tiên | Học bài, nộp một bài tập, đọc kết quả cơ bản | Soạn/xuất bản một bài, giao bài, chấm/phản hồi | Đăng nhập các vai trò, tạo khóa/chương, phân quyền mô phỏng | Đi hết tạo khóa → giao bài → nộp → chấm → xem kết quả bằng cùng dữ liệu |
| 3 – Mở rộng học liệu/CRUD | Trang chủ, khóa học, gallery; hoàn thiện mô phỏng và lời giải từng bước | Ngân hàng câu hỏi, CRUD bài tập/đề, hoàn thiện editor | Đăng ký/chờ duyệt, quản lý tài khoản/khóa, hồ sơ | Thêm/sửa/lưu trữ phản ánh đúng ở trang liên quan; ba hình thức trực quan đang được triển khai |
| 4 – Đủ phạm vi | Bài thi có bộ đếm bền khi tải lại, flashcard, bảng tiến độ | Chấm đầy đủ, thống kê lớp, thông báo | Dashboard, cấu hình, quên mật khẩu mô phỏng, 403/404 | Đủ 24 màn hình; đồ thị, lời giải từng bước, flashcard hoạt động; các luồng chính khép kín |
| 5 – Chất lượng/minh chứng | Sửa responsive và trường hợp lỗi phần học; quay OBS trang ổn định | Kiểm tra điểm/quan hệ dữ liệu; quay OBS phần giảng viên | Kiểm tra quyền/điều hướng/tích hợp; hoàn thiện hướng dẫn và OBS | Hoàn thành checklist từng trang, link PR/task/video đầy đủ, không còn lỗi chặn luồng |
| 6 – Dự phòng/bảo vệ | Luyện giải thích Canvas, lời giải, timer | Luyện giải thích CRUD, API, chấm điểm | Luyện giải thích auth, bố cục, quản lý khóa và phát hành | Chạy thử bằng dữ liệu sạch, đủ video, diễn tập sửa tại chỗ và bản phát hành ổn định |

Bắt đầu quay OBS ngay khi trang ổn định từ tuần 2–3, không dồn toàn bộ vào tuần cuối. Nếu trang đổi logic đáng kể sau khi quay, cập nhật minh chứng tương ứng.

Nếu có ít hơn 6 tuần, giảm thời gian trau chuốt, dùng lại thành phần và dành các phiên làm việc tập trung; không tự bỏ màn hình bắt buộc hoặc video. Bỏ toàn bộ tính năng tùy chọn trước. Nếu vẫn không đủ nguồn lực, cần trao đổi phạm vi với giảng viên thay vì tự coi sản phẩm thiếu luồng là hoàn thành.

## 6. Backlog khởi động để đưa lên board

| Mã | Nhiệm vụ | Chủ trì | Phụ thuộc | Điều kiện xong |
| --- | --- | --- | --- | --- |
| CL-01 | Chốt danh sách màn hình, người làm và reviewer | SV3, cả nhóm duyệt | Không | Đủ 24 trang, mục tiêu, dữ liệu, trạng thái, người làm |
| CL-02 | Bộ thành phần và mockup theo vai trò | Cả ba; SV3 tổng hợp | CL-01 | Desktop/mobile và trạng thái được duyệt trước khi code |
| CL-03 | Hợp đồng dữ liệu và seed | SV2, cả nhóm góp dữ liệu | CL-01 | Quan hệ đúng, có tài khoản demo, đủ dữ liệu nghiệp vụ |
| CL-04 | Lớp API, reset seed, chế độ lỗi/rỗng | SV2 | CL-03 | Ba người gọi được; lưu/tải lại không mất dữ liệu |
| CL-05 | Shell, đăng nhập và điều hướng theo vai trò | SV3 | CL-02, CL-03 | Vào đúng trang; sai quyền được xử lý; có đăng xuất |
| CL-06 | Module đồ thị và học bài đạo hàm | SV1 | CL-02, CL-04 | Đổi tham số, kết quả toán được kiểm chứng, đánh dấu đã học |
| CL-07 | Khóa/chương cho luồng mẫu | SV3 | CL-04, CL-05 | Tạo khóa/chương và thấy trong lựa chọn của giảng viên |
| CL-08 | Soạn bài và giao bài mẫu | SV2 | CL-06, CL-07 | Xuất bản và sinh viên thấy đúng bài/bài tập |
| CL-09 | Làm/nộp bài và lời giải từng bước | SV1 | CL-08 | Có validation, lưu bài, chống nộp trùng, bước tiến/lùi |
| CL-10 | Chấm và phản hồi | SV2 | CL-09 | Điểm hợp lệ, nhận xét lưu được; sinh viên đọc lại được |
| CL-11 | Tiến độ và báo cáo dùng dữ liệu thật trong mock | SV1/SV2/SV3 theo trang | CL-10 | Điểm/tiến độ khớp bài nộp và bài học; không dùng số đếm cố định |
| CL-12 | Mở rộng các màn hình còn lại | Mỗi chủ màn hình | Nền tảng liên quan | Tách thành task theo màn hình, có tiêu chí và deadline riêng |
| CL-13 | Kiểm thử tích hợp, OBS và phát hành | Cả ba; SV3 điều phối | Các luồng hoàn chỉnh | Đủ checklist, minh chứng, hướng dẫn chạy và bản ổn định |

CL-12/CL-13 là nhóm công việc, không kéo một thẻ lớn sang “đã xong”. Tách thành các task đủ nhỏ để hoàn thành trong khoảng 1–2 buổi: ví dụ “đếm giờ và khôi phục bài thi”, “bộ lọc chờ chấm”, “video lesson-view”.

Mẫu nội dung một task:

```text
Mã: CL-09A
Mục tiêu: Lưu nháp bài tập và khôi phục khi tải lại trang
Trang/tệp: practice.html, js/pages/practice.js
Người làm: SV1 | Reviewer: SV2
Đầu vào: assignmentId, studentId, questions
Đầu ra: submission ở trạng thái draft
Kiểm chứng: nhập đáp án → lưu → tải lại → đáp án còn nguyên
Trường hợp lỗi: bài không tồn tại; đã nộp; lưu thất bại
Deadline: điền ngày thật
Nhánh: feature/CL-09A-practice-draft
Link mockup / PR / commit / video: bổ sung trong quá trình làm
```

## 7. Cách làm Git và tích hợp hằng ngày

1. Nhận task, báo các tệp dùng chung cần sửa và lấy `dev` mới nhất trước khi tạo nhánh.
2. Mỗi nhánh tập trung một thay đổi có thể review; đặt tên như `feature/CL-09A-practice-draft`.
3. Commit theo thay đổi có ý nghĩa, ví dụ `feat: lưu nháp bài tập vào mock API`.
4. Mở PR vào `dev`, ghi mục tiêu, trang bị ảnh hưởng, cách chạy thử, ảnh desktop/mobile nếu đổi UI và giới hạn còn lại.
5. Reviewer chạy thử thao tác chính và ít nhất một trường hợp sai/rỗng/lỗi liên quan.
6. Có ít nhất một người khác chấp thuận rồi merge. Tác giả xử lý conflict và kiểm tra lại; không ghi đè phần của người khác chỉ để hết báo conflict.
7. Người tích hợp chạy lại luồng liên vai trò sau thay đổi dữ liệu/auth/điểm. Chỉ đưa `dev` sang `main` khi đạt mốc nghiệm thu.

Không dùng một tài khoản Git cho ba người, không gửi file nén để chép đè repo, không làm việc trực tiếp trên `main`. Khi chưa có GitHub, SV3 thiết lập kho và quyền truy cập trước; tài liệu này không đồng nghĩa các nhánh/PR đã tồn tại.

### Khi cùng cần sửa một tệp

Người đầu tiên thông báo trên nhóm và nhận một task rõ phạm vi. Người khác gửi yêu cầu hoặc làm trang riêng trước. Với `db.json`, từng người đề xuất dữ liệu cho SV2 tổng hợp theo schema đã chốt. Nếu thay đổi chung có nguy cơ ảnh hưởng nhiều trang, mở PR sớm để những người còn lại đọc trước khi tiếp tục phụ thuộc vào nó.

## 8. Nhịp phối hợp và xử lý chậm tiến độ

- **Mỗi ngày có làm:** Mỗi người gửi ba dòng: đã xong gì kèm link, buổi tiếp theo làm gì, đang vướng gì. Không yêu cầu họp dài hằng ngày.
- **Hai buổi mỗi tuần, khoảng 20–30 phút:** Chạy bản trên `dev`, kiểm tra luồng liên vai trò, xử lý phụ thuộc và phân lại việc nếu cần.
- **Cuối tuần, khoảng 45–60 phút:** Demo trực tiếp theo mốc; một người khác thao tác theo hướng dẫn. Cập nhật board và minh chứng còn thiếu.
- **Khi vướng quá một buổi:** Báo lỗi, bước tái hiện, tệp liên quan và điều đã thử. Người khác hỗ trợ ghép cặp; chủ task vẫn phải hiểu và tự giải thích phần sửa.

Mỗi người chỉ nên có một task triển khai chính đang làm; review là công việc ngắn có thể xen kẽ. Nếu một người bị dồn việc, ưu tiên chuyển việc chuẩn bị dữ liệu, kiểm thử, thiết kế hoặc một màn hình độc lập; tránh để một người nhận luôn JavaScript của cả nhóm.

## 9. Kịch bản kiểm thử tích hợp bắt buộc

| Kịch bản | Người dẫn kiểm thử | Kết quả cần thấy |
| --- | --- | --- |
| Đăng ký → chờ duyệt → admin duyệt → đăng nhập | SV3 | Trạng thái và quyền đúng; tài khoản bị từ chối/vô hiệu hóa có thông báo |
| Admin tạo khóa/chương → giảng viên soạn/xuất bản → sinh viên học | SV3 → SV2 → SV1 | Một chuỗi ID nhất quán; bài nháp không xuất hiện cho sinh viên |
| Sinh viên lưu nháp/nộp → giảng viên chấm → sinh viên xem điểm | SV1 → SV2 → SV1 | Cùng bài nộp, giữ đáp án, đúng trạng thái, điểm và phản hồi |
| Làm đề → tải lại → hết giờ → nộp | SV1, SV2 đối chiếu điểm | Không bắt đầu lại đồng hồ; hết giờ nộp một lần; tự luận chờ chấm |
| Lưu trữ khóa/đóng bài đã có bài nộp | SV3, SV2 | Không làm mất lịch sử; chặn thao tác mới theo quy tắc đã chốt |
| API trả rỗng/lỗi → khôi phục/thử lại | Mỗi chủ trang | Có trạng thái rõ; không mất dữ liệu nhập ngoài ý muốn |
| Đổi vai trò hoặc mở URL trực tiếp | SV3 | Điều hướng/phân quyền demo nhất quán |
| Màn hình nhỏ và thao tác bàn phím | Reviewer của từng trang | Không tràn bố cục, focus rõ, form/đồ thị sử dụng được |

Luồng bài thi lưu thời điểm bắt đầu và hạn kết thúc; tính thời gian còn lại từ mốc thời gian, không chỉ giảm một biến trong `setInterval`. Đây là mô phỏng frontend, không tuyên bố có khả năng chống gian lận như hệ thống thi thật.

## 10. OBS và luyện bảo vệ phải đi cùng triển khai

Với phân công trên, dự kiến SV1 quay 8 video, SV2 quay 6 video, SV3 quay 10 video. Số cuối cùng theo bảng màn hình được duyệt; không lấy một video tổng quan thay cho video từng giao diện.

Mỗi video có mặt/giọng, mockup, tệp HTML/CSS/JS, giải thích dữ liệu/nghiệp vụ, một sửa đổi trực tiếp, chạy lại và commit. Đặt tên theo README; liên kết vào `docs/screen-list.md` và task tương ứng.

Trước khi quay, chủ trang phải trả lời được:

1. Dữ liệu lấy từ đâu và lưu ở đâu? Trang nào khác sử dụng dữ liệu đó?
2. Sự kiện nào chạy khi bấm nút? Trường hợp nhập sai được chặn ở đâu?
3. Loading/rỗng/lỗi và quyền truy cập được xử lý thế nào?
4. Nếu giảng viên yêu cầu thêm trường/bộ lọc, cần sửa những tệp nào?
5. Kết quả toán hoặc điểm được kiểm chứng bằng ví dụ nào?

Mỗi tuần dành một lượt sửa 5–10 phút: SV1 thêm tham số đồ thị/bộ lọc tiến độ; SV2 thêm độ khó hoặc lọc chờ chấm; SV3 thêm trường tài khoản và validation. Luân phiên nhờ một người đặt yêu cầu, một người sửa, một người kiểm tra.

Ghi sử dụng AI theo từng task vào `docs/ai-usage-report.md`: prompt, phần sinh, phần tự sửa, lỗi, cách kiểm chứng và điều học được. Kế hoạch này cũng được soạn với sự hỗ trợ của OpenAI Codex; nhóm cần rà soát theo năng lực và lịch thật.

## 11. Rủi ro và cách ứng phó

| Rủi ro | Dấu hiệu sớm | Hành động |
| --- | --- | --- |
| SV1 quá tải vì tương tác toán | Luồng mẫu chưa xong nhưng nhiều trang mới đang mở | Dừng mở task mới, dùng chung module đồ thị; SV2/SV3 hỗ trợ kiểm thử/seed/UI |
| Mỗi trang một bộ dữ liệu | Trang chấm không thấy bài vừa nộp | Bắt buộc đi qua API chung và dùng seed/ID thống nhất |
| Chờ người làm nền tảng | Người khác không bắt đầu được vì chưa có API/shell | Đưa giao diện hàm và bản nhỏ chạy được lên `dev` sớm |
| Chỉ ghép vào cuối kỳ | Từng trang chạy riêng nhưng sai đường dẫn/quyền | Demo tích hợp từ tuần 2, chạy lại khi đổi hợp đồng dữ liệu |
| Mải làm đẹp/AI | Luồng nộp/chấm còn thiếu | Khóa tính năng tùy chọn đến khi đủ chức năng và minh chứng |
| Thiếu OBS hoặc không hiểu code | PR đã merge nhưng không giải thích được | Quay theo từng trang ổn định, diễn tập sửa trực tiếp hằng tuần |
| Demo mất trạng thái | Tải lại bị reset dữ liệu hoặc hết giờ sai | Kiểm tra seed chỉ nạp lần đầu, lưu mốc thời gian, tập reset có kiểm soát |

## 12. Việc cần làm ngay trong ba buổi đầu

### Buổi 1 – Chốt và thiết kế

- Cả nhóm điền lịch thật, duyệt phân công và lập board.
- SV3 lập kho GitHub, bảng màn hình và bộ thành phần chung.
- SV2 soạn hợp đồng dữ liệu; cả ba đưa ví dụ dữ liệu cho luồng mẫu.
- SV1 phác luồng học và mockup đồ thị/luyện tập; SV2/SV3 làm mockup phần mình.

### Buổi 2 – Dựng nền tảng sau khi duyệt thiết kế

- SV2 tạo seed và API tối thiểu `list/get/create/update`.
- SV3 tạo shell, điều hướng và phiên đăng nhập demo.
- SV1 tạo module đồ thị tối thiểu và trang học đầu tiên.
- Cả ba mở PR nhỏ, review và đưa nền tảng chạy được lên `dev`.

### Buổi 3 – Nối dữ liệu lần đầu

- SV3 tạo một khóa/chương qua giao diện admin.
- SV2 dùng khóa/chương đó xuất bản bài và giao một bài tập.
- SV1 đọc đúng bài, gửi một bài nộp; SV2 chấm; SV1 đọc lại kết quả.
- Ghi các lỗi tích hợp thành task; nếu chưa đi hết luồng, tiếp tục hoàn thiện trước khi mở rộng thêm trang.

**Điều kiện hoàn thành kế hoạch:** Đủ phạm vi được duyệt, luồng liên vai trò chạy bằng cùng dữ liệu, có responsive và trạng thái phù hợp, đủ Git/board/OBS, và mỗi người tự giải thích cũng như làm lại được phần phụ trách.
