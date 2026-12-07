import * as api from './api.js';
import * as publicPages from './pages/public.js';
import * as common from './pages/common.js';
import * as studentPages from './pages/student.js';
import * as teacher from './pages/teacher.js';
import * as admin from './pages/admin.js';
import {
    esc,
    heading,
    empty,
    link,
    shell,
    closeModal
} from './ui.js';

const routes = {
    index: publicPages.home,
    courses: publicPages.courses,
    gallery: publicPages.gallery,
    login: common.login,
    register: common.register,
    'forgot-password': common.forgot,
    profile: common.profile,
    settings: common.settings,
    notifications: common.notifications,
    'lesson-view': studentPages.lesson,
    practice: studentPages.practice,
    'exam-taking': studentPages.exam,
    'my-progress': studentPages.progress,
    flashcards: studentPages.flashcards,
    'lesson-editor': teacher.lessons,
    'assignment-manager': teacher.assignments,
    'question-bank': teacher.bank,
    grading: teacher.grading,
    'class-stats': teacher.stats,
    'admin-users': admin.users,
    'admin-courses': admin.courses,
    'admin-dashboard': admin.dashboard,
    '403': (ctx) => {
        common.errorPage(ctx, 403);
    },
    '404': (ctx) => {
        common.errorPage(ctx, 404);
    }
};

const permissions = {
    student: [
        'lesson-view',
        'practice',
        'exam-taking',
        'my-progress',
        'flashcards'
    ],
    teacher: [
        'lesson-editor',
        'assignment-manager',
        'question-bank',
        'grading',
        'class-stats'
    ],
    admin: [
        'admin-users',
        'admin-courses',
        'admin-dashboard'
    ],
    shared: [
        'profile',
        'settings',
        'notifications'
    ]
};

let cleanups = [];
let generation = 0;

export function dispose() {
    cleanups.splice(0).forEach((fn) => {
        try {
            fn();
        } catch {
        }
    });
}

export async function render() {
    dispose();
    closeModal();

    const token = ++generation;
    const page = document.body.dataset.page || 'index';
    const main = document.getElementById('main');
    const user = api.current();

    shell(page);

    const ctx = {
        param: (key) => {
            return new URLSearchParams(location.search).get(key);
        },
        html: (content) => {
            if (token === generation) {
                main.innerHTML = content;
            }
        },
        refresh: () => {
            return render();
        },
        addCleanup: (fn) => {
            cleanups.push(fn);
        },
        setParams: (values) => {
            const nextUrl = new URL(location.href);

            for (const [key, value] of Object.entries(values)) {
                if (value) {
                    nextUrl.searchParams.set(key, value);
                } else {
                    nextUrl.searchParams.delete(key);
                }
            }

            history.replaceState(null, '', nextUrl);
            return render();
        }
    };

    const required = Object.entries(permissions).find(([, pages]) => {
        return pages.includes(page);
    })?.[0];

    if (required && (!user || user.status !== 'active')) {
        ctx.html(
            heading(
                'Đăng nhập để tiếp tục',
                'Bạn cần tài khoản đang hoạt động để sử dụng chức năng này.'
            ) + link('login', 'Đăng nhập', {}, true)
        );
        return;
    }

    if (required && required !== 'shared' && user.role !== required) {
        common.errorPage(ctx, 403);
        return;
    }

    const systemSetting = api.list('settings').find((item) => {
        return item.scope === 'system';
    });
    const maintenance = systemSetting?.maintenanceMode;

    if (
        maintenance &&
        user?.role !== 'admin' &&
        !['login', 'forgot-password', '403', '404'].includes(page)
    ) {
        ctx.html(
            heading(
                'Hệ thống đang bảo trì',
                'Vui lòng quay lại sau. Quản trị viên vẫn có thể đăng nhập để mở lại hệ thống.'
            ) + link('login', 'Đăng nhập')
        );
        return;
    }

    const simulatedState = sessionStorage.getItem('calculuslab.simulate');

    if (simulatedState && required && page !== 'settings' && page !== 'profile') {
        if (simulatedState === 'error') {
            ctx.html(`
                <section class="screen-error">
                    <h1>Không tải được dữ liệu</h1>
                    <p>Đang mô phỏng lỗi kết nối. Dữ liệu vẫn được giữ.</p>
                    <button id="exit-simulate" class="primary">Thử lại</button>
                </section>
            `);
        } else {
            ctx.html(
                empty(
                    'Chưa có dữ liệu trong màn hình mô phỏng.',
                    '<button id="exit-simulate">Thoát mô phỏng</button>'
                )
            );
        }

        document.getElementById('exit-simulate').onclick = () => {
            sessionStorage.removeItem('calculuslab.simulate');
            render();
        };
        return;
    }

    try {
        const handler = routes[page] || routes['404'];
        await handler(ctx);
    } catch (error) {
        if (token !== generation) {
            return;
        }

        ctx.html(`
            <section class="screen-error">
                <h1>Chưa thể tải màn hình</h1>
                <p>${esc(error.message)}</p>
                <button id="retry-render" class="primary">Thử lại</button>
                ${link('index', 'Về trang chủ')}
            </section>
        `);

        document.getElementById('retry-render').onclick = () => {
            render();
        };
    }
}

export async function boot() {
    const main = document.getElementById('main');

    main.innerHTML = `
        <div class="loading" role="status">
            <div class="spinner"></div>
            Đang tải không gian học tập…
        </div>
    `;

    try {
        await api.init();
        await render();
    } catch (error) {
        main.innerHTML = `
            <section class="screen-error">
                <h1>Không tải được dữ liệu</h1>
                <p>${esc(error.message)}</p>
                <p>Chạy <code>npm start</code> và mở địa chỉ HTTP. Nếu dữ liệu cục bộ bị hỏng, có thể khôi phục bản mẫu.</p>
                <button id="retry-boot">Thử lại</button>
                <button id="recover-storage">Khôi phục dữ liệu mẫu</button>
            </section>
        `;

        document.getElementById('retry-boot').onclick = boot;
        document.getElementById('recover-storage').onclick = () => {
            if (globalThis.confirm('Xóa thay đổi cục bộ và khôi phục dữ liệu mẫu?')) {
                localStorage.removeItem(api.KEY);
                sessionStorage.removeItem(api.SESSION);
                boot();
            }
        };
    }
}
