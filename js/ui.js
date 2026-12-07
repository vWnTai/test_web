import * as api from './api.js';

export const labels = {
    active: 'Hoạt động',
    archived: 'Lưu trữ',
    published: 'Đã xuất bản',
    draft: 'Bản nháp',
    closed: 'Đã đóng',
    cancelled: 'Đã hủy',
    pending: 'Chờ duyệt',
    rejected: 'Bị từ chối',
    disabled: 'Vô hiệu hóa',
    open: 'Đang mở',
    submitted: 'Chờ chấm',
    graded: 'Đã chấm',
    invalidated: 'Vô hiệu hóa',
    student: 'Sinh viên',
    teacher: 'Giảng viên',
    admin: 'Quản trị viên',
    easy: 'Dễ',
    medium: 'Trung bình',
    hard: 'Khó',
    mcq: 'Trắc nghiệm',
    essay: 'Tự luận'
};

const base = new URL('../', import.meta.url);

export function esc(value) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };

    return String(value ?? '').replace(/[&<>"']/g, (char) => {
        return map[char];
    });
}

export function url(page, params = {}) {
    const targetPath = page === 'index' ? 'index.html' : 'pages/' + page + '.html';
    const resolved = new URL(targetPath, base);

    Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
            resolved.searchParams.set(key, value);
        }
    });

    return resolved.href;
}

export function date(value) {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'short',
        timeStyle: 'short'
    });
}

export function number(value) {
    if (value == null) {
        return '—';
    }

    return Number(value).toLocaleString('vi-VN', {
        maximumFractionDigits: 2
    });
}

export function link(page, text, params = {}, primary = false) {
    const variant = primary ? ' primary' : '';

    return `<a class="button${variant}" href="${esc(url(page, params))}">${esc(text)}</a>`;
}

export function badge(status) {
    return `<span class="tag ${esc(status)}">${esc(labels[status] || status)}</span>`;
}

export function heading(title, subtitle = '', actions = '') {
    return `
        <div class="page-heading">
            <div>
                <h1>${esc(title)}</h1>
                <p>${esc(subtitle)}</p>
            </div>
            ${actions}
        </div>
    `;
}

export function empty(text = 'Chưa có dữ liệu.', action = '') {
    return `
        <div class="empty">
            <h2>${esc(text)}</h2>
            <p>Hãy thử thay đổi bộ lọc hoặc quay lại sau.</p>
            ${action}
        </div>
    `;
}

export function metric(label, value, detail = '') {
    return `
        <div class="card">
            <div class="metric-label">${esc(label)}</div>
            <div class="metric">${esc(value)}</div>
            <small>${esc(detail)}</small>
        </div>
    `;
}

export function input(name, label, value = '', type = 'text', attrs = '') {
    return `
        <label for="${esc(name)}">${esc(label)}</label>
        <input
            id="${esc(name)}"
            name="${esc(name)}"
            type="${type}"
            value="${esc(value)}"
            ${attrs}
        >
    `;
}

export function textarea(name, label, value = '', attrs = '') {
    return `
        <label for="${esc(name)}">${esc(label)}</label>
        <textarea id="${esc(name)}" name="${esc(name)}" ${attrs}>${esc(value)}</textarea>
    `;
}

export function options(items, value, key = 'title') {
    return items.map((item) => {
        const selected = String(value) === String(item.id) ? 'selected' : '';
        return `<option value="${esc(item.id)}" ${selected}>${esc(item[key] || item.id)}</option>`;
    }).join('');
}

export function select(name, label, optionsHtml) {
    return `
        <label for="${esc(name)}">${esc(label)}</label>
        <select id="${esc(name)}" name="${esc(name)}">
            ${optionsHtml}
        </select>
    `;
}

export function states(values, currentValue) {
    return values.map((item) => {
        const selected = currentValue === item ? 'selected' : '';
        return `<option value="${item}" ${selected}>${esc(labels[item] || item)}</option>`;
    }).join('');
}

export function errorBox() {
    return '<div class="form-error" role="alert"></div>';
}

export function table(headers, rows) {
    if (!rows.length) {
        return empty();
    }

    const headHtml = headers.map((header) => {
        return `<th scope="col">${esc(header)}</th>`;
    }).join('');

    const bodyHtml = rows.map((cells) => {
        const rowCells = cells.map((cell) => {
            return `<td>${cell}</td>`;
        }).join('');
        return `<tr>${rowCells}</tr>`;
    }).join('');

    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>${headHtml}</tr>
                </thead>
                <tbody>
                    ${bodyHtml}
                </tbody>
            </table>
        </div>
    `;
}

export function chart(buckets, title = 'Phân bố điểm') {
    const max = Math.max(1, ...buckets.map((item) => {
        return item.value;
    }));

    const ariaText = title + ': ' + buckets.map((item) => {
        return item.label + ' ' + item.value;
    }).join(', ');

    const barsHtml = buckets.map((bucket, index) => {
        const width = 500 / buckets.length;
        const x = 60 + index * width;
        const height = (bucket.value / max) * 160;

        return `
            <rect
                x="${x + 12}"
                y="${190 - height}"
                width="${width - 24}"
                height="${height}"
                rx="6"
                fill="#6556da"
            />
            <text
                x="${x + width / 2}"
                y="${180 - height}"
                text-anchor="middle"
                fill="currentColor"
                font-size="15"
            >
                ${bucket.value}
            </text>
            <text
                x="${x + width / 2}"
                y="220"
                text-anchor="middle"
                fill="currentColor"
                font-size="14"
            >
                ${esc(bucket.label)}
            </text>
        `;
    }).join('');

    return `
        <svg
            viewBox="0 0 600 250"
            class="bar-chart"
            role="img"
            aria-label="${esc(ariaText)}"
        >
            <title>${esc(title)}</title>
            ${barsHtml}
        </svg>
    `;
}

export function toast(text) {
    const el = document.getElementById('toast');

    el.textContent = text;
    el.classList.add('visible');

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
        el.classList.remove('visible');
    }, 4500);
}

export function closeModal() {
    const dialog = document.getElementById('modal');

    if (dialog.open && dialog.close) {
        dialog.close();
    } else {
        dialog.removeAttribute('open');
    }

    dialog.replaceChildren();
}

export function modal(title, body) {
    const dialog = document.getElementById('modal');

    dialog.innerHTML = `
        <div class="dialog-heading">
            <h2 id="modal-title">${esc(title)}</h2>
            <button type="button" aria-label="Đóng hộp thoại" data-close-modal>×</button>
        </div>
        ${body}
    `;

    dialog.querySelector('[data-close-modal]').onclick = closeModal;

    if (!dialog.open) {
        if (dialog.showModal) {
            dialog.showModal();
        } else {
            dialog.setAttribute('open', '');
        }
    }

    return dialog;
}

export function confirmAction(title, message) {
    return new Promise((resolve) => {
        const dialog = modal(
            title,
            `
                <p>${esc(message)}</p>
                <div class="actions">
                    <button type="button" data-yes class="primary">Xác nhận</button>
                    <button type="button" data-no>Hủy</button>
                </div>
            `
        );

        const finish = (accepted) => {
            closeModal();
            resolve(accepted);
        };

        dialog.querySelector('[data-yes]').onclick = () => {
            finish(true);
        };

        dialog.querySelector('[data-no]').onclick = () => {
            finish(false);
        };

        dialog.querySelector('[data-close-modal]').onclick = () => {
            finish(false);
        };

        dialog.addEventListener(
            'cancel',
            () => {
                resolve(false);
            },
            { once: true }
        );
    });
}

export function bindForm(id, handler) {
    const form = document.getElementById(id);

    if (!form) {
        return;
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const errorElement = form.querySelector('.form-error');
        errorElement.textContent = '';

        if (!form.reportValidity()) {
            return;
        }

        const submitButton = form.querySelector('[type=submit]');

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            await handler(Object.fromEntries(new FormData(form)), form);
        } catch (error) {
            errorElement.textContent = error.message;
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
}

export function on(selector, eventName, handler, root = document) {
    root.querySelectorAll(selector).forEach((element) => {
        element.addEventListener(eventName, async (event) => {
            try {
                await handler(event, element);
            } catch (error) {
                toast(error.message);
            }
        });
    });
}

export function shell(page) {
    const user = api.current();
    const role = user?.role;

    const navs = {
        guest: [
            ['index', 'Trang chủ'],
            ['courses', 'Khóa học'],
            ['gallery', 'Gallery đồ thị']
        ],
        student: [
            ['courses', 'Khóa học'],
            ['lesson-view', 'Học bài'],
            ['practice', 'Luyện tập'],
            ['exam-taking', 'Kiểm tra'],
            ['my-progress', 'Tiến độ'],
            ['flashcards', 'Thẻ công thức']
        ],
        teacher: [
            ['lesson-editor', 'Bài giảng'],
            ['assignment-manager', 'Bài tập & đề'],
            ['question-bank', 'Ngân hàng câu hỏi'],
            ['grading', 'Chấm bài'],
            ['class-stats', 'Thống kê lớp']
        ],
        admin: [
            ['admin-dashboard', 'Tổng quan'],
            ['admin-users', 'Tài khoản'],
            ['admin-courses', 'Khóa học & chương']
        ]
    };

    const unreadCount = api.list('notifications').filter((item) => {
        return item.recipientUserId === user?.id && !item.read;
    }).length;

    const accountHtml = user
        ? `
            <small>${esc(user.fullName)}</small>
            <a class="button" href="${url('notifications')}">
                <span class="notification-label">Thông báo</span> ${unreadCount}
            </a>
            <a
                class="button"
                href="${url('profile')}"
                ${page === 'profile' || page === 'settings' ? 'aria-current="page"' : ''}
            >
                Hồ sơ
            </a>
            <button id="logout">Đăng xuất</button>
        `
        : link('login', 'Đăng nhập') + link('register', 'Đăng ký', {}, true);

    const navItemsHtml = (navs[role] || navs.guest).map(([targetPage, text]) => {
        const activeAttr = targetPage === page ? 'class="active" aria-current="page"' : '';
        return `<a href="${url(targetPage)}" ${activeAttr}>${text}</a>`;
    }).join('');

    document.getElementById('header').innerHTML = `
        <div class="topbar">
            <a class="brand" href="${url('index')}">
                <span class="brand-mark">∫</span>
                CalculusLab
            </a>
            <span class="role-tag">${esc(labels[role] || 'Khám phá Giải tích')}</span>
            <div class="account">
                ${accountHtml}
                <button
                    class="menu-toggle"
                    aria-expanded="false"
                    aria-controls="main-nav"
                    id="menu-toggle"
                >
                    Menu
                </button>
            </div>
        </div>
        <div class="nav-shell collapsed" id="main-nav">
            <nav class="nav" aria-label="Điều hướng chính">
                ${navItemsHtml}
            </nav>
        </div>
    `;

    const menuButton = document.getElementById('menu-toggle');
    menuButton.onclick = () => {
        const navShell = document.getElementById('main-nav');
        navShell.classList.toggle('collapsed');
        menuButton.setAttribute('aria-expanded', !navShell.classList.contains('collapsed'));
    };

    document.getElementById('logout')?.addEventListener('click', () => {
        api.logout();
        location.href = url('index');
    });

    const userSetting = api.list('settings').find((item) => {
        return item.scope === 'user' && item.userId === user?.id;
    });

    document.body.classList.toggle('dark', userSetting?.theme === 'dark');
    document.documentElement.style.fontSize = userSetting?.fontSize === 'large' ? '18px' : '16px';
}
