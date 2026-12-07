import * as api from '../api.js';
import {
    esc,
    link,
    heading,
    badge,
    empty,
    on,
    modal,
    toast
} from '../ui.js';
import {
    graphMarkup,
    mountGraph
} from '../graph.js';

function courseCard(course) {
    return `
        <article class="card">
            <div class="course-visual">
                <span>${esc(course.code)}</span>
                <span>∫</span>
            </div>
            ${badge(course.status)}
            <h2 style="margin-top: 16px">${esc(course.title)}</h2>
            <p class="muted">${esc(course.description)}</p>
            <small>${esc(course.semester)}</small>
            <div class="actions">
                ${link('courses', 'Xem chương trình', { id: course.id }, true)}
            </div>
        </article>
    `;
}

export function home(ctx) {
    const courses = api.list('courses').filter((course) => {
        return course.status === 'active';
    });

    const features = [
        [
            '∂',
            'Đồ thị chuyển động',
            'Kéo tham số, xem tiếp tuyến và tổng Riemann thay đổi theo từng thao tác.'
        ],
        [
            '≡',
            'Lời giải từng bước',
            'Đi từ công thức đến lập luận. Chủ động tiến và lùi qua từng bước giải.'
        ],
        [
            '∫',
            'Luyện tập có phản hồi',
            'Làm bài trực tuyến hoặc nộp ảnh bài giải trên giấy để giảng viên chấm.'
        ]
    ];

    const featureCardsHtml = features
        .map(([icon, title, description]) => {
            return `
                <article class="card">
                    <div class="feature-number">${icon}</div>
                    <h2>${title}</h2>
                    <p class="muted">${description}</p>
                </article>
            `;
        })
        .join('');

    ctx.html(`
        <section class="hero">
            <div>
                <p class="eyebrow">Không gian học Giải tích</p>
                <h1>Nhìn thấy toán học.<br>Hiểu sâu từng bước.</h1>
                <p class="lead">
                    Khám phá ý nghĩa của giới hạn, đạo hàm và tích phân qua đồ thị tương tác.
                    Luyện tập, nhận phản hồi và theo dõi từng tiến bộ.
                </p>
                <div class="actions">
                    ${link('courses', 'Khám phá khóa học', {}, true)}
                    ${link('gallery', 'Thử phòng đồ thị')}
                </div>
                <p class="muted" style="margin-top: 24px">
                    Giải tích 1 & 2 · Dành cho sinh viên đại học
                </p>
            </div>

            <div class="hero-art">
                <div class="eyebrow">Đạo hàm trong một hình vẽ</div>
                <svg
                    viewBox="0 0 520 300"
                    role="img"
                    aria-label="Parabol y=x bình phương và tiếp tuyến tại điểm 1,1"
                >
                    <defs>
                        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                            <path d="M40 0H0V40" fill="none" stroke="#dfe5ef" />
                        </pattern>
                    </defs>
                    <rect width="520" height="300" fill="url(#grid)" />
                    <path d="M30 240H500M260 15V285" fill="none" stroke="#aab7cc" />
                    <path d="M100 15Q260 460 420 15" fill="none" stroke="#4338ca" stroke-width="4" />
                    <path
                        d="M225 280L420 45"
                        fill="none"
                        stroke="#b56813"
                        stroke-width="3"
                        stroke-dasharray="8 6"
                    />
                    <circle cx="340" cy="140" r="6" fill="#4338ca" />
                    <text x="356" y="136" fill="#4338ca" font-size="18">f′(a)</text>
                </svg>
                <div class="caption">
                    <span class="tag">Học bằng khám phá</span>
                    <small>Hàm số · Tiếp tuyến</small>
                </div>
            </div>
        </section>

        <div class="grid">
            ${featureCardsHtml}
        </div>

        <div class="section-head">
            <div>
                <p class="eyebrow">Lộ trình học tập</p>
                <h2>Bắt đầu từ nền tảng</h2>
            </div>
            ${link('courses', 'Tất cả khóa học')}
        </div>

        <div class="grid">
            ${courses.map(courseCard).join('')}
        </div>
    `);
}

export function courses(ctx) {
    const allCourses = api.list('courses').filter((course) => {
        return course.status === 'active';
    });

    const selected = ctx.param('id') ? api.get('courses', ctx.param('id')) : null;

    if (selected && selected.status === 'active') {
        const chapters = api.list('chapters')
            .filter((chapter) => {
                return chapter.courseId === selected.id && chapter.status === 'active';
            })
            .sort((a, b) => {
                return a.order - b.order;
            });

        const user = api.current();
        const isEnrolled = user?.role === 'student' && api.enrolled(selected.id);

        let ctaHtml;

        if (user?.role === 'student') {
            ctaHtml = isEnrolled
                ? link('lesson-view', 'Vào học', { course: selected.id }, true)
                : '<button id="enroll" class="primary">Đăng ký học</button>';
        } else {
            ctaHtml = link('login', 'Đăng nhập để đăng ký', {}, true);
        }

        const chaptersHtml = chapters
            .map((chapter) => {
                const lessons = api.list('lessons')
                    .filter((lesson) => {
                        return lesson.chapterId === chapter.id && lesson.status === 'published';
                    })
                    .sort((a, b) => {
                        return a.order - b.order;
                    });

                const lessonsHtml = lessons.length
                    ? `
                        <div class="stack" style="gap: 10px; margin-top: 14px">
                            ${lessons.map((lesson) => {
                                return `
                                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px">
                                        <div>
                                            <strong>${esc(lesson.title)}</strong>
                                            <div class="muted" style="font-size: 0.86rem">
                                                ${esc(lesson.summary || '')}
                                            </div>
                                        </div>
                                        <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0">
                                            <small>${lesson.estimatedMinutes || 20} phút</small>
                                            ${isEnrolled ? link('lesson-view', 'Học bài', { course: selected.id, id: lesson.id }) : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `
                    : '<p class="muted">Chưa có bài giảng xuất bản trong chương này.</p>';

                return `
                    <section class="card">
                        <h2>${esc(chapter.title)}</h2>
                        ${chapter.summary ? `<p class="muted">${esc(chapter.summary)}</p>` : ''}
                        ${lessonsHtml}
                    </section>
                `;
            })
            .join('');

        ctx.html(`
            <div style="margin-bottom: 16px">
                ${link('courses', '← Tất cả khóa học')}
            </div>
            ${heading(
                selected.title,
                `${selected.code} · ${selected.semester}`,
                `<div class="actions" style="margin-top: 0">${ctaHtml}</div>`
            )}
            <section class="card" style="margin-bottom: 24px">
                <p>${esc(selected.description)}</p>
            </section>
            <div class="stack">
                ${chaptersHtml || empty('Chưa có chương.')}
            </div>
        `);

        on('#enroll', 'click', () => {
            api.enroll(selected.id);
            toast('Đã đăng ký khóa học.');
            ctx.refresh();
        });

        return;
    }

    const semesterOptions = [...new Set(allCourses.map((course) => {
        return course.semester;
    }))]
        .map((semester) => {
            return `<option>${esc(semester)}</option>`;
        })
        .join('');

    ctx.html(`
        ${heading('Khóa học', 'Tìm lộ trình phù hợp và khám phá chương trình học.')}
        <div class="toolbar">
            <input
                id="search"
                type="search"
                placeholder="Tìm tên hoặc mã khóa học"
                aria-label="Tìm khóa học"
            >
            <select id="semester" aria-label="Học kỳ">
                <option value="">Tất cả học kỳ</option>
                ${semesterOptions}
            </select>
        </div>
        <div id="course-list" class="grid"></div>
    `);

    const renderList = () => {
        const query = document.getElementById('search').value.toLocaleLowerCase('vi');
        const semester = document.getElementById('semester').value;

        const filtered = allCourses.filter((course) => {
            const matchesText = (course.title + ' ' + course.code)
                .toLocaleLowerCase('vi')
                .includes(query);
            const matchesSemester = !semester || course.semester === semester;

            return matchesText && matchesSemester;
        });

        document.getElementById('course-list').innerHTML =
            filtered.map(courseCard).join('') || empty('Không tìm thấy khóa học.');
    };

    on('#search', 'input', renderList);
    on('#semester', 'change', renderList);
    renderList();
}

export function gallery(ctx) {
    const items = api.list('graphGallery').filter((item) => {
        return item.status === 'published';
    });

    const categoryOptions = [...new Set(items.map((item) => {
        return item.category;
    }))]
        .map((category) => {
            return `<option>${esc(category)}</option>`;
        })
        .join('');

    const graphSymbols = {
        integral: '∫',
        polar: 'r(θ)',
        contour: '∇f',
        region: '∬',
        vector: '∮'
    };

    ctx.html(`
        ${heading('Phòng đồ thị', 'Tự tay khám phá các khái niệm Giải tích.')}
        <div class="toolbar">
            <input
                id="gallery-search"
                aria-label="Tìm đồ thị"
                placeholder="Tìm đồ thị…"
            >
            <select id="category" aria-label="Chủ đề">
                <option value="">Tất cả chủ đề</option>
                ${categoryOptions}
            </select>
        </div>
        <div id="gallery-list" class="grid"></div>
    `);

    const renderGallery = () => {
        const query = document.getElementById('gallery-search').value.toLowerCase();
        const category = document.getElementById('category').value;

        const filtered = items.filter((item) => {
            const matchesTitle = item.title.toLowerCase().includes(query);
            const matchesCategory = !category || category === item.category;

            return matchesTitle && matchesCategory;
        });

        document.getElementById('gallery-list').innerHTML =
            filtered
                .map((item) => {
                    const symbol = graphSymbols[item.graphType] || 'f′(x)';

                    return `
                        <article class="card">
                            <div class="course-visual">${symbol}</div>
                            <span class="tag">${esc(item.category)}</span>
                            <h2 style="margin-top: 16px">${esc(item.title)}</h2>
                            <p class="muted">${esc(item.description)}</p>
                            <button data-open-graph="${esc(item.id)}" class="primary">
                                Khám phá đồ thị
                            </button>
                        </article>
                    `;
                })
                .join('') || empty();

        on('[data-open-graph]', 'click', (_, button) => {
            const selected = items.find((item) => {
                return item.id === button.dataset.openGraph;
            });

            const dialog = modal(selected.title, graphMarkup('modal-graph'));
            const cleanup = mountGraph(dialog.querySelector('.graph-widget'), {
                ...selected.presetConfig,
                mode: selected.graphType
            });

            dialog.addEventListener('close', cleanup, { once: true });
        });
    };

    on('#gallery-search', 'input', renderGallery);
    on('#category', 'change', renderGallery);
    renderGallery();
}
