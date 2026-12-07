import * as api from '../api.js';
import { attachmentCards } from './student.js';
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
    date,
    number,
    empty,
    on,
    table,
    modal,
    closeModal,
    confirmAction,
    metric,
    chart
} from '../ui.js';
import {
    graphMarkup,
    mountGraph
} from '../graph.js';

function owned() {
    return api.teacherCourses();
}

function mine(entity) {
    const ownedCourses = owned();

    return api.list(entity).filter((item) => {
        return ownedCourses.some((course) => {
            return course.id === item.courseId;
        });
    });
}

function courseSelect(selectedId) {
    const activeCourses = owned().filter((course) => {
        return course.status === 'active';
    });

    return select('courseId', 'Khóa học *', options(activeCourses, selectedId));
}

function localDate(value) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date(value));

    const getPart = (type) => {
        return parts.find((part) => {
            return part.type === type;
        }).value;
    };

    return `${getPart('year')}-${getPart('month')}-${getPart('day')}T${getPart('hour')}:${getPart('minute')}`;
}

function ownedSubmissions() {
    const ownedCourses = owned();

    return api.list('submissions').filter((submission) => {
        const entity = submission.targetType === 'exam' ? 'exams' : 'assignments';
        const target = api.get(entity, submission.examId || submission.assignmentId);

        return (
            target &&
            ownedCourses.some((course) => {
                return course.id === target.courseId;
            }) &&
            submission.status !== 'draft'
        );
    });
}

export function lessons(ctx) {
    const allLessons = mine('lessons');
    const record = allLessons.find((item) => {
        return item.id === ctx.param('id');
    });

    if (ctx.param('new') || record) {
        lessonEditor(ctx, record);
        return;
    }

    ctx.html(`
        ${heading(
            'Bài giảng',
            'Soạn học liệu trực quan và xuất bản cho sinh viên.',
            link('lesson-editor', 'Tạo bài giảng', { new: 1 }, true)
        )}
        <div class="toolbar">
            <input id="lesson-search" placeholder="Tìm bài giảng" aria-label="Tìm bài giảng">
            <select id="lesson-status" aria-label="Trạng thái">
                <option value="">Tất cả trạng thái</option>
                ${states(['draft', 'published', 'closed'], '')}
            </select>
        </div>
        <section class="card" id="lesson-table"></section>
    `);

    const paint = () => {
        const search = document.getElementById('lesson-search').value.toLowerCase();
        const status = document.getElementById('lesson-status').value;

        const filtered = allLessons.filter((item) => {
            const matchesTitle = item.title.toLowerCase().includes(search);
            const matchesStatus = !status || item.status === status;

            return matchesTitle && matchesStatus;
        });

        const rows = filtered.map((item) => {
            const nextStatus = item.status === 'closed' ? 'draft' : 'closed';
            const toggleLabel = item.status === 'closed' ? 'Khôi phục nháp' : 'Đóng bài';

            return [
                esc(item.title),
                esc(api.get('courses', item.courseId)?.title),
                badge(item.status),
                `
                    <div class="actions">
                        ${link('lesson-editor', 'Sửa', { id: item.id })}
                        <button data-lesson-status="${esc(item.id)}" data-status="${nextStatus}">
                            ${toggleLabel}
                        </button>
                    </div>
                `
            ];
        });

        document.getElementById('lesson-table').innerHTML = table(
            ['Bài giảng', 'Khóa học', 'Trạng thái', 'Thao tác'],
            rows
        );

        on('[data-lesson-status]', 'click', async (_, button) => {
            const confirmed = await confirmAction(
                'Cập nhật trạng thái bài giảng?',
                'Đóng bài sẽ ẩn khỏi danh sách học mới; lịch sử được giữ.'
            );

            if (confirmed) {
                api.changeStatus('lessons', button.dataset.lessonStatus, button.dataset.status);
                ctx.refresh();
            }
        });
    };

    on('#lesson-search', 'input', paint);
    on('#lesson-status', 'change', paint);
    paint();
}

function lessonEditor(ctx, lesson) {
    const activeCourses = owned().filter((course) => {
        return course.status === 'active';
    });

    if (!activeCourses.length) {
        ctx.html(empty('Chưa có khóa học hoạt động được phân công.'));
        return;
    }

    ctx.html(`
        ${heading(
            lesson ? 'Chỉnh sửa bài giảng' : 'Soạn bài giảng',
            'Kiểm tra nội dung và đồ thị trước khi xuất bản.',
            link('lesson-editor', 'Về danh sách')
        )}
        <form id="lesson-form">
            <div class="split">
                <section class="card">
                    ${input('title', 'Tên bài giảng *', lesson?.title || '', 'text', 'required maxlength="180"')}
                    <div class="form-row">
                        <div>${courseSelect(lesson?.courseId)}</div>
                        <div>${select('chapterId', 'Chương *', '')}</div>
                    </div>
                    ${input('summary', 'Mục tiêu / tóm tắt', lesson?.summary || '')}
                    ${textarea(
                        'content',
                        'Nội dung bài học * (mỗi đoạn một dòng)',
                        lesson?.contentBlocks?.join('\n') || '',
                        'required'
                    )}
                    ${input(
                        'estimatedMinutes',
                        'Thời gian học (phút)',
                        lesson?.estimatedMinutes || 20,
                        'number',
                        'required min="1" max="240"'
                    )}
                    ${select('status', 'Trạng thái', states(['draft', 'published', 'closed'], lesson?.status || 'draft'))}
                    ${errorBox()}
                    <div class="actions">
                        <button type="submit" class="primary">Lưu bài giảng</button>
                        <button id="publish-lesson" type="button">Xuất bản</button>
                        <button id="preview-lesson" type="button">Xem trước</button>
                    </div>
                </section>

                <section class="card">
                    <h2>Đồ thị nhúng</h2>
                    ${graphMarkup('editor-graph')}
                </section>
            </div>
        </form>
    `);

    const form = document.getElementById('lesson-form');

    const updateChapters = () => {
        const previousValue = form.elements.chapterId.value;
        const courseChapters = api.list('chapters').filter((chapter) => {
            return chapter.courseId === form.elements.courseId.value && chapter.status === 'active';
        });

        form.elements.chapterId.innerHTML = options(courseChapters, lesson?.chapterId || previousValue);
    };

    on('#courseId', 'change', updateChapters);
    updateChapters();

    ctx.addCleanup(
        mountGraph(document.querySelector('.graph-widget'), {
            ...lesson?.graphConfig,
            ...lesson?.graphConfig?.params
        })
    );

    bindForm('lesson-form', (payload) => {
        const graphRoot = document.querySelector('.graph-widget');
        const readControl = (name) => {
            return graphRoot.querySelector(`[name="${name}"]`).value;
        };

        api.lessonSave(
            {
                title: payload.title,
                courseId: payload.courseId,
                chapterId: payload.chapterId,
                summary: payload.summary,
                contentBlocks: payload.content
                    .split('\n')
                    .map((line) => {
                        return line.trim();
                    })
                    .filter(Boolean),
                estimatedMinutes: payload.estimatedMinutes,
                status: payload.status,
                graphConfig: {
                    mode: readControl('mode'),
                    presetKey: readControl('preset'),
                    params: {
                        a: Number(readControl('a')),
                        dx: Number(readControl('b'))
                    }
                }
            },
            lesson?.id
        );

        toast('Đã lưu bài giảng.');
        ctx.setParams({
            id: '',
            new: ''
        });
    });

    on('#publish-lesson', 'click', () => {
        form.elements.status.value = 'published';
        form.requestSubmit();
    });

    on('#preview-lesson', 'click', () => {
        const payload = Object.fromEntries(new FormData(form));
        const dialog = modal(
            payload.title || 'Bài giảng chưa có tên',
            `
                <p>${esc(payload.summary)}</p>
                <div class="lesson-text">${esc(payload.content)}</div>
            `
        );

        dialog.setAttribute('aria-label', 'Xem trước bài giảng');
    });
}

export function bank(ctx) {
    ctx.html(`
        ${heading(
            'Ngân hàng câu hỏi',
            'Quản lý câu hỏi, đáp án và lời giải theo từng bước.',
            '<button id="new-question" class="primary">Tạo câu hỏi</button>'
        )}
        <div class="toolbar">
            <input id="q-search" placeholder="Tìm nội dung hoặc chủ đề" aria-label="Tìm câu hỏi">
            <select id="q-difficulty" aria-label="Độ khó">
                <option value="">Tất cả độ khó</option>
                ${states(['easy', 'medium', 'hard'], '')}
            </select>
            <select id="q-type" aria-label="Loại câu hỏi">
                <option value="">Tất cả loại</option>
                ${states(['mcq', 'essay'], '')}
            </select>
        </div>
        <section class="card" id="questions-table"></section>
    `);

    const paint = () => {
        const search = document.getElementById('q-search').value.toLowerCase();
        const difficulty = document.getElementById('q-difficulty').value;
        const type = document.getElementById('q-type').value;

        const filtered = mine('questions').filter((question) => {
            const matchesText = (question.prompt + ' ' + question.topic).toLowerCase().includes(search);
            const matchesDifficulty = !difficulty || question.difficulty === difficulty;
            const matchesType = !type || question.type === type;

            return matchesText && matchesDifficulty && matchesType;
        });

        const rows = filtered.map((question) => {
            const nextStatus = question.status === 'archived' ? 'active' : 'archived';
            const toggleLabel = question.status === 'archived' ? 'Khôi phục' : 'Lưu trữ';

            return [
                esc(question.prompt),
                badge(question.type) + ' ' + badge(question.difficulty),
                number(question.points),
                badge(question.status),
                `
                    <div class="actions">
                        <button data-edit-question="${esc(question.id)}">Sửa</button>
                        <button data-archive-question="${esc(question.id)}" data-status="${nextStatus}">
                            ${toggleLabel}
                        </button>
                    </div>
                `
            ];
        });

        document.getElementById('questions-table').innerHTML = table(
            ['Nội dung', 'Loại / độ khó', 'Trọng số', 'Trạng thái', 'Thao tác'],
            rows
        );

        on('[data-edit-question]', 'click', (_, button) => {
            questionForm(ctx, api.get('questions', button.dataset.editQuestion));
        });

        on('[data-archive-question]', 'click', async (_, button) => {
            const confirmed = await confirmAction(
                'Cập nhật câu hỏi?',
                'Bài đã bắt đầu giữ bản chụp câu hỏi tại thời điểm làm bài.'
            );

            if (confirmed) {
                api.changeStatus('questions', button.dataset.archiveQuestion, button.dataset.status);
                paint();
            }
        });
    };

    on('#q-search', 'input', paint);
    on('#q-difficulty, #q-type', 'change', paint);
    on('#new-question', 'click', () => {
        questionForm(ctx);
    });
    paint();
}

function questionForm(ctx, question) {
    const activeCourses = owned().filter((course) => {
        return course.status === 'active';
    });

    if (!activeCourses.length) {
        throw Error('Chưa có khóa học hoạt động.');
    }

    const formattedSteps = question?.steps
        ?.map((step) => {
            return step.title + ' | ' + step.detail;
        })
        .join('\n') || '';

    modal(
        question ? 'Sửa câu hỏi' : 'Tạo câu hỏi',
        `
            <form id="question-form">
                ${courseSelect(question?.courseId)}
                ${textarea('prompt', 'Nội dung câu hỏi *', question?.prompt || '', 'required')}
                ${input('topic', 'Chủ đề', question?.topic || '')}
                <div class="form-row">
                    <div>
                        ${select('type', 'Loại', states(['mcq', 'essay'], question?.type || 'mcq'))}
                    </div>
                    <div>
                        ${select('difficulty', 'Độ khó', states(['easy', 'medium', 'hard'], question?.difficulty || 'medium'))}
                    </div>
                </div>
                ${input('points', 'Trọng số điểm *', question?.points || 2.5, 'number', 'required min="0.1" step="0.1" max="100"')}
                <div id="mcq-fields">
                    ${textarea('options', 'Lựa chọn (mỗi dòng một đáp án)', question?.options?.join('\n') || '')}
                    ${input('correctAnswer', 'Đáp án chính xác', question?.correctAnswer || '')}
                </div>
                ${textarea('solutionSteps', 'Lời giải từng bước (mỗi dòng: tên bước | giải thích)', formattedSteps)}
                ${errorBox()}
                <div class="actions">
                    <button class="primary" type="submit">Lưu câu hỏi</button>
                </div>
            </form>
        `
    );

    const form = document.getElementById('question-form');

    const toggleMcqFields = () => {
        document.getElementById('mcq-fields').hidden = form.elements.type.value !== 'mcq';
    };

    on('#type', 'change', toggleMcqFields);
    toggleMcqFields();

    bindForm('question-form', (payload) => {
        const parsedOptions = payload.type === 'mcq'
            ? payload.options
                .split('\n')
                .map((value) => {
                    return value.trim();
                })
                .filter(Boolean)
            : [];

        const parsedSteps = payload.solutionSteps
            .split('\n')
            .filter((line) => {
                return line.trim();
            })
            .map((line, index) => {
                const [head, ...rest] = line.split('|');

                return {
                    title: rest.length ? head.trim() : 'Bước ' + (index + 1),
                    detail: rest.length ? rest.join('|').trim() : head.trim()
                };
            });

        api.questionSave(
            {
                ...payload,
                options: parsedOptions,
                steps: parsedSteps
            },
            question?.id
        );

        closeModal();
        toast('Đã lưu câu hỏi.');
        ctx.refresh();
    });
}

export function assignments(ctx) {
    const kind = ctx.param('kind') === 'exam' ? 'exam' : 'assignment';
    const isExam = kind === 'exam';
    const entity = isExam ? 'exams' : 'assignments';

    ctx.html(`
        ${heading(
            'Bài tập & đề kiểm tra',
            'Chọn câu hỏi, đặt lịch và theo dõi bài nộp.',
            `<button id="new-target" class="primary">Tạo ${isExam ? 'đề kiểm tra' : 'bài tập'}</button>`
        )}
        <div class="switches">
            ${link('assignment-manager', 'Bài tập', { kind: 'assignment' }, !isExam)}
            ${link('assignment-manager', 'Đề kiểm tra', { kind: 'exam' }, isExam)}
        </div>
        <div class="toolbar">
            <input id="target-search" aria-label="Tìm bài" placeholder="Tìm bài tập hoặc đề">
            <select id="target-status" aria-label="Trạng thái">
                <option value="">Tất cả trạng thái</option>
                ${states(isExam ? ['open', 'cancelled'] : ['open', 'closed'], '')}
            </select>
        </div>
        <section class="card" id="target-table"></section>
    `);

    const paint = () => {
        const query = document.getElementById('target-search').value.toLowerCase();
        const status = document.getElementById('target-status').value;

        const filtered = mine(entity).filter((item) => {
            const matchesTitle = item.title.toLowerCase().includes(query);
            const matchesStatus = !status || item.status === status;

            return matchesTitle && matchesStatus;
        });

        const rows = filtered.map((item) => {
            const nextStatus = item.status === 'open'
                ? (isExam ? 'cancelled' : 'closed')
                : 'open';
            const toggleLabel = item.status === 'open'
                ? (isExam ? 'Hủy đề' : 'Đóng bài')
                : 'Mở lại';

            return [
                esc(item.title),
                `${item.questionIds.length} câu · ${item.maxAttempts || 1} lượt`,
                isExam ? date(item.startAt) + ' – ' + date(item.endAt) : date(item.dueAt),
                badge(item.status),
                `
                    <div class="actions">
                        <button data-edit-target="${esc(item.id)}">Sửa</button>
                        ${link('grading', 'Bài nộp', { target: item.id })}
                        <button data-target-state="${esc(item.id)}" data-status="${nextStatus}">
                            ${toggleLabel}
                        </button>
                    </div>
                `
            ];
        });

        document.getElementById('target-table').innerHTML = table(
            ['Tiêu đề', 'Số câu / lượt', 'Hạn nộp hoặc lịch', 'Trạng thái', 'Thao tác'],
            rows
        );

        on('[data-edit-target]', 'click', (_, button) => {
            targetForm(ctx, kind, api.get(entity, button.dataset.editTarget));
        });

        on('[data-target-state]', 'click', async (_, button) => {
            const confirmed = await confirmAction(
                'Cập nhật trạng thái?',
                'Ngừng nhận bài mới khi đóng/hủy. Lịch sử bài nộp được giữ.'
            );

            if (confirmed) {
                api.changeStatus(entity, button.dataset.targetState, button.dataset.status);
                paint();
            }
        });
    };

    on('#new-target', 'click', () => {
        targetForm(ctx, kind);
    });
    on('#target-search', 'input', paint);
    on('#target-status', 'change', paint);
    paint();
}

function targetForm(ctx, kind, target) {
    const hasActiveCourse = owned().some((course) => {
        return course.status === 'active';
    });

    if (!hasActiveCourse) {
        throw Error('Chưa có khóa học hoạt động.');
    }

    const isExam = kind === 'exam';
    const nextWeek = new Date(Date.now() + 7 * 86400000);

    const scheduleFields = isExam
        ? `
            ${input('durationMinutes', 'Thời lượng (phút) *', target?.durationMinutes || 45, 'number', 'required min="1" max="240"')}
            <div class="form-row">
                <div>
                    ${input('startAt', 'Bắt đầu · giờ Việt Nam *', localDate(target?.startAt || new Date()), 'datetime-local', 'required')}
                </div>
                <div>
                    ${input('endAt', 'Kết thúc · giờ Việt Nam *', localDate(target?.endAt || nextWeek), 'datetime-local', 'required')}
                </div>
            </div>
        `
        : input('dueAt', 'Hạn nộp · giờ Việt Nam *', localDate(target?.dueAt || nextWeek), 'datetime-local', 'required');

    modal(
        (target ? 'Sửa ' : 'Tạo ') + (isExam ? 'đề kiểm tra' : 'bài tập'),
        `
            <form id="target-form">
                ${input('title', 'Tiêu đề *', target?.title || '', 'text', 'required')}
                ${courseSelect(target?.courseId)}
                ${!isExam ? select('lessonId', 'Bài giảng *', '') : ''}
                ${textarea('description', 'Mô tả', target?.description || '')}
                ${scheduleFields}
                ${input('maxAttempts', 'Số lượt tối đa *', target?.maxAttempts || 1, 'number', 'required min="1" max="10"')}
                <fieldset>
                    <legend style="margin-top: 18px">Chọn câu hỏi trong khóa học</legend>
                    <div id="choose-questions"></div>
                </fieldset>
                ${errorBox()}
                <div class="actions">
                    <button class="primary" type="submit">Lưu và giao bài</button>
                </div>
            </form>
        `
    );

    const form = document.getElementById('target-form');

    const updateDependentFields = () => {
        const selectedCourseId = form.elements.courseId.value;

        if (!isExam) {
            const courseLessons = mine('lessons').filter((lesson) => {
                return lesson.courseId === selectedCourseId && lesson.status !== 'closed';
            });
            form.elements.lessonId.innerHTML = options(courseLessons, target?.lessonId);
        }

        const courseQuestions = mine('questions').filter((question) => {
            return question.courseId === selectedCourseId && question.status === 'active';
        });

        document.getElementById('choose-questions').innerHTML =
            courseQuestions
                .map((question) => {
                    const checked = target?.questionIds.includes(question.id) ? 'checked' : '';
                    const typeText = question.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận';

                    return `
                        <label class="check">
                            <input
                                type="checkbox"
                                name="questionIds"
                                value="${esc(question.id)}"
                                ${checked}
                            >
                            <span>
                                ${esc(question.prompt)}<br>
                                <small>${esc(typeText)} · Trọng số ${number(question.points)}</small>
                            </span>
                        </label>
                    `;
                })
                .join('') || empty('Chưa có câu hỏi hoạt động.');
    };

    on('#courseId', 'change', updateDependentFields);
    updateDependentFields();

    bindForm('target-form', (payload, formElement) => {
        api.targetSave(
            kind,
            {
                title: payload.title,
                courseId: payload.courseId,
                lessonId: payload.lessonId || null,
                description: payload.description,
                questionIds: new FormData(formElement).getAll('questionIds'),
                maxAttempts: payload.maxAttempts,
                durationMinutes: payload.durationMinutes,
                startAt: payload.startAt ? new Date(payload.startAt + ':00+07:00').toISOString() : null,
                endAt: payload.endAt ? new Date(payload.endAt + ':00+07:00').toISOString() : null,
                dueAt: payload.dueAt ? new Date(payload.dueAt + ':00+07:00').toISOString() : null,
                status: target?.status || 'open'
            },
            target?.id
        );

        closeModal();
        toast('Đã lưu và giao học liệu.');
        ctx.refresh();
    });
}

export async function grading(ctx) {
    const submissions = ownedSubmissions();
    const selected = submissions.find((item) => {
        return item.id === ctx.param('id');
    });

    if (selected) {
        await gradeDetail(ctx, selected);
        return;
    }

    ctx.html(`
        ${heading('Chấm bài', 'Đọc câu trả lời, xem ảnh và chấm tự luận thủ công.')}
        <div class="toolbar">
            <input id="grading-search" aria-label="Tìm sinh viên" placeholder="Tên hoặc mã sinh viên">
            <select id="grading-status" aria-label="Trạng thái bài nộp">
                <option value="">Tất cả trạng thái</option>
                ${states(['submitted', 'graded', 'invalidated'], '')}
            </select>
        </div>
        <section class="card" id="grading-table"></section>
    `);

    const paint = () => {
        const query = document.getElementById('grading-search').value.toLowerCase();
        const status = document.getElementById('grading-status').value;
        const targetFilter = ctx.param('target');

        const filtered = submissions.filter((submission) => {
            const studentRecord = api.get('students', submission.studentId);
            const userRecord = api.get('users', studentRecord?.userId);
            const matchesTarget =
                !targetFilter ||
                submission.assignmentId === targetFilter ||
                submission.examId === targetFilter;
            const matchesStatus = !status || submission.status === status;
            const matchesText = (userRecord?.fullName + ' ' + studentRecord?.studentCode)
                .toLowerCase()
                .includes(query);

            return matchesTarget && matchesStatus && matchesText;
        });

        const rows = filtered.map((submission) => {
            const studentRecord = api.get('students', submission.studentId);
            const userRecord = api.get('users', studentRecord?.userId);
            const entity = submission.targetType === 'exam' ? 'exams' : 'assignments';
            const target = api.get(entity, submission.examId || submission.assignmentId);

            return [
                esc(userRecord?.fullName || studentRecord?.studentCode || submission.studentId),
                esc(target?.title),
                date(submission.submittedAt),
                badge(submission.status),
                submission.status === 'graded' ? number(submission.score) : '—',
                link('grading', 'Mở bài', { id: submission.id })
            ];
        });

        document.getElementById('grading-table').innerHTML = table(
            ['Sinh viên', 'Bài làm', 'Ngày nộp', 'Trạng thái', 'Điểm', 'Thao tác'],
            rows
        );
    };

    on('#grading-search', 'input', paint);
    on('#grading-status', 'change', paint);
    paint();
}

async function gradeDetail(ctx, submission) {
    api.ownSubmission(submission.id);

    const questions = api.questionsFor(submission);
    const totalPoints = questions.reduce((sum, question) => {
        return sum + Number(question.points || 1);
    }, 0);
    const essayPoints = questions
        .filter((question) => {
            return question.type !== 'mcq';
        })
        .reduce((sum, question) => {
            return sum + Number(question.points || 1);
        }, 0);
    const maxManual = (essayPoints / totalPoints) * 10;

    const studentRecord = api.get('students', submission.studentId);
    const userRecord = api.get('users', studentRecord?.userId);

    const questionsHtml = questions
        .map((question, index) => {
            const stepsMarkup = question.steps?.length
                ? `
                    <details>
                        <summary>Lời giải / gợi ý chấm</summary>
                        ${question.steps.map((step) => {
                            return `
                                <div class="step">
                                    <strong>${esc(step.title)}</strong>
                                    <p>${esc(step.detail)}</p>
                                </div>
                            `;
                        }).join('')}
                    </details>
                `
                : '';

            return `
                <div class="question">
                    <h3>Câu ${index + 1}. ${esc(question.prompt)}</h3>
                    <p>${badge(question.type)} · Trọng số ${number(question.points)}</p>
                    <div class="answer-text">
                        ${esc(submission.answers?.[question.id] || 'Không có câu trả lời bằng chữ.')}
                    </div>
                    ${question.type === 'mcq' ? `<p class="muted">Đáp án: ${esc(question.correctAnswer)}</p>` : ''}
                    ${stepsMarkup}
                </div>
            `;
        })
        .join('');

    const isInvalidated = submission.status === 'invalidated';

    ctx.html(`
        ${heading(
            'Bài làm của ' + (userRecord?.fullName || submission.studentId),
            studentRecord?.studentCode || '',
            link('grading', 'Về danh sách')
        )}
        <div class="split">
            <section class="card">
                <h2>Câu trả lời</h2>
                ${badge(submission.status)}
                ${questionsHtml}
                <h3 style="margin-top: 24px">Ảnh bài giải đính kèm</h3>
                <div id="grading-images" class="attachments"></div>
                ${!submission.attachments?.length ? '<p class="muted">Không có ảnh đính kèm.</p>' : ''}
            </section>

            <aside class="card">
                <h2>Chấm tự luận</h2>
                <p>Trắc nghiệm: <strong>${number(submission.autoScore || 0)} / 10</strong></p>
                <p>Điểm tự luận tối đa: ${number(maxManual)}</p>
                <form id="grading-form">
                    ${input(
                        'manualScore',
                        'Điểm tự luận *',
                        submission.manualScore ?? 0,
                        'number',
                        `required min="0" max="${maxManual}" step="0.01"`
                    )}
                    ${textarea('feedback', 'Nhận xét *', submission.feedback || '', 'required maxlength="3000"')}
                    ${errorBox()}
                    <div class="actions">
                        <button class="primary" type="submit" ${isInvalidated ? 'disabled' : ''}>
                            Lưu điểm & phản hồi
                        </button>
                    </div>
                </form>
                <p class="muted" style="margin-top: 18px">
                    Giảng viên tự đọc bài và ảnh. Không có tính năng AI chấm ảnh.
                </p>
                <button id="invalidate-submission" class="danger" ${isInvalidated ? 'disabled' : ''}>
                    Vô hiệu hóa bài nộp
                </button>
            </aside>
        </div>
    `);

    await attachmentCards(
        document.getElementById('grading-images'),
        submission.attachments || [],
        false,
        null,
        ctx
    );

    bindForm('grading-form', (payload) => {
        api.grade(submission.id, payload.manualScore, payload.feedback);
        toast('Đã lưu điểm và gửi thông báo cho sinh viên.');
        ctx.refresh();
    });

    on('#invalidate-submission', 'click', async () => {
        const confirmed = await confirmAction(
            'Vô hiệu hóa bài nộp?',
            'Bài này sẽ không tính vào thống kê điểm. Lịch sử vẫn được giữ.'
        );

        if (confirmed) {
            api.invalidate(submission.id);
            ctx.refresh();
        }
    });
}

export function stats(ctx) {
    const courses = owned();
    const selected = courses.find((course) => {
        return course.id === ctx.param('course');
    }) || courses[0];

    if (!selected) {
        ctx.html(empty('Chưa có khóa học được phân công.'));
        return;
    }

    const allOwnedSubmissions = ownedSubmissions();

    const belongsToSelectedCourse = (submission) => {
        const entity = submission.targetType === 'exam' ? 'exams' : 'assignments';
        const target = api.get(entity, submission.examId || submission.assignmentId);

        return target?.courseId === selected.id;
    };

    const gradedSubs = allOwnedSubmissions.filter((item) => {
        return item.status === 'graded' && belongsToSelectedCourse(item);
    });
    const pendingSubs = allOwnedSubmissions.filter((item) => {
        return item.status === 'submitted' && belongsToSelectedCourse(item);
    });
    const enrollments = api.list('enrollments').filter((item) => {
        return item.courseId === selected.id && item.status === 'active';
    });

    const classAverage = gradedSubs.length
        ? number(
            gradedSubs.reduce((sum, item) => {
                return sum + Number(item.score);
            }, 0) / gradedSubs.length
        )
        : '—';

    const scoreBuckets = [
        {
            label: '0–<5',
            value: gradedSubs.filter((item) => {
                return item.score < 5;
            }).length
        },
        {
            label: '5–<7',
            value: gradedSubs.filter((item) => {
                return item.score >= 5 && item.score < 7;
            }).length
        },
        {
            label: '7–<9',
            value: gradedSubs.filter((item) => {
                return item.score >= 7 && item.score < 9;
            }).length
        },
        {
            label: '9–10',
            value: gradedSubs.filter((item) => {
                return item.score >= 9;
            }).length
        }
    ];

    const studentRows = enrollments.map((enrollment) => {
        const studentRecord = api.get('students', enrollment.studentId);
        const userRecord = api.get('users', studentRecord?.userId);
        const studentGraded = gradedSubs.filter((item) => {
            return item.studentId === enrollment.studentId;
        });
        const avg = studentGraded.length
            ? studentGraded.reduce((sum, item) => {
                return sum + Number(item.score);
            }, 0) / studentGraded.length
            : null;

        let evaluation;

        if (avg === null) {
            evaluation = 'Chưa đủ dữ liệu';
        } else if (avg < 5) {
            evaluation = '<span class="tag rejected">Cần hỗ trợ · dưới 5</span>';
        } else {
            evaluation = '<span class="tag active">Đang tiến bộ</span>';
        }

        return [
            esc(userRecord?.fullName || studentRecord?.studentCode),
            studentGraded.length,
            number(avg),
            evaluation
        ];
    });

    const mcqQuestions = mine('questions').filter((question) => {
        return question.courseId === selected.id && question.type === 'mcq';
    });

    const questionRows = mcqQuestions.map((question) => {
        const attempts = allOwnedSubmissions.filter((submission) => {
            return (
                submission.status !== 'invalidated' &&
                api.questionsFor(submission).some((item) => {
                    return item.id === question.id;
                })
            );
        });

        const correctCount = attempts.filter((submission) => {
            const snapshotQuestion = api.questionsFor(submission).find((item) => {
                return item.id === question.id;
            });
            return submission.answers?.[question.id] === snapshotQuestion?.correctAnswer;
        }).length;

        const rateText = attempts.length
            ? number((correctCount / attempts.length) * 100) + '%'
            : 'Chưa đủ dữ liệu';

        return [esc(question.prompt), attempts.length, rateText];
    });

    ctx.html(`
        ${heading('Thống kê lớp học', 'Điểm và phản hồi được tổng hợp từ bài nộp thực tế trong dữ liệu demo.')}
        <div class="toolbar">
            <select id="stats-course" aria-label="Khóa học">
                ${options(courses, selected.id)}
            </select>
        </div>

        <div class="grid">
            ${metric('Sinh viên đăng ký', enrollments.length)}
            ${metric('Điểm trung bình', classAverage)}
            ${metric('Chờ chấm', pendingSubs.length)}
        </div>

        <section class="card" style="margin-top: 24px">
            <h2>Phân bố điểm bài đã chấm</h2>
            ${gradedSubs.length ? chart(scoreBuckets) : empty('Chưa có điểm để thống kê.')}
        </section>

        <section class="card" style="margin-top: 24px">
            <h2>Theo dõi sinh viên</h2>
            ${table(['Sinh viên', 'Bài đã chấm', 'Điểm trung bình', 'Đánh giá'], studentRows)}
        </section>

        <section class="card" style="margin-top: 24px">
            <h2>Tỉ lệ đúng câu hỏi trắc nghiệm</h2>
            ${table(['Câu hỏi', 'Lượt đã nộp', 'Tỉ lệ đúng'], questionRows)}
        </section>
    `);

    on('#stats-course', 'change', (_, selectEl) => {
        ctx.setParams({ course: selectEl.value });
    });
}
