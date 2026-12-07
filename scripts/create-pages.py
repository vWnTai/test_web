from html import escape
from pathlib import Path

PAGES = {
    "index": "Khám phá Giải tích",
    "courses": "Khóa học",
    "gallery": "Phòng đồ thị",
    "login": "Đăng nhập",
    "register": "Đăng ký",
    "forgot-password": "Quên mật khẩu",
    "profile": "Hồ sơ",
    "settings": "Cài đặt",
    "notifications": "Thông báo",
    "403": "Không có quyền",
    "404": "Không tìm thấy",
    "lesson-view": "Học bài",
    "practice": "Luyện tập",
    "exam-taking": "Làm đề kiểm tra",
    "my-progress": "Điểm và tiến độ",
    "flashcards": "Thẻ công thức",
    "lesson-editor": "Soạn bài giảng",
    "assignment-manager": "Bài tập và đề",
    "grading": "Chấm bài",
    "class-stats": "Thống kê lớp",
    "question-bank": "Ngân hàng câu hỏi",
    "admin-users": "Quản lý tài khoản",
    "admin-courses": "Quản lý khóa học",
    "admin-dashboard": "Tổng quan hệ thống",
}


def build_html(page: str, title: str, prefix: str) -> str:
    return f"""<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#4338ca">
    <meta name="description" content="CalculusLab — Học Giải tích qua đồ thị tương tác, luyện tập và phản hồi từ giảng viên.">
    <title>{escape(title)} · CalculusLab</title>
    <link rel="stylesheet" href="{prefix}css/main.css">
</head>
<body data-page="{page}">
    <a class="skip" href="#main">Đến nội dung chính</a>

    <header class="app-header" id="header"></header>

    <main class="container" id="main" tabindex="-1">
        <div class="loading" role="status">Đang tải CalculusLab…</div>
    </main>

    <footer class="footer">
        <span>∫ CalculusLab · Học hiểu, làm được.</span>
        <a href="{prefix}index.html">Trang chủ</a>
    </footer>

    <dialog id="modal" aria-labelledby="modal-title"></dialog>
    <div id="toast" role="status" aria-live="polite"></div>

    <noscript>
        <p>Vui lòng bật JavaScript để sử dụng học liệu tương tác và lưu bài làm.</p>
    </noscript>

    <script type="module" src="{prefix}js/main.js"></script>
</body>
</html>
"""


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    (root / "pages").mkdir(exist_ok=True)

    for page, title in PAGES.items():
        prefix = "" if page == "index" else "../"
        target = root / "index.html" if page == "index" else root / "pages" / f"{page}.html"
        target.write_text(build_html(page, title, prefix), encoding="utf-8")

    print(f"Created {len(PAGES)} HTML entry points.")


if __name__ == "__main__":
    main()
