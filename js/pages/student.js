import * as api from '../api.js';
import {
    putImage,
    getImage,
    deleteImage
} from '../images.js';
import {
    esc,
    url,
    link,
    heading,
    badge,
    empty,
    options,
    on,
    toast,
    number,
    date,
    metric,
    table,
    modal,
    confirmAction
} from '../ui.js';
import {
    graphMarkup,
    mountGraph
} from '../graph.js';

function studentCourses() {
    return api.list('courses').filter((course) => {
        return course.status === 'active' && api.enrolled(course.id);
    });
}

export async function attachmentCards(container, attachments, editable = false, onRemove = () => {}, ctx) {
    if (!container) {
        return;
    }

    container.innerHTML = '';

    for (const file of attachments) {
        const item = document.createElement('div');
        item.className = 'attachment';
        item.innerHTML = `
            <p>${esc(file.name)}</p>
            <small>${number(file.size / 1024)} KB</small>
        `;
        container.append(item);

        try {
            const blob = await getImage(file.id);

            if (blob) {
                const src = URL.createObjectURL(blob);
                ctx?.addCleanup(() => {
                    URL.revokeObjectURL(src);
                });

                const img = document.createElement('img');
                img.src = src;
                img.alt = 'Ảnh bài làm: ' + file.name;

                const viewButton = document.createElement('button');
                viewButton.type = 'button';
                viewButton.setAttribute('aria-label', 'Phóng to ' + file.name);
                viewButton.append(img);
                viewButton.onclick = () => {
                    const dialog = modal('Ảnh bài làm', '');
                    const large = img.cloneNode();
                    large.className = 'image-large';
                    dialog.append(large);
                };

                item.prepend(viewButton);
            } else {
                const notice = document.createElement('p');
                notice.textContent = 'Ảnh không có trên trình duyệt này.';
                item.append(notice);
            }
        } catch (error) {
            const errorText = document.createElement('p');
            errorText.textContent = error.message;
            item.append(errorText);
        }

        if (editable) {
            const removeButton = document.createElement('button');
            removeButton.type = 'button';
            removeButton.textContent = 'Xóa ảnh';
            removeButton.onclick = () => {
                onRemove(file.id);
            };
            item.append(removeButton);
        }
    }
}

function showSolutionModal(questions) {
    let index = 0;
    const steps = questions.flatMap((question) => {
        return (question.steps || []).map((step) => {
            return {
                ...step,
                question: question.prompt
            };
        });
    });

    if (!steps.length) {
        modal('Lời giải', empty('Chưa có lời giải chi tiết.'));
        return;
    }

    const dialog = modal(
        'Lời giải từng bước',
        `
            <div id="steps-content" aria-live="polite"></div>
            <div class="actions">
                <button id="prev-step">Bước trước</button>
                <button id="next-step" class="primary">Bước tiếp theo</button>
            </div>
        `
    );

    const paint = () => {
        const currentStep = steps[index];

        dialog.querySelector('#steps-content').innerHTML = `
            <p class="muted">${esc(currentStep.question)}</p>
            <p class="tag">Bước ${index + 1} / ${steps.length}</p>
            <div class="step current">
                <h3>${esc(currentStep.title)}</h3>
                <p class="lesson-text">${esc(currentStep.detail)}</p>
            </div>
        `;

        dialog.querySelector('#prev-step').disabled = index === 0;
        dialog.querySelector('#next-step').disabled = index === steps.length - 1;
    };

    dialog.querySelector('#prev-step').onclick = () => {
        index--;
        paint();
    };

    dialog.querySelector('#next-step').onclick = () => {
        index++;
        paint();
    };

    paint();
}

function resultMarkup(submission) {
    const questions = api.questionsFor(submission);
    const title = submission.status === 'draft'
        ? 'Bản nháp'
        : submission.autoSubmitted
            ? 'Bài đã tự nộp khi hết giờ'
            : 'Bài đã nộp';

    const questionsHtml = questions
        .map((question, index) => {
            return `
                <div class="question">
                    <h3>Câu ${index + 1}. ${esc(question.prompt)}</h3>
                    <div class="answer-text">
                        ${esc(submission.answers?.[question.id] || 'Không có câu trả lời bằng chữ.')}
                    </div>
                </div>
            `;
        })
        .join('');

    return `
        <section class="card">
            <div class="page-heading">
                <div>
                    <h2>${title}</h2>
                    <p>${date(submission.submittedAt || submission.updatedAt)}</p>
                </div>
                ${badge(submission.status)}
            </div>

            <div class="grid two">
                ${metric(
                    'Điểm tổng',
                    submission.status === 'graded' ? number(submission.score) + ' / 10' : 'Chờ chấm',
                    'Tự luận do giảng viên chấm thủ công'
                )}
                ${metric(
                    'Điểm trắc nghiệm',
                    number(submission.autoScore || 0),
                    'Điểm tạm thời trước khi chấm tự luận'
                )}
            </div>

            ${submission.feedback
                ? `
                    <div class="notice">
                        <strong>Nhận xét của giảng viên</strong>
                        <p>${esc(submission.feedback)}</p>
                    </div>
                `
                : ''
            }

            ${questionsHtml}
            <div id="result-images" class="attachments"></div>

            <div class="actions">
                <button id="open-solution">Xem lời giải từng bước</button>
                ${link('my-progress', 'Xem tiến độ')}
            </div>
        </section>
    `;
}

export function lesson(ctx) {
    const courses = studentCourses();
    const lessons = api.list('lessons').filter((item) => {
        return (
            item.status === 'published' &&
            courses.some((course) => {
                return course.id === item.courseId;
            })
        );
    });

    const requestedId = ctx.param('id') || ctx.param('lesson');
    const selected =
        lessons.find((item) => {
            return item.id === requestedId;
        }) ||
        lessons.find((item) => {
            return item.courseId === ctx.param('course');
        }) ||
        lessons[0];

    if (!selected) {
        ctx.html(
            heading('Học bài', 'Chọn một khóa học để bắt đầu.') +
            empty('Chưa có bài học phù hợp.', link('courses', 'Khám phá khóa học', {}, true))
        );
        return;
    }

    const completedProgress = api.list('lessonProgress').filter((item) => {
        return item.studentId === api.student().id && item.completed;
    });
    const isCompleted = completedProgress.some((item) => {
        return item.lessonId === selected.id;
    });

    const chapters = api.list('chapters')
        .filter((chapter) => {
            return chapter.courseId === selected.courseId && chapter.status === 'active';
        })
        .sort((a, b) => {
            return a.order - b.order;
        });

    const courseLessons = chapters.flatMap((chapter) => {
        return lessons
            .filter((item) => {
                return item.chapterId === chapter.id;
            })
            .sort((a, b) => {
                return a.order - b.order;
            });
    });

    const currentIndex = courseLessons.findIndex((item) => {
        return item.id === selected.id;
    });
    const prevLesson = courseLessons[currentIndex - 1];
    const nextLesson = courseLessons[currentIndex + 1];

    const sectionsHtml = selected.sections?.length
        ? selected.sections
            .map((section) => {
                return `
                    <div class="lesson-section">
                        <h3>${esc(section.heading)}</h3>
                        <p class="lesson-text">${esc(section.body)}</p>
                        ${section.formula ? `<div class="formula">${esc(section.formula)}</div>` : ''}
                        ${section.note ? `<div class="notice">${esc(section.note)}</div>` : ''}
                    </div>
                `;
            })
            .join('')
        : (selected.contentBlocks || [selected.summary || ''])
            .map((paragraph) => {
                return `<p class="lesson-text">${esc(paragraph)}</p>`;
            })
            .join('');

    const examples = selected.examples || [];
    const examplesHtml = examples.length
        ? `
            <section class="card">
                <h2>Ví dụ trực quan & Lời giải chi tiết</h2>
                <div class="stack">
                    ${examples.map((example, idx) => {
                        const stepsHtml = (example.steps || [])
                            .map((step) => {
                                return `<li>${esc(step)}</li>`;
                            })
                            .join('');

                        return `
                            <article class="example-card">
                                <h3>${esc(example.title)}</h3>
                                <p><strong>Đề bài:</strong> ${esc(example.problem)}</p>
                                <ol class="example-steps">
                                    ${stepsHtml}
                                </ol>
                                ${example.conclusion
                                    ? `<div class="notice success"><strong>Kết luận:</strong> ${esc(example.conclusion)}</div>`
                                    : ''
                                }
                                ${example.graphConfig
                                    ? `
                                        <div class="example-graph" data-ex-graph="${idx}">
                                            <p class="muted" style="margin-bottom: 8px">
                                                <strong>Đồ thị minh họa ví dụ:</strong>
                                                ${esc(example.graphConfig.altText || '')}
                                            </p>
                                            ${graphMarkup('ex-graph-' + idx)}
                                        </div>
                                    `
                                    : ''
                                }
                            </article>
                        `;
                    }).join('')}
                </div>
            </section>
        `
        : '';

    const sidebarChaptersHtml = chapters
        .map((chapter) => {
            const chapterLessonsHtml = lessons
                .filter((item) => {
                    return item.chapterId === chapter.id;
                })
                .sort((a, b) => {
                    return a.order - b.order;
                })
                .map((item) => {
                    const isDone = completedProgress.some((prog) => {
                        return prog.lessonId === item.id;
                    });
                    const activeClass = item.id === selected.id ? 'active' : '';

                    return `
                        <a class="${activeClass}" href="${url('lesson-view', { id: item.id })}">
                            ${isDone ? '✓ ' : ''}${esc(item.title)}
                        </a>
                    `;
                })
                .join('');

            return `
                <h3>${esc(chapter.title)}</h3>
                ${chapterLessonsHtml}
            `;
        })
        .join('');

    ctx.html(`
        ${heading(selected.title, api.get('courses', selected.courseId)?.title)}
        <div class="toolbar">
            <select id="course-select" aria-label="Khóa học">
                ${options(courses, selected.courseId)}
            </select>
        </div>

        <div class="split lesson-layout">
            <aside class="card chapter-list">
                <h2>Nội dung khóa học</h2>
                ${sidebarChaptersHtml}
            </aside>

            <div class="stack">
                <section class="card">
                    <div class="page-heading">
                        <div>
                            <h2>Khám phá trực quan bằng đồ thị</h2>
                            ${selected.graphConfig?.altText ? `<p>${esc(selected.graphConfig.altText)}</p>` : ''}
                        </div>
                        <span class="tag">${selected.estimatedMinutes || 20} phút</span>
                    </div>
                    ${graphMarkup('main-graph')}
                </section>

                <section class="card">
                    <h2>Nội dung bài học</h2>
                    ${selected.summary ? `<p class="muted" style="margin-bottom: 18px">${esc(selected.summary)}</p>` : ''}
                    ${sectionsHtml}
                </section>

                ${examplesHtml}

                <section class="card">
                    <div class="lesson-nav">
                        <div class="actions" style="margin-top: 0">
                            <button id="complete-lesson" class="primary" ${isCompleted ? 'disabled' : ''}>
                                ${isCompleted ? '✓ Đã hoàn thành bài' : 'Đánh dấu đã học'}
                            </button>
                            ${link('practice', 'Luyện tập bài này', { lesson: selected.id })}
                        </div>
                        <div class="actions" style="margin-top: 0">
                            ${prevLesson ? link('lesson-view', '← Bài trước', { id: prevLesson.id }) : ''}
                            ${nextLesson ? link('lesson-view', 'Bài tiếp theo →', { id: nextLesson.id }, true) : ''}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    `);

    ctx.addCleanup(
        mountGraph(document.querySelector('[data-graph="main-graph"]'), {
            ...selected.graphConfig,
            ...selected.graphConfig?.params
        })
    );

    examples.forEach((example, idx) => {
        if (example.graphConfig) {
            const container = document.querySelector(`[data-graph="ex-graph-${idx}"]`);

            if (container) {
                ctx.addCleanup(
                    mountGraph(container, {
                        ...example.graphConfig,
                        ...example.graphConfig.params
                    })
                );
            }
        }
    });

    on('#complete-lesson', 'click', () => {
        api.completeLesson(selected.id);
        toast('Đã ghi nhận vào tiến độ học.');
        ctx.refresh();
    });

    on('#course-select', 'change', (_, selectEl) => {
        ctx.setParams({
            id: '',
            course: selectEl.value
        });
    });
}

export function practice(ctx) {
    return taking(ctx, 'assignment');
}

export function exam(ctx) {
    return taking(ctx, 'exam');
}

async function historical(ctx, kind) {
    const id = ctx.param('submission');

    if (!id) {
        return false;
    }

    const submission = api.ownSubmission(id);

    if (submission.targetType !== kind) {
        throw Error('Loại bài nộp không khớp trang.');
    }

    if (submission.status === 'draft') {
        return false;
    }

    ctx.html(
        heading(
            'Chi tiết bài làm',
            'Lịch sử được giữ cả khi học liệu đã đóng hoặc khóa đã lưu trữ.'
        ) + resultMarkup(submission)
    );

    on('#open-solution', 'click', () => {
        showSolutionModal(api.questionsFor(submission));
    });

    await attachmentCards(
        document.getElementById('result-images'),
        submission.attachments || [],
        false,
        null,
        ctx
    );

    return true;
}

async function taking(ctx, kind) {
    if (await historical(ctx, kind)) {
        return;
    }

    const courses = studentCourses();
    let targets = api.list(kind === 'exam' ? 'exams' : 'assignments').filter((item) => {
        return courses.some((course) => {
            return course.id === item.courseId;
        });
    });

    if (ctx.param('lesson')) {
        targets = targets.filter((item) => {
            return item.lessonId === ctx.param('lesson');
        });
    }

    const target =
        targets.find((item) => {
            return item.id === ctx.param('id');
        }) ||
        targets.find((item) => {
            const hasSubmitted = api.submissionsFor(kind, item.id).some((sub) => {
                return sub.status !== 'draft';
            });
            return !hasSubmitted && item.status === 'open';
        }) ||
        targets[0];

    const pageTitle = kind === 'exam' ? 'Đề kiểm tra' : 'Luyện tập';
    const contentShell = !targets.length
        ? empty('Chưa có bài phù hợp.', link('courses', 'Xem khóa học'))
        : `
            <div class="toolbar">
                <select id="target-select" aria-label="Chọn bài">
                    ${options(targets, target.id)}
                </select>
            </div>
            <div id="taking-content"></div>
        `;

    ctx.html(
        heading(pageTitle, 'Làm bài trực tuyến hoặc nộp ảnh bài giải trên giấy.') + contentShell
    );

    if (!target) {
        return;
    }

    on('#target-select', 'change', (_, selectEl) => {
        ctx.setParams({
            id: selectEl.value,
            submission: '',
            lesson: ''
        });
    });

    const records = api.submissionsFor(kind, target.id).sort((a, b) => {
        return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    const selected =
        records.find((item) => {
            return item.id === ctx.param('submission');
        }) ||
        records.find((item) => {
            return item.status === 'draft';
        }) ||
        records[0];

    const holder = document.getElementById('taking-content');

    if (selected && selected.status !== 'draft') {
        const usedAttempts = records.filter((item) => {
            return item.status !== 'draft';
        }).length;
        const canRetry = usedAttempts < (target.maxAttempts || 1) && target.status === 'open';

        holder.innerHTML = `
            ${resultMarkup(selected)}
            <div class="actions">
                <button id="new-attempt" ${canRetry ? '' : 'disabled'}>Làm lượt mới</button>
            </div>
        `;

        on('#open-solution', 'click', () => {
            showSolutionModal(api.questionsFor(selected));
        });

        on('#new-attempt', 'click', () => {
            api.begin(kind, target.id);
            ctx.refresh();
        });

        await attachmentCards(
            document.getElementById('result-images'),
            selected.attachments || [],
            false,
            null,
            ctx
        );
        return;
    }

    if (!selected) {
        const scheduleInfo = kind === 'exam'
            ? `Thời lượng: ${target.durationMinutes} phút. Mở: ${date(target.startAt)} – ${date(target.endAt)}`
            : `Hạn nộp: ${date(target.dueAt)}`;

        const ruleNotice = kind === 'exam'
            ? 'Đồng hồ bắt đầu khi bấm vào làm. Tải lại trang không đặt lại thời gian. Bài tự nộp khi hết giờ.'
            : 'Có thể lưu nháp để làm tiếp. Sau khi nộp không thể sửa đáp án của lượt này.';

        holder.innerHTML = `
            <section class="card">
                <h2>${esc(target.title)}</h2>
                <p>${esc(target.description)}</p>
                <p>
                    ${badge(target.status)} · ${target.questionIds.length} câu · Tối đa ${target.maxAttempts || 1} lượt
                </p>
                <p>${scheduleInfo}</p>
                <div class="notice">${ruleNotice}</div>
                <button id="begin-taking" class="primary" ${target.status !== 'open' ? 'disabled' : ''}>
                    Bắt đầu làm bài
                </button>
            </section>
        `;

        on('#begin-taking', 'click', () => {
            api.begin(kind, target.id);
            ctx.refresh();
        });
        return;
    }

    const draft = selected;
    const questions = api.questionsFor(draft);
    let attachments = draft.attachments || [];
    let submitting = false;
    let uploading = false;

    const questionsMarkup = questions
        .map((question, index) => {
            const answerControl = question.type === 'mcq'
                ? (question.options || [])
                    .map((option) => {
                        const checked = draft.answers?.[question.id] === option ? 'checked' : '';

                        return `
                            <label class="check answer-option">
                                <input
                                    type="radio"
                                    name="${esc(question.id)}"
                                    value="${esc(option)}"
                                    ${checked}
                                >
                                ${esc(option)}
                            </label>
                        `;
                    })
                    .join('')
                : `
                    <label class="sr-only" for="answer-${esc(question.id)}">Câu trả lời câu ${index + 1}</label>
                    <textarea
                        id="answer-${esc(question.id)}"
                        name="${esc(question.id)}"
                        placeholder="Nhập lập luận hoặc nộp ảnh bài giải bên dưới"
                    >${esc(draft.answers?.[question.id] || '')}</textarea>
                `;

            return `
                <fieldset class="question">
                    <legend>Câu ${index + 1}. ${esc(question.prompt)}</legend>
                    <p>${badge(question.type)} <small>Trọng số: ${number(question.points)}</small></p>
                    ${answerControl}
                </fieldset>
            `;
        })
        .join('');

    const hasEssay = questions.some((question) => {
        return question.type !== 'mcq';
    });

    const uploadSection = hasEssay
        ? `
            <section class="upload">
                <h3>Ảnh bài giải tự luận</h3>
                <p class="muted">
                    Tối đa 3 ảnh JPG/PNG, mỗi ảnh tối đa 5 MB. Giảng viên tự đọc ảnh và chấm điểm.
                </p>
                <label for="answer-files">Chọn ảnh bài làm</label>
                <input id="answer-files" type="file" accept="image/jpeg,image/png" multiple>
                <label for="camera-file">Chụp bằng điện thoại</label>
                <input id="camera-file" type="file" accept="image/jpeg,image/png" capture="environment">
                <div id="draft-images" class="attachments"></div>
                <p id="upload-status" aria-live="polite"></p>
            </section>
        `
        : '';

    holder.innerHTML = `
        <div class="split">
            <section class="card">
                <h2>${esc(target.title)}</h2>
                <form id="answers-form">
                    ${questionsMarkup}
                    ${uploadSection}
                    <div class="form-error" role="alert"></div>
                    <div class="actions">
                        <button type="submit" class="primary">Nộp bài</button>
                        <button type="button" id="save-draft">Lưu nháp</button>
                    </div>
                    <p id="save-status" class="muted" aria-live="polite"></p>
                </form>
            </section>

            <aside class="card">
                <h2>Thông tin lượt làm</h2>
                ${badge('draft')}
                <p>Lượt ${draft.attemptNumber} / ${target.maxAttempts || 1}</p>
                ${kind === 'exam'
                    ? '<div id="timer" class="timer" role="timer" aria-label="Thời gian còn lại"></div>'
                    : `<p>Hạn nộp: ${date(target.dueAt)}</p>`
                }
                <p class="muted">Tự luận được chấm thủ công. Bài chờ chấm chưa có điểm tổng.</p>
            </aside>
        </div>
    `;

    const form = document.getElementById('answers-form');
    const formError = form.querySelector('.form-error');

    const collectAnswers = () => {
        const data = new FormData(form);
        return Object.fromEntries(
            questions.map((question) => {
                return [question.id, String(data.get(question.id) || '')];
            })
        );
    };

    const saveCurrentDraft = () => {
        api.saveDraft(draft.id, collectAnswers(), attachments);
        document.getElementById('save-status').textContent =
            'Đã lưu nháp lúc ' + new Date().toLocaleTimeString('vi-VN');
    };

    const paintImages = () => {
        return attachmentCards(
            document.getElementById('draft-images'),
            attachments,
            true,
            async (imageId) => {
                const nextAttachments = attachments.filter((item) => {
                    return item.id !== imageId;
                });

                api.saveDraft(draft.id, collectAnswers(), nextAttachments);
                attachments = nextAttachments;
                await deleteImage(imageId);
                await paintImages();
            },
            ctx
        );
    };

    await paintImages();

    on('#save-draft', 'click', saveCurrentDraft);

    on('#answers-form textarea, #answers-form input[type=radio]', 'change', () => {
        try {
            saveCurrentDraft();
        } catch (error) {
            formError.textContent = error.message;
        }
    });

    on('#answer-files, #camera-file', 'change', async (_, fileInput) => {
        if (uploading || submitting) {
            return;
        }

        formError.textContent = '';

        const files = [...fileInput.files];

        if (attachments.length + files.length > 3) {
            fileInput.value = '';
            throw Error('Mỗi bài chỉ được đính kèm tối đa 3 ảnh.');
        }

        uploading = true;
        const added = [];

        try {
            document.getElementById('upload-status').textContent = 'Đang lưu ảnh…';

            for (const file of files) {
                added.push(await putImage(file));
            }

            const nextAttachments = [...attachments, ...added];
            api.saveDraft(draft.id, collectAnswers(), nextAttachments);
            attachments = nextAttachments;
            await paintImages();
            document.getElementById('upload-status').textContent = 'Ảnh đã được lưu trên trình duyệt.';
        } catch (error) {
            await Promise.all(
                added.map((item) => {
                    return deleteImage(item.id);
                })
            );
            formError.textContent = error.message;
            document.getElementById('upload-status').textContent = 'Chưa lưu ảnh. Vui lòng thử lại.';
        } finally {
            uploading = false;
            fileInput.value = '';
        }
    });

    const finishSubmission = async (automatic) => {
        if (submitting) {
            return;
        }

        if (uploading) {
            formError.textContent = 'Ảnh đang lưu. Vui lòng đợi.';
            return;
        }

        if (!automatic) {
            const confirmed = await confirmAction(
                'Nộp bài làm?',
                'Sau khi nộp bạn không thể chỉnh sửa lượt làm này.'
            );

            if (!confirmed) {
                return;
            }
        }

        submitting = true;

        try {
            api.submit(draft.id, collectAnswers(), attachments, automatic);
            toast(automatic ? 'Đã tự nộp khi hết giờ.' : 'Đã nộp bài làm.');
            ctx.refresh();
        } catch (error) {
            formError.textContent = error.message;
            submitting = false;
        }
    };

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        finishSubmission(false);
    });

    if (kind === 'exam') {
        const tick = () => {
            const seconds = Math.max(0, Math.ceil((Date.parse(draft.expiresAt) - Date.now()) / 1000));
            const timerEl = document.getElementById('timer');

            if (!timerEl) {
                return;
            }

            const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
            const secs = String(seconds % 60).padStart(2, '0');

            timerEl.textContent = `${mins}:${secs}`;
            timerEl.classList.toggle('urgent', seconds < 60);

            if (!seconds) {
                finishSubmission(true);
            }
        };

        const intervalId = setInterval(tick, 1000);
        ctx.addCleanup(() => {
            clearInterval(intervalId);
        });
        tick();
    }
}

export function progress(ctx) {
    const currentStudent = api.student();
    const courses = studentCourses();
    const completed = api.list('lessonProgress').filter((item) => {
        return item.studentId === currentStudent.id && item.completed;
    });
    const submissions = api.list('submissions').filter((item) => {
        return item.studentId === currentStudent.id;
    });
    const graded = submissions.filter((item) => {
        return item.status === 'graded';
    });

    const averageScore = graded.length
        ? number(
            graded.reduce((sum, item) => {
                return sum + Number(item.score);
            }, 0) / graded.length
        ) + '/10'
        : 'Chưa có điểm';

    const courseProgressCards = courses
        .map((course) => {
            const courseLessons = api.list('lessons').filter((item) => {
                return item.courseId === course.id && item.status === 'published';
            });
            const completedCount = courseLessons.filter((item) => {
                return completed.some((prog) => {
                    return prog.lessonId === item.id;
                });
            }).length;
            const percent = courseLessons.length
                ? Math.round((completedCount / courseLessons.length) * 100)
                : 0;

            return `
                <section class="card">
                    <h2>${esc(course.title)}</h2>
                    <p>${completedCount}/${courseLessons.length} bài · ${percent}%</p>
                    <div
                        class="progress"
                        role="progressbar"
                        aria-valuenow="${percent}"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-label="Tiến độ ${esc(course.title)}"
                    >
                        <span style="width: ${percent}%"></span>
                    </div>
                    ${link('lesson-view', 'Tiếp tục học', { course: course.id })}
                </section>
            `;
        })
        .join('');

    const historyRows = submissions.map((item) => {
        const entity = item.targetType === 'exam' ? 'exams' : 'assignments';
        const target = api.get(entity, item.examId || item.assignmentId);
        const pageName = item.targetType === 'exam' ? 'exam-taking' : 'practice';
        const actionText = item.status === 'draft' ? 'Làm tiếp' : 'Xem bài';

        return [
            esc(target?.title || 'Học liệu đã lưu trữ'),
            item.targetType === 'exam' ? 'Kiểm tra' : 'Bài tập',
            badge(item.status),
            item.status === 'graded' ? number(item.score) : 'Chưa có điểm tổng',
            esc(item.feedback || '—'),
            link(pageName, actionText, { id: target?.id, submission: item.id })
        ];
    });

    ctx.html(`
        ${heading('Tiến độ của tôi', 'Mỗi bước học đều được ghi nhận.')}
        <div class="grid">
            ${metric('Bài đã học', completed.length)}
            ${metric('Bài đã được chấm', graded.length)}
            ${metric('Điểm trung bình', averageScore)}
        </div>

        <div class="grid two" style="margin-top: 24px">
            ${courseProgressCards || empty('Bạn chưa đăng ký khóa học.', link('courses', 'Đăng ký học'))}
        </div>

        <section class="card" style="margin-top: 24px">
            <h2>Lịch sử bài làm</h2>
            ${table(['Bài làm', 'Loại', 'Trạng thái', 'Điểm / 10', 'Phản hồi', 'Thao tác'], historyRows)}
        </section>
    `);
}

export function flashcards(ctx) {
    const cards = api.list('flashcards').filter((card) => {
        return card.status === 'active' && api.enrolled(card.courseId);
    });

    let index = 0;
    let showingBack = false;
    let filtered = cards;

    const topicOptions = [...new Set(cards.map((card) => {
        return card.topic;
    }))]
        .map((topic) => {
            return `<option>${esc(topic)}</option>`;
        })
        .join('');

    ctx.html(`
        ${heading('Thẻ công thức', 'Lật thẻ để hiểu, làm câu đố để nhớ lâu.')}
        <div class="toolbar">
            <select id="flash-topic" aria-label="Chủ đề">
                <option value="">Tất cả chủ đề</option>
                ${topicOptions}
            </select>
            <button id="shuffle-cards">Trộn thẻ</button>
        </div>
        <div id="flash-content"></div>
    `);

    const paint = () => {
        const card = filtered[index];
        const container = document.getElementById('flash-content');

        if (!card) {
            container.innerHTML = empty('Chưa có thẻ trong chủ đề này.');
            return;
        }

        const quizButtonsHtml = (card.quizOptions || [])
            .map((option, optIdx) => {
                return `<button data-quiz="${optIdx}">${esc(option)}</button>`;
            })
            .join('');

        container.innerHTML = `
            <p class="muted">Thẻ ${index + 1} / ${filtered.length} · ${esc(card.topic)}</p>
            <button class="flashcard" id="flip-card" aria-pressed="${showingBack}">
                <small>
                    ${showingBack ? 'Mặt sau · Bấm để xem câu hỏi' : 'Mặt trước · Bấm để lật thẻ'}
                </small>
                ${esc(showingBack ? card.back : card.front)}
                ${showingBack ? `<small style="margin-top: 20px">Ví dụ: ${esc(card.example)}</small>` : ''}
            </button>

            <div class="actions">
                <button id="prev-card" ${index === 0 ? 'disabled' : ''}>Thẻ trước</button>
                <button id="next-card" ${index === filtered.length - 1 ? 'disabled' : ''}>Thẻ tiếp theo</button>
            </div>

            <section class="card" style="margin-top: 24px">
                <h2>Câu đố nhanh</h2>
                <p>${esc(card.quizPrompt)}</p>
                <div class="actions">
                    ${quizButtonsHtml}
                </div>
                <p id="quiz-result" aria-live="polite"></p>
            </section>
        `;

        on('#flip-card', 'click', () => {
            showingBack = !showingBack;
            paint();
        });

        on('#prev-card', 'click', () => {
            index--;
            showingBack = false;
            paint();
        });

        on('#next-card', 'click', () => {
            index++;
            showingBack = false;
            paint();
        });

        on('[data-quiz]', 'click', (_, button) => {
            const chosen = card.quizOptions[Number(button.dataset.quiz)];
            document.getElementById('quiz-result').textContent =
                chosen === card.quizAnswer
                    ? 'Chính xác!'
                    : 'Chưa đúng. Hãy lật thẻ để ôn lại công thức.';
        });
    };

    on('#flash-topic', 'change', (_, selectEl) => {
        filtered = cards.filter((card) => {
            return !selectEl.value || card.topic === selectEl.value;
        });
        index = 0;
        showingBack = false;
        paint();
    });

    on('#shuffle-cards', 'click', () => {
        filtered = [...filtered].sort(() => {
            return Math.random() - 0.5;
        });
        index = 0;
        showingBack = false;
        paint();
    });

    paint();
}
