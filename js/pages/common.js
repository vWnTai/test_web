import * as api from '../api.js';
import { clearImages } from '../images.js';
import {
    esc,
    url,
    link,
    heading,
    input,
    select,
    errorBox,
    bindForm,
    toast,
    badge,
    date,
    empty,
    on,
    confirmAction
} from '../ui.js';

function authBox(title, body) {
    return `
        <div class="auth-layout">
            <div class="auth-art">
                <p class="eyebrow">CalculusLab</p>
                <h2>Học hiểu.<br>Làm được.</h2>
                <p>Không gian học Giải tích cho mỗi hành trình tiến bộ.</p>
                <ul>
                    <li>Đồ thị hàm số tương tác</li>
                    <li>Lời giải theo từng bước</li>
                    <li>Bài làm và phản hồi tập trung</li>
                </ul>
            </div>

            <section class="card">
                <h1>${title}</h1>
                ${body}
            </section>
        </div>
    `;
}

export function login(ctx) {
    ctx.html(
        authBox(
            'Chào mừng trở lại',
            `
                <p class="muted">Đăng nhập vào không gian học tập của bạn.</p>
                <form id="login-form">
                    ${input('identifier', 'Email hoặc tên đăng nhập', '', 'text', 'required autocomplete="username"')}
                    ${input('password', 'Mật khẩu', '', 'password', 'required autocomplete="current-password"')}
                    ${errorBox()}
                    <div class="actions">
                        <button type="submit" class="primary">Đăng nhập</button>
                        ${link('forgot-password', 'Quên mật khẩu')}
                    </div>
                </form>

                <div class="notice">
                    <strong>Tài khoản demo</strong>
                    <p>
                        <button data-demo="student" type="button">Sinh viên</button>
                        <button data-demo="teacher" type="button">Giảng viên</button>
                        <button data-demo="admin" type="button">Admin</button>
                    </p>
                    <small>Chỉ dùng dữ liệu giả. Đăng nhập được mô phỏng trong trình duyệt.</small>
                </div>

                <p>
                    Chưa có tài khoản?
                    <a href="${url('register')}">Đăng ký sinh viên</a>
                </p>
            `
        )
    );

    on('[data-demo]', 'click', (_, button) => {
        const demoUser = api.list('users').find((user) => {
            return user.role === button.dataset.demo && user.status === 'active';
        });

        document.getElementById('identifier').value = demoUser.email;
        document.getElementById('password').value = demoUser.demoPasscode;
    });

    bindForm('login-form', (payload) => {
        const user = api.login(payload.identifier, payload.password);
        const landingPages = {
            student: 'my-progress',
            teacher: 'class-stats',
            admin: 'admin-dashboard'
        };

        location.href = url(landingPages[user.role]);
    });
}

export function register(ctx) {
    ctx.html(
        authBox(
            'Tạo tài khoản',
            `
                <p class="muted">Tài khoản sinh viên sẽ chờ quản trị viên duyệt.</p>
                <form id="register-form">
                    ${input('fullName', 'Họ và tên *', '', 'text', 'required maxlength="100"')}
                    ${input('studentCode', 'Mã sinh viên *', '', 'text', 'required maxlength="30"')}
                    ${input('className', 'Lớp', '', 'text', 'maxlength="50"')}
                    ${input('email', 'Email *', '', 'email', 'required autocomplete="email"')}
                    ${input('password', 'Mật khẩu *', '', 'password', 'required minlength="8" autocomplete="new-password"')}
                    ${input('confirmPassword', 'Nhập lại mật khẩu *', '', 'password', 'required minlength="8" autocomplete="new-password"')}
                    ${errorBox()}
                    <div class="actions">
                        <button type="submit" class="primary">Gửi đăng ký</button>
                        ${link('login', 'Đã có tài khoản')}
                    </div>
                </form>
            `
        )
    );

    bindForm('register-form', (payload) => {
        if (payload.password !== payload.confirmPassword) {
            throw Error('Hai mật khẩu chưa khớp.');
        }

        api.register({
            ...payload,
            demoPasscode: payload.password
        });

        ctx.html(
            authBox(
                'Đã nhận đăng ký',
                `
                    <div class="notice warning">
                        Tài khoản đang chờ quản trị viên duyệt. Bạn có thể đăng nhập sau khi tài khoản được kích hoạt.
                    </div>
                    ${link('login', 'Về đăng nhập', {}, true)}
                `
            )
        );
    });
}

export function forgot(ctx) {
    ctx.html(
        authBox(
            'Quên mật khẩu',
            `
                <p class="muted">
                    Gửi yêu cầu hỗ trợ quản trị viên. Chức năng hiện chỉ mô phỏng, không gửi email thật.
                </p>
                <form id="forgot-form">
                    ${input('email', 'Email đăng ký', '', 'email', 'required')}
                    ${errorBox()}
                    <div class="actions">
                        <button class="primary" type="submit">Gửi yêu cầu hỗ trợ</button>
                        ${link('login', 'Quay lại')}
                    </div>
                    <div id="recovery-result" aria-live="polite"></div>
                </form>
            `
        )
    );

    bindForm('forgot-form', (payload) => {
        document.getElementById('recovery-result').innerHTML = `
            <p class="notice success">${esc(api.recover(payload.email))}</p>
        `;
    });
}

function settingsPanelsMarkup(me) {
    const pref = api.list('settings').find((item) => {
        return item.scope === 'user' && item.userId === me.id;
    }) || {};

    return `
        <div class="grid two">
            <section class="card">
                <h2>Trải nghiệm cá nhân</h2>
                <form id="settings-form">
                    ${select(
                        'theme',
                        'Giao diện',
                        `
                            <option value="light">Sáng</option>
                            <option value="dark" ${pref.theme === 'dark' ? 'selected' : ''}>Tối</option>
                        `
                    )}
                    ${select(
                        'fontSize',
                        'Cỡ chữ',
                        `
                            <option value="medium">Mặc định</option>
                            <option value="large" ${pref.fontSize === 'large' ? 'selected' : ''}>Lớn</option>
                        `
                    )}
                    <label class="check">
                        <input
                            type="checkbox"
                            name="emailNotifications"
                            ${pref.emailNotifications !== false ? 'checked' : ''}
                        >
                        Nhận thông báo trong ứng dụng
                    </label>
                    ${errorBox()}
                    <div class="actions">
                        <button class="primary" type="submit">Lưu tùy chọn</button>
                    </div>
                </form>
            </section>

            <section class="card">
                <h2>Kiểm tra trạng thái giao diện</h2>
                <p class="muted">Chỉ mô phỏng màn hình; không thay đổi dữ liệu nghiệp vụ.</p>
                <div class="actions">
                    <button data-state="empty">Xem trạng thái rỗng</button>
                    <button data-state="error">Xem trạng thái lỗi</button>
                    <button data-state="">Bình thường</button>
                </div>
                <hr>
                <h3>Khôi phục bản demo</h3>
                <p class="muted">
                    Xóa dữ liệu chỉnh sửa và ảnh đã nộp trên trình duyệt này, sau đó nạp lại db.json.
                    Thao tác sẽ đăng xuất tài khoản.
                </p>
                <button class="danger" id="reset-data">Khôi phục dữ liệu mẫu</button>
            </section>
        </div>
    `;
}

function bindSettingsHandlers(ctx, me) {
    bindForm('settings-form', (payload) => {
        api.settingsSave({
            ...payload,
            emailNotifications: payload.emailNotifications === 'on'
        });
        toast('Đã lưu cài đặt.');
        ctx.refresh();
    });

    on('[data-state]', 'click', (_, button) => {
        sessionStorage.setItem('calculuslab.simulate', button.dataset.state);

        const destination =
            me.role === 'student'
                ? 'my-progress'
                : me.role === 'teacher'
                    ? 'class-stats'
                    : 'admin-dashboard';

        location.href = url(destination);
    });

    on('#reset-data', 'click', async () => {
        const confirmed = await confirmAction(
            'Khôi phục dữ liệu mẫu?',
            'Mọi ảnh và thay đổi cục bộ sẽ bị xóa. Dữ liệu mẫu gốc được giữ nguyên.'
        );

        if (!confirmed) {
            return;
        }

        await clearImages();
        await api.reset();
        location.href = url('login');
    });
}

export function profile(ctx) {
    const user = api.current();
    const studentProfile = api.student();

    ctx.html(`
        ${heading('Hồ sơ & Cài đặt', 'Quản lý thông tin cá nhân, tùy chỉnh giao diện và dữ liệu demo.')}
        <div class="split">
            <section class="card">
                <h2>Thông tin cá nhân</h2>
                <form id="profile-form">
                    ${input('fullName', 'Họ và tên *', user.fullName, 'text', 'required')}
                    ${input('email', 'Email *', user.email, 'email', 'required')}
                    ${input('department', 'Đơn vị / lớp', user.department || '')}
                    ${errorBox()}
                    <div class="actions">
                        <button class="primary" type="submit">Lưu hồ sơ</button>
                    </div>
                </form>
            </section>

            <aside class="card">
                <h2>${esc(user.fullName)}</h2>
                <p>${badge(user.role)} ${badge(user.status)}</p>
                ${studentProfile
                    ? `<p>Mã sinh viên: ${esc(studentProfile.studentCode)}</p><p>Lớp: ${esc(studentProfile.className)}</p>`
                    : ''
                }
                <p class="muted">Tạo ngày ${date(user.createdAt)}</p>
            </aside>
        </div>

        <div class="section-head">
            <div>
                <p class="eyebrow">Cài đặt hệ thống cá nhân</p>
                <h2>Tùy chỉnh giao diện & Dữ liệu demo</h2>
            </div>
        </div>
        ${settingsPanelsMarkup(user)}
    `);

    bindForm('profile-form', (payload) => {
        api.updateProfile(payload);
        toast('Đã lưu hồ sơ.');
        ctx.refresh();
    });

    bindSettingsHandlers(ctx, user);
}

export function settings(ctx) {
    const me = api.current();

    ctx.html(`
        ${heading(
            'Cài đặt',
            'Tùy chỉnh giao diện và quản lý dữ liệu demo.',
            link('profile', 'Về trang hồ sơ')
        )}
        ${settingsPanelsMarkup(me)}
    `);

    bindSettingsHandlers(ctx, me);
}

export function notifications(ctx) {
    const items = api.list('notifications')
        .filter((item) => {
            return item.recipientUserId === api.current().id;
        })
        .sort((a, b) => {
            return b.createdAt.localeCompare(a.createdAt);
        });

    const listHtml = items
        .map((item) => {
            const leaf = String(item.link || '').split('/').at(-1).replace('.html', '');
            const safePage = /^[a-z-]+$/.test(leaf) ? leaf : 'my-progress';

            return `
                <article class="card">
                    <p>
                        ${item.read ? '<span class="tag">Đã đọc</span>' : '<span class="tag pending">Chưa đọc</span>'}
                        <small>${date(item.createdAt)}</small>
                    </p>
                    <h2>${esc(item.title)}</h2>
                    <p>${esc(item.message)}</p>
                    <div class="actions">
                        ${link(safePage, 'Xem chi tiết')}
                        ${!item.read ? `<button data-read="${esc(item.id)}">Đánh dấu đã đọc</button>` : ''}
                    </div>
                </article>
            `;
        })
        .join('');

    ctx.html(`
        ${heading('Thông báo', 'Các cập nhật về bài làm và tài khoản.')}
        <div class="stack">
            ${listHtml || empty('Chưa có thông báo.')}
        </div>
    `);

    on('[data-read]', 'click', (_, button) => {
        api.markRead(button.dataset.read);
        ctx.refresh();
    });
}

export function errorPage(ctx, code) {
    const title = code === 403 ? 'Bạn chưa có quyền truy cập' : 'Không tìm thấy trang';
    const message = code === 403
        ? 'Hãy đăng nhập tài khoản đúng vai trò hoặc quay về không gian của bạn.'
        : 'Liên kết có thể đã thay đổi hoặc nội dung không còn tồn tại.';

    ctx.html(`
        <section class="screen-error">
            <strong>${code}</strong>
            <h1>${title}</h1>
            <p class="muted">${message}</p>
            <div class="actions">
                ${link('index', 'Về trang chủ', {}, true)}
                ${link('login', 'Đăng nhập')}
            </div>
        </section>
    `);
}
