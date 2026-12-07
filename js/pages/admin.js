import * as api from '../api.js';
import {
    esc,
    link,
    heading,
    input,
    textarea,
    select,
    options,
    states,
    errorBox,
    bindForm,
    toast,
    badge,
    empty,
    on,
    table,
    modal,
    closeModal,
    confirmAction,
    metric,
    chart
} from '../ui.js';

export function users(ctx) {
    ctx.html(`
        ${heading(
            'Quản lý tài khoản',
            'Duyệt yêu cầu, phân vai trò và quản lý trạng thái tài khoản.',
            '<button id="create-user" class="primary">Tạo tài khoản</button>'
        )}
        <div class="toolbar">
            <input
                id="user-search"
                aria-label="Tìm tài khoản"
                placeholder="Tên, email hoặc mã sinh viên"
            >
            <select id="user-role" aria-label="Vai trò">
                <option value="">Tất cả vai trò</option>
                ${states(['student', 'teacher', 'admin'], '')}
            </select>
            <select id="user-status" aria-label="Trạng thái">
                <option value="">Tất cả trạng thái</option>
                ${states(['pending', 'active', 'rejected', 'disabled'], '')}
            </select>
        </div>
        <section class="card" id="user-table"></section>
    `);

    const paint = () => {
        const query = document.getElementById('user-search').value.toLowerCase();
        const role = document.getElementById('user-role').value;
        const status = document.getElementById('user-status').value;
        const allStudents = api.list('students');

        const filteredUsers = api.list('users').filter((user) => {
            const studentRecord = allStudents.find((item) => {
                return item.userId === user.id;
            });
            const haystack = (user.fullName + ' ' + user.email + ' ' + studentRecord?.studentCode).toLowerCase();

            return haystack.includes(query) && (!role || user.role === role) && (!status || user.status === status);
        });

        const rows = filteredUsers.map((user) => {
            const studentRecord = allStudents.find((item) => {
                return item.userId === user.id;
            });
            const nextStatus = user.status === 'disabled' ? 'active' : 'disabled';
            const toggleLabel = user.status === 'disabled' ? 'Kích hoạt' : 'Vô hiệu hóa';

            return [
                esc(user.fullName),
                `${esc(user.email)}<br><small>${esc(studentRecord?.studentCode || user.department || '')}</small>`,
                badge(user.role),
                badge(user.status),
                `
                    <div class="actions">
                        <button data-edit-user="${esc(user.id)}">Sửa / duyệt</button>
                        ${user.status === 'pending' ? `<button data-approve-user="${esc(user.id)}">Duyệt</button>` : ''}
                        ${user.id !== api.current().id
                            ? `<button data-user-state="${esc(user.id)}" data-status="${nextStatus}">${toggleLabel}</button>`
                            : ''
                        }
                    </div>
                `
            ];
        });

        document.getElementById('user-table').innerHTML = table(
            ['Tài khoản', 'Thông tin', 'Vai trò', 'Trạng thái', 'Thao tác'],
            rows
        );

        on('[data-edit-user]', 'click', (_, button) => {
            userForm(ctx, api.get('users', button.dataset.editUser));
        });

        on('[data-approve-user]', 'click', async (_, button) => {
            const user = api.get('users', button.dataset.approveUser);
            const confirmed = await confirmAction(
                'Duyệt tài khoản?',
                'Xác nhận thông tin của ' + user.fullName + ' trước khi kích hoạt.'
            );

            if (confirmed) {
                api.adminUser({ ...user, status: 'active' }, user.id);
                toast('Đã duyệt tài khoản.');
                paint();
            }
        });

        on('[data-user-state]', 'click', async (_, button) => {
            const confirmed = await confirmAction(
                'Cập nhật tài khoản?',
                'Thay đổi trạng thái đăng nhập; giữ nguyên lịch sử bài làm.'
            );

            if (confirmed) {
                const user = api.get('users', button.dataset.userState);
                api.adminUser({ ...user, status: button.dataset.status }, user.id);
                paint();
            }
        });
    };

    on('#user-search', 'input', paint);
    on('#user-role, #user-status', 'change', paint);
    on('#create-user', 'click', () => {
        userForm(ctx);
    });
    paint();
}

function userForm(ctx, user) {
    const studentRecord = api.list('students').find((item) => {
        return item.userId === user?.id;
    });

    modal(
        user ? 'Cập nhật tài khoản' : 'Tạo tài khoản',
        `
            <form id="user-form">
                ${input('fullName', 'Họ và tên *', user?.fullName || '', 'text', 'required')}
                ${input('email', 'Email *', user?.email || '', 'email', 'required')}
                ${input(
                    'demoPasscode',
                    user ? 'Mật khẩu demo mới (để trống để giữ nguyên)' : 'Mật khẩu demo *',
                    '',
                    'password',
                    user ? 'minlength="8"' : 'required minlength="8"'
                )}
                <div class="form-row">
                    <div>
                        ${select('role', 'Vai trò', states(['student', 'teacher', 'admin'], user?.role || 'student'))}
                    </div>
                    <div>
                        ${select('status', 'Trạng thái', states(['pending', 'active', 'rejected', 'disabled'], user?.status || 'active'))}
                    </div>
                </div>
                ${input(
                    'studentCode',
                    'Mã sinh viên (bắt buộc khi tạo sinh viên)',
                    studentRecord?.studentCode || '',
                    'text',
                    studentRecord ? 'readonly' : ''
                )}
                ${input('className', 'Lớp', studentRecord?.className || '')}
                ${input('department', 'Đơn vị', user?.department || '')}
                ${textarea('rejectionReason', 'Lý do nếu từ chối', user?.rejectionReason || '')}
                ${errorBox()}
                <div class="actions">
                    <button class="primary" type="submit">Lưu tài khoản</button>
                </div>
            </form>
        `
    );

    bindForm('user-form', (payload) => {
        if (user && !payload.demoPasscode) {
            delete payload.demoPasscode;
        }

        api.adminUser(payload, user?.id);
        closeModal();
        toast('Đã cập nhật tài khoản.');
        ctx.refresh();
    });
}

export function courses(ctx) {
    const items = api.list('courses');

    ctx.html(`
        ${heading(
            'Khóa học & chương',
            'Quản lý chương trình và sắp xếp học liệu.',
            '<button class="primary" id="new-course">Tạo khóa học</button>'
        )}
        <div class="toolbar">
            <input
                id="course-search"
                aria-label="Tìm khóa học"
                placeholder="Tìm tên hoặc mã khóa"
            >
            <select id="course-status" aria-label="Trạng thái">
                <option value="">Tất cả trạng thái</option>
                ${states(['active', 'archived'], '')}
            </select>
        </div>
        <section class="card" id="admin-course-table"></section>
        <section class="card" style="margin-top: 24px" id="chapters-panel"></section>
    `);

    const paint = () => {
        const query = document.getElementById('course-search').value.toLowerCase();
        const state = document.getElementById('course-status').value;

        const filteredCourses = items.filter((course) => {
            const matchesText = (course.title + ' ' + course.code).toLowerCase().includes(query);
            const matchesStatus = !state || course.status === state;

            return matchesText && matchesStatus;
        });

        const rows = filteredCourses.map((course) => {
            const instructor = api.get('users', course.instructorId);
            const nextStatus = course.status === 'active' ? 'archived' : 'active';
            const toggleLabel = course.status === 'active' ? 'Lưu trữ' : 'Khôi phục';

            return [
                `${esc(course.title)}<br><small>${esc(course.code)}</small>`,
                esc(course.semester),
                esc(instructor?.fullName || 'Chưa phân công'),
                badge(course.status),
                `
                    <div class="actions">
                        <button data-edit-course="${esc(course.id)}">Sửa</button>
                        ${link('admin-courses', 'Chương', { id: course.id })}
                        <button data-course-state="${esc(course.id)}" data-status="${nextStatus}">
                            ${toggleLabel}
                        </button>
                    </div>
                `
            ];
        });

        document.getElementById('admin-course-table').innerHTML = table(
            ['Khóa học', 'Học kỳ', 'Giảng viên', 'Trạng thái', 'Thao tác'],
            rows
        );

        on('[data-edit-course]', 'click', (_, button) => {
            courseForm(ctx, api.get('courses', button.dataset.editCourse));
        });

        on('[data-course-state]', 'click', async (_, button) => {
            const confirmed = await confirmAction(
                'Cập nhật trạng thái khóa?',
                'Lưu trữ ngừng nhận đăng ký/lượt làm mới và giữ nguyên lịch sử học tập.'
            );

            if (confirmed) {
                api.changeStatus('courses', button.dataset.courseState, button.dataset.status);
                ctx.refresh();
            }
        });
    };

    on('#new-course', 'click', () => {
        courseForm(ctx);
    });
    on('#course-search', 'input', paint);
    on('#course-status', 'change', paint);
    paint();

    const selectedCourse = items.find((course) => {
        return course.id === ctx.param('id');
    }) || items[0];
    const panel = document.getElementById('chapters-panel');

    if (!selectedCourse) {
        panel.innerHTML = empty('Chưa có khóa học.');
        return;
    }

    const chapters = api.list('chapters')
        .filter((chapter) => {
            return chapter.courseId === selectedCourse.id;
        })
        .sort((a, b) => {
            return a.order - b.order;
        });

    const chapterRows = chapters.map((chapter, index) => {
        const lessonCount = api.list('lessons').filter((lesson) => {
            return lesson.chapterId === chapter.id;
        }).length;
        const nextStatus = chapter.status === 'active' ? 'cancelled' : 'active';
        const toggleLabel = chapter.status === 'active' ? 'Hủy chương' : 'Khôi phục';

        return [
            index + 1,
            esc(chapter.title),
            lessonCount,
            badge(chapter.status),
            `
                <div class="actions">
                    <button
                        aria-label="Đưa chương lên"
                        data-move="${esc(chapter.id)}"
                        data-delta="-1"
                        ${index === 0 ? 'disabled' : ''}
                    >
                        Lên
                    </button>
                    <button
                        aria-label="Đưa chương xuống"
                        data-move="${esc(chapter.id)}"
                        data-delta="1"
                        ${index === chapters.length - 1 ? 'disabled' : ''}
                    >
                        Xuống
                    </button>
                    <button data-edit-chapter="${esc(chapter.id)}">Sửa</button>
                    <button data-chapter-state="${esc(chapter.id)}" data-status="${nextStatus}">
                        ${toggleLabel}
                    </button>
                </div>
            `
        ];
    });

    panel.innerHTML = `
        <div class="page-heading">
            <div>
                <h2>${esc(selectedCourse.title)}</h2>
                <p>Chương trình học</p>
            </div>
            <button id="new-chapter">Thêm chương</button>
        </div>
        ${table(['Thứ tự', 'Chương', 'Bài giảng', 'Trạng thái', 'Thao tác'], chapterRows)}
    `;

    on('#new-chapter', 'click', () => {
        chapterForm(ctx, selectedCourse);
    });

    on('[data-edit-chapter]', 'click', (_, button) => {
        chapterForm(ctx, selectedCourse, api.get('chapters', button.dataset.editChapter));
    });

    on('[data-move]', 'click', (_, button) => {
        api.moveChapter(button.dataset.move, Number(button.dataset.delta));
        ctx.refresh();
    });

    on('[data-chapter-state]', 'click', async (_, button) => {
        const confirmed = await confirmAction(
            'Cập nhật chương?',
            'Không xóa bài giảng hoặc bài nộp liên quan.'
        );

        if (confirmed) {
            api.changeStatus('chapters', button.dataset.chapterState, button.dataset.status);
            ctx.refresh();
        }
    });
}

function courseForm(ctx, course) {
    const teachers = api.list('users').filter((user) => {
        return user.role === 'teacher' && user.status === 'active';
    });

    modal(
        course ? 'Sửa khóa học' : 'Tạo khóa học',
        `
            <form id="course-form">
                ${input('title', 'Tên khóa học *', course?.title || '', 'text', 'required')}
                ${input('code', 'Mã khóa học *', course?.code || '', 'text', 'required')}
                ${input('semester', 'Học kỳ *', course?.semester || 'HK1 2026-2027', 'text', 'required')}
                ${textarea('description', 'Mô tả', course?.description || '')}
                ${select('instructorId', 'Giảng viên phụ trách *', options(teachers, course?.instructorId, 'fullName'))}
                ${select('status', 'Trạng thái', states(['active', 'archived'], course?.status || 'active'))}
                ${errorBox()}
                <div class="actions">
                    <button class="primary" type="submit">Lưu khóa học</button>
                </div>
            </form>
        `
    );

    bindForm('course-form', (payload) => {
        api.courseSave(payload, course?.id);
        closeModal();
        toast('Đã lưu khóa học.');
        ctx.refresh();
    });
}

function chapterForm(ctx, course, chapter) {
    modal(
        chapter ? 'Sửa chương' : 'Thêm chương',
        `
            <form id="chapter-form">
                ${input('title', 'Tên chương *', chapter?.title || '', 'text', 'required')}
                ${textarea('summary', 'Mô tả', chapter?.summary || '')}
                ${errorBox()}
                <div class="actions">
                    <button class="primary" type="submit">Lưu chương</button>
                </div>
            </form>
        `
    );

    bindForm('chapter-form', (payload) => {
        api.chapterSave(
            {
                ...payload,
                courseId: course.id,
                status: chapter?.status || 'active'
            },
            chapter?.id
        );
        closeModal();
        toast('Đã lưu chương.');
        ctx.refresh();
    });
}

export function dashboard(ctx) {
    const allUsers = api.list('users');
    const allCourses = api.list('courses');
    const allLessons = api.list('lessons');
    const allSubmissions = api.list('submissions');
    const system = api.list('settings').find((item) => {
        return item.scope === 'system';
    }) || {};

    const activeUsersCount = allUsers.filter((user) => {
        return user.status === 'active';
    }).length;
    const pendingUsersCount = allUsers.filter((user) => {
        return user.status === 'pending';
    }).length;
    const activeCoursesCount = allCourses.filter((course) => {
        return course.status === 'active';
    }).length;
    const publishedLessonsCount = allLessons.filter((lesson) => {
        return lesson.status === 'published';
    }).length;

    const submissionBuckets = [
        {
            label: 'Bản nháp',
            value: allSubmissions.filter((item) => {
                return item.status === 'draft';
            }).length
        },
        {
            label: 'Chờ chấm',
            value: allSubmissions.filter((item) => {
                return item.status === 'submitted';
            }).length
        },
        {
            label: 'Đã chấm',
            value: allSubmissions.filter((item) => {
                return item.status === 'graded';
            }).length
        }
    ];

    ctx.html(`
        ${heading('Tổng quan hệ thống', 'Dữ liệu hiện tại của CalculusLab trên trình duyệt này.')}
        <div class="grid">
            ${metric('Người dùng hoạt động', activeUsersCount, pendingUsersCount + ' yêu cầu chờ duyệt')}
            ${metric('Khóa học hoạt động', activeCoursesCount)}
            ${metric('Bài đã xuất bản', publishedLessonsCount)}
        </div>

        <div class="split" style="margin-top: 24px">
            <section class="card">
                <h2>Tình hình bài làm</h2>
                ${chart(submissionBuckets, 'Trạng thái bài làm')}
                <div class="actions">
                    ${link('admin-users', 'Duyệt tài khoản')}
                    ${link('admin-courses', 'Quản lý chương trình')}
                </div>
            </section>

            <section class="card">
                <h2>Cấu hình hệ thống</h2>
                <form id="system-form">
                    <label class="check">
                        <input
                            type="checkbox"
                            name="allowSelfRegistration"
                            ${system.allowSelfRegistration !== false ? 'checked' : ''}
                        >
                        Cho phép sinh viên đăng ký mới
                    </label>
                    <label class="check">
                        <input
                            type="checkbox"
                            name="maintenanceMode"
                            ${system.maintenanceMode ? 'checked' : ''}
                        >
                        Bảo trì: tạm dừng không gian học và giảng dạy
                    </label>
                    <p class="muted">Thang điểm 10. Tự luận và ảnh bài làm được chấm thủ công.</p>
                    ${errorBox()}
                    <div class="actions">
                        <button class="primary" type="submit">Lưu cấu hình</button>
                    </div>
                </form>
            </section>
        </div>
    `);

    bindForm('system-form', (payload) => {
        api.settingsSave(
            {
                allowSelfRegistration: payload.allowSelfRegistration === 'on',
                maintenanceMode: payload.maintenanceMode === 'on',
                defaultGradingScale: 10
            },
            true
        );
        toast('Đã lưu cấu hình hệ thống.');
        ctx.refresh();
    });
}
