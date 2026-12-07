export const KEY = 'calculuslab.app.v2';
export const SESSION = 'calculuslab.session';

let db;

const clone = (value) => {
    return JSON.parse(JSON.stringify(value));
};

const now = () => {
    return new Date().toISOString();
};

export const uid = (prefix) => {
    return prefix + '-' + crypto.randomUUID();
};

export class AppError extends Error {
    constructor(message, code = 'VALIDATION') {
        super(message);
        this.code = code;
    }
}

function fail(message) {
    throw new AppError(message);
}

function requireValue(value, message) {
    const trimmed = String(value ?? '').trim();

    if (!trimmed) {
        fail(message);
    }

    return trimmed;
}

export function save() {
    try {
        localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
        throw new AppError(
            'Không lưu được dữ liệu. Bộ nhớ trình duyệt có thể đã đầy.',
            'STORAGE'
        );
    }
}

export async function init() {
    const stored = localStorage.getItem(KEY);

    if (stored) {
        try {
            db = JSON.parse(stored);

            if (!Array.isArray(db.users) || !Array.isArray(db.courses)) {
                throw Error();
            }
        } catch {
            throw new AppError(
                'Dữ liệu cục bộ không hợp lệ. Dùng nút khôi phục dữ liệu mẫu.',
                'STORAGE'
            );
        }
    } else {
        const response = await fetch(new URL('../db.json', import.meta.url));

        if (!response.ok) {
            throw new AppError(
                'Không tải được dữ liệu mẫu. Hãy chạy ứng dụng qua npm start.',
                'NETWORK'
            );
        }

        db = await response.json();
        save();
    }

    return snapshot();
}

export function snapshot() {
    return clone(db);
}

export function list(entity) {
    return clone(db?.[entity] || []);
}

export function get(entity, id) {
    const found = (db?.[entity] || []).find((item) => {
        return item.id === id;
    });

    return clone(found || null);
}

export function current() {
    return get('users', sessionStorage.getItem(SESSION));
}

export function student() {
    return list('students').find((item) => {
        return item.userId === current()?.id;
    }) || null;
}

function auth(roles) {
    const user = current();

    if (!user || user.status !== 'active' || !roles.includes(user.role)) {
        throw new AppError('Bạn không có quyền thực hiện thao tác này.', 'FORBIDDEN');
    }

    return user;
}

function put(entity, record) {
    db[entity] ??= [];

    const index = db[entity].findIndex((item) => {
        return item.id === record.id;
    });

    record.updatedAt = now();

    if (index < 0) {
        record.createdAt ??= now();
        db[entity].push(record);
    } else {
        db[entity][index] = record;
    }

    return clone(record);
}

function notify(recipientUserId, title, message, link = 'my-progress.html') {
    put('notifications', {
        id: uid('ntf'),
        recipientUserId,
        title,
        message,
        link,
        type: 'system',
        read: false,
        createdAt: now()
    });
}

export function login(identifier, pass) {
    const normalized = String(identifier).trim().toLowerCase();
    const user = list('users').find((item) => {
        return [item.email, item.username].some((value) => {
            return value?.toLowerCase() === normalized;
        });
    });

    if (!user || user.demoPasscode !== pass) {
        fail('Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    if (user.status !== 'active') {
        const statusMessages = {
            pending: 'Tài khoản đang chờ quản trị viên duyệt.',
            rejected: 'Tài khoản bị từ chối. ' + (user.rejectionReason || 'Vui lòng liên hệ giảng viên.'),
            disabled: 'Tài khoản đã bị vô hiệu hóa.'
        };

        fail(statusMessages[user.status] || 'Tài khoản chưa hoạt động.');
    }

    sessionStorage.setItem(SESSION, user.id);
    return user;
}

export function logout() {
    sessionStorage.removeItem(SESSION);
}

function validateUser(payload, id) {
    requireValue(payload.fullName, 'Vui lòng nhập họ tên.');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email || '')) {
        fail('Email không đúng định dạng.');
    }

    const emailTaken = list('users').some((item) => {
        return item.id !== id && item.email.toLowerCase() === payload.email.toLowerCase();
    });

    if (emailTaken) {
        fail('Email này đã được sử dụng.');
    }

    if (!id && String(payload.demoPasscode || '').length < 8) {
        fail('Mật khẩu cần ít nhất 8 ký tự.');
    }

    if (!['student', 'teacher', 'admin'].includes(payload.role)) {
        fail('Vai trò không hợp lệ.');
    }
}

export function register(payload) {
    const systemSetting = list('settings').find((item) => {
        return item.scope === 'system';
    });

    if (systemSetting?.allowSelfRegistration === false) {
        fail('Đăng ký tài khoản đang tạm đóng.');
    }

    const normalized = {
        ...payload,
        role: 'student'
    };

    validateUser(normalized);

    const code = requireValue(normalized.studentCode, 'Vui lòng nhập mã sinh viên.');
    const codeExists = list('students').some((item) => {
        return item.studentCode === code;
    });

    if (codeExists) {
        fail('Mã sinh viên đã tồn tại.');
    }

    const user = put('users', {
        id: uid('usr'),
        username: normalized.email,
        fullName: normalized.fullName.trim(),
        email: normalized.email.trim(),
        demoPasscode: normalized.demoPasscode,
        role: 'student',
        status: 'pending'
    });

    put('students', {
        id: uid('std'),
        userId: user.id,
        studentCode: code,
        className: normalized.className || '',
        status: 'pending'
    });

    const admins = list('users').filter((item) => {
        return item.role === 'admin';
    });

    for (const adminUserRecord of admins) {
        notify(
            adminUserRecord.id,
            'Đăng ký mới',
            user.fullName + ' đang chờ duyệt.',
            'admin-users.html'
        );
    }

    save();
    return user;
}

export function recover(email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        fail('Email không đúng định dạng.');
    }

    return 'Đã ghi nhận yêu cầu mô phỏng. Nếu tài khoản tồn tại, hãy liên hệ quản trị viên để đặt lại mật khẩu. Không có email thật được gửi.';
}

export function updateProfile(payload) {
    const user = auth(['student', 'teacher', 'admin']);

    validateUser({ ...user, ...payload }, user.id);

    put('users', {
        ...user,
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        department: payload.department || ''
    });

    save();
}

export function adminUser(payload, id) {
    const me = auth(['admin']);
    const old = id ? get('users', id) : null;

    if (id && !old) {
        fail('Không tìm thấy tài khoản.');
    }

    const merged = {
        ...old,
        ...payload
    };

    validateUser(merged, id);

    if (!['pending', 'active', 'rejected', 'disabled'].includes(merged.status)) {
        fail('Trạng thái tài khoản không hợp lệ.');
    }

    if (id === me.id && (merged.role !== 'admin' || merged.status !== 'active')) {
        fail('Không thể tự hạ quyền hoặc vô hiệu hóa tài khoản đang dùng.');
    }

    const activeAdminCount = list('users').filter((item) => {
        return item.role === 'admin' && item.status === 'active';
    }).length;

    if (
        old?.role === 'admin' &&
        (merged.role !== 'admin' || merged.status !== 'active') &&
        activeAdminCount <= 1
    ) {
        fail('Cần giữ ít nhất một quản trị viên hoạt động.');
    }

    if (merged.status === 'rejected') {
        requireValue(merged.rejectionReason, 'Cần nhập lý do từ chối.');
    }

    const userId = id || uid('usr');
    let studentRecord = list('students').find((item) => {
        return item.userId === userId;
    });

    if (merged.role === 'student' && !studentRecord) {
        const studentCode = requireValue(
            payload.studentCode,
            'Tài khoản sinh viên mới cần mã sinh viên.'
        );

        const codeExists = list('students').some((item) => {
            return item.studentCode === studentCode;
        });

        if (codeExists) {
            fail('Mã sinh viên đã tồn tại.');
        }

        studentRecord = {
            id: uid('std'),
            userId,
            studentCode,
            className: payload.className || ''
        };
    }

    const result = put('users', {
        ...merged,
        id: userId,
        username: merged.username || merged.email
    });

    if (result.role === 'student') {
        put('students', {
            ...studentRecord,
            className: payload.className ?? studentRecord.className,
            status: result.status
        });
    }

    notify(
        result.id,
        'Cập nhật tài khoản',
        'Trạng thái tài khoản: ' + result.status,
        'profile.html'
    );

    save();
    return result;
}

export function teacherCourses() {
    const user = current();

    return list('courses').filter((course) => {
        return user?.role === 'admin' || course.instructorId === user?.id;
    });
}

function ownCourse(id) {
    const user = auth(['teacher', 'admin']);
    const course = get('courses', id);

    if (!course || (user.role !== 'admin' && course.instructorId !== user.id)) {
        throw new AppError('Khóa học không thuộc quyền quản lý của bạn.', 'FORBIDDEN');
    }

    return course;
}

export function enrolled(courseId) {
    const currentStudent = student();

    if (!currentStudent) {
        return false;
    }

    return list('enrollments').some((item) => {
        return (
            item.studentId === currentStudent.id &&
            item.courseId === courseId &&
            item.status === 'active'
        );
    });
}

export function enroll(courseId) {
    auth(['student']);

    const course = get('courses', courseId);

    if (course?.status !== 'active') {
        fail('Khóa học không nhận đăng ký.');
    }

    if (enrolled(courseId)) {
        fail('Bạn đã đăng ký khóa học.');
    }

    put('enrollments', {
        id: uid('enr'),
        studentId: student().id,
        courseId,
        status: 'active',
        enrolledAt: now()
    });

    save();
}

export function completeLesson(id) {
    auth(['student']);

    const lesson = get('lessons', id);
    const course = lesson ? get('courses', lesson.courseId) : null;

    if (!lesson || lesson.status !== 'published' || !enrolled(lesson.courseId) || course?.status !== 'active') {
        fail('Bạn cần đăng ký khóa học đang hoạt động để học bài này.');
    }

    const old = list('lessonProgress').find((item) => {
        return item.studentId === student().id && item.lessonId === id;
    });

    put('lessonProgress', {
        ...old,
        id: old?.id || uid('prg'),
        studentId: student().id,
        lessonId: id,
        courseId: lesson.courseId,
        completed: true,
        completedAt: now(),
        lastViewedAt: now()
    });

    save();
}

export function courseSave(payload, id) {
    auth(['admin']);

    requireValue(payload.title, 'Nhập tên khóa học.');
    requireValue(payload.code, 'Nhập mã khóa học.');

    const duplicateCode = list('courses').some((item) => {
        return item.id !== id && item.code === payload.code;
    });

    if (duplicateCode) {
        fail('Mã khóa học đã tồn tại.');
    }

    if (get('users', payload.instructorId)?.role !== 'teacher') {
        fail('Chọn giảng viên hợp lệ.');
    }

    if (!['active', 'archived'].includes(payload.status)) {
        fail('Trạng thái khóa học không hợp lệ.');
    }

    const result = put('courses', {
        ...get('courses', id),
        ...payload,
        id: id || uid('crs')
    });

    save();
    return result;
}

export function chapterSave(payload, id) {
    auth(['admin']);

    if (!get('courses', payload.courseId)) {
        fail('Không tìm thấy khóa học.');
    }

    requireValue(payload.title, 'Nhập tên chương.');

    const old = get('chapters', id);

    if (old && old.courseId !== payload.courseId) {
        fail('Không thể chuyển chương sang khóa khác.');
    }

    const courseChapterCount = list('chapters').filter((item) => {
        return item.courseId === payload.courseId;
    }).length;

    const result = put('chapters', {
        ...old,
        ...payload,
        id: id || uid('ch'),
        order: Number(payload.order) || courseChapterCount + 1,
        status: payload.status || 'active'
    });

    save();
    return result;
}

export function moveChapter(id, delta) {
    auth(['admin']);

    const chapter = get('chapters', id);

    if (!chapter) {
        fail('Chương không tồn tại.');
    }

    const ordered = list('chapters')
        .filter((item) => {
            return item.courseId === chapter.courseId;
        })
        .sort((a, b) => {
            return a.order - b.order;
        });

    const currentIndex = ordered.findIndex((item) => {
        return item.id === id;
    });
    const targetIndex = currentIndex + delta;

    if (targetIndex < 0 || targetIndex >= ordered.length) {
        return;
    }

    [ordered[currentIndex], ordered[targetIndex]] = [ordered[targetIndex], ordered[currentIndex]];

    ordered.forEach((item, index) => {
        put('chapters', {
            ...item,
            order: index + 1
        });
    });

    save();
}

export function lessonSave(payload, id) {
    const me = auth(['teacher', 'admin']);

    ownCourse(payload.courseId);

    const old = get('lessons', id);

    if (old) {
        ownCourse(old.courseId);
    }

    if (get('chapters', payload.chapterId)?.courseId !== payload.courseId) {
        fail('Chương phải thuộc khóa đã chọn.');
    }

    requireValue(payload.title, 'Nhập tên bài giảng.');

    if (!['draft', 'published', 'closed'].includes(payload.status)) {
        fail('Trạng thái bài học không hợp lệ.');
    }

    const hasContent = payload.contentBlocks?.some((line) => {
        return line.trim();
    });

    if (payload.status === 'published' && !hasContent) {
        fail('Cần nội dung trước khi xuất bản.');
    }

    const result = put('lessons', {
        ...old,
        ...payload,
        id: id || uid('les'),
        authorId: old?.authorId || me.id,
        estimatedMinutes: Math.max(1, Number(payload.estimatedMinutes) || 20)
    });

    save();
    return result;
}

export function questionSave(payload, id) {
    ownCourse(payload.courseId);

    const old = get('questions', id);

    if (old) {
        ownCourse(old.courseId);
    }

    requireValue(payload.prompt, 'Nhập nội dung câu hỏi.');

    if (!['mcq', 'essay'].includes(payload.type)) {
        fail('Loại câu hỏi không hợp lệ.');
    }

    if (!(Number(payload.points) > 0)) {
        fail('Trọng số điểm phải lớn hơn 0.');
    }

    if (
        payload.type === 'mcq' &&
        (!payload.options || payload.options.length < 2 || !payload.options.includes(payload.correctAnswer))
    ) {
        fail('Cần ít nhất hai lựa chọn và đáp án nằm trong các lựa chọn.');
    }

    if (!['easy', 'medium', 'hard'].includes(payload.difficulty)) {
        fail('Độ khó không hợp lệ.');
    }

    const result = put('questions', {
        ...old,
        ...payload,
        id: id || uid('q'),
        points: Number(payload.points),
        status: payload.status || 'active'
    });

    save();
    return result;
}

export function targetSave(kind, payload, id) {
    const entity = kind === 'exam' ? 'exams' : 'assignments';
    const me = auth(['teacher', 'admin']);

    ownCourse(payload.courseId);

    const old = get(entity, id);

    if (old) {
        ownCourse(old.courseId);
    }

    requireValue(payload.title, 'Nhập tiêu đề.');

    if (!payload.questionIds?.length) {
        fail('Chọn ít nhất một câu hỏi.');
    }

    for (const questionId of payload.questionIds) {
        const question = get('questions', questionId);

        if (!question || question.courseId !== payload.courseId || question.status !== 'active') {
            fail('Câu hỏi phải đang hoạt động và thuộc cùng khóa học.');
        }
    }

    if (kind === 'assignment' && get('lessons', payload.lessonId)?.courseId !== payload.courseId) {
        fail('Chọn bài giảng thuộc khóa học.');
    }

    if (!(Number(payload.maxAttempts) >= 1)) {
        fail('Số lượt làm phải từ 1 trở lên.');
    }

    if (kind === 'exam') {
        if (!(Number(payload.durationMinutes) > 0)) {
            fail('Thời lượng phải lớn hơn 0.');
        }

        if (!payload.startAt || !payload.endAt || new Date(payload.startAt) >= new Date(payload.endAt)) {
            fail('Thời điểm kết thúc phải sau bắt đầu.');
        }
    } else if (!payload.dueAt || !Number.isFinite(Date.parse(payload.dueAt))) {
        fail('Cần hạn nộp hợp lệ.');
    }

    const result = put(entity, {
        ...old,
        ...payload,
        id: id || uid(kind === 'exam' ? 'exm' : 'asg'),
        authorId: old?.authorId || me.id,
        maxAttempts: Number(payload.maxAttempts),
        durationMinutes: Number(payload.durationMinutes) || null
    });

    save();
    return result;
}

export function changeStatus(entity, id, status) {
    const record = get(entity, id);

    if (!record) {
        fail('Không tìm thấy bản ghi.');
    }

    const allowed = {
        courses: ['active', 'archived'],
        chapters: ['active', 'cancelled'],
        lessons: ['draft', 'published', 'closed'],
        questions: ['active', 'archived'],
        assignments: ['open', 'closed'],
        exams: ['open', 'cancelled']
    };

    if (!allowed[entity]?.includes(status)) {
        fail('Trạng thái không hợp lệ.');
    }

    if (['courses', 'chapters'].includes(entity)) {
        auth(['admin']);
    } else {
        ownCourse(record.courseId);
    }

    put(entity, {
        ...record,
        status
    });

    save();
}

function accessibleTarget(kind, id) {
    auth(['student']);

    const target = get(kind === 'exam' ? 'exams' : 'assignments', id);
    const course = target ? get('courses', target.courseId) : null;

    if (!target || !enrolled(target.courseId) || course?.status !== 'active') {
        fail('Bạn chưa đăng ký khóa hoặc khóa học đã lưu trữ.');
    }

    return target;
}

export function submissionsFor(kind, id) {
    const currentStudent = student();
    const field = kind === 'exam' ? 'examId' : 'assignmentId';

    return list('submissions').filter((item) => {
        return (
            item.studentId === currentStudent?.id &&
            item[field] === id &&
            item.status !== 'invalidated'
        );
    });
}

function verifyOpen(kind, target) {
    if (target.status !== 'open') {
        fail('Bài đã đóng hoặc bị hủy.');
    }

    const currentTime = Date.now();

    if (kind === 'exam') {
        if (currentTime < Date.parse(target.startAt)) {
            fail('Chưa đến giờ mở đề.');
        }

        if (currentTime >= Date.parse(target.endAt)) {
            fail('Đề kiểm tra đã kết thúc.');
        }
    } else if (currentTime > Date.parse(target.dueAt)) {
        fail('Đã hết hạn nộp bài.');
    }
}

export function begin(kind, id) {
    const target = accessibleTarget(kind, id);

    verifyOpen(kind, target);

    const existing = submissionsFor(kind, id);
    const draft = existing.find((item) => {
        return item.status === 'draft';
    });

    if (draft) {
        return draft;
    }

    const completedAttempts = existing.filter((item) => {
        return item.status !== 'draft';
    }).length;

    if (completedAttempts >= Number(target.maxAttempts || 1)) {
        fail('Bạn đã dùng hết lượt làm bài.');
    }

    const questions = target.questionIds
        .map((questionId) => {
            return get('questions', questionId);
        })
        .filter(Boolean);

    if (!questions.length) {
        fail('Bài chưa có câu hỏi.');
    }

    const timestamp = now();
    const expiresAt = kind === 'exam'
        ? new Date(
            Math.min(
                Date.now() + target.durationMinutes * 60000,
                Date.parse(target.endAt)
            )
        ).toISOString()
        : null;

    const result = put('submissions', {
        id: uid('sub'),
        studentId: student().id,
        targetType: kind,
        assignmentId: kind === 'assignment' ? id : null,
        examId: kind === 'exam' ? id : null,
        courseId: target.courseId,
        attemptNumber: existing.length + 1,
        answers: {},
        attachments: [],
        questionsSnapshot: questions,
        startedAt: timestamp,
        expiresAt,
        status: 'draft',
        score: null
    });

    save();
    return result;
}

export function ownSubmission(id) {
    const submission = get('submissions', id);
    const me = current();

    if (!submission) {
        fail('Bài nộp không tồn tại.');
    }

    if (me?.role === 'student') {
        auth(['student']);

        if (submission.studentId !== student()?.id) {
            throw new AppError('Không có quyền đọc bài nộp.', 'FORBIDDEN');
        }
    } else {
        auth(['teacher', 'admin']);

        const entity = submission.targetType === 'exam' ? 'exams' : 'assignments';
        const target = get(entity, submission.examId || submission.assignmentId);

        ownCourse(target?.courseId);
    }

    return submission;
}

export function saveDraft(id, answers, attachments) {
    const submission = ownSubmission(id);

    auth(['student']);

    if (submission.status !== 'draft') {
        fail('Bài đã nộp không thể sửa.');
    }

    if (submission.expiresAt && Date.now() >= Date.parse(submission.expiresAt)) {
        fail('Đã hết thời gian; vui lòng nộp bài.');
    }

    if (attachments?.length > 3) {
        fail('Mỗi bài tối đa 3 ảnh.');
    }

    put('submissions', {
        ...submission,
        answers,
        attachments: attachments || submission.attachments || []
    });

    save();
}

export function questionsFor(submission) {
    const entity = submission.targetType === 'exam' ? 'exams' : 'assignments';
    const target = get(entity, submission.examId || submission.assignmentId);

    if (submission.questionsSnapshot) {
        return submission.questionsSnapshot;
    }

    if (!target) {
        return [];
    }

    return target.questionIds
        .map((questionId) => {
            return get('questions', questionId);
        })
        .filter(Boolean);
}

export function submit(id, answers, attachments = [], auto = false) {
    const submission = ownSubmission(id);

    auth(['student']);

    if (submission.status !== 'draft') {
        return submission;
    }

    const kind = submission.targetType;
    const target = accessibleTarget(kind, submission.examId || submission.assignmentId);

    if (kind === 'assignment') {
        verifyOpen(kind, target);
    } else if (target.status !== 'open') {
        fail('Đề đã bị hủy.');
    }

    const questions = questionsFor(submission);

    if (attachments.length > 3) {
        fail('Mỗi bài tối đa 3 ảnh.');
    }

    const allAnswered = questions.every((question) => {
        const hasText = Boolean(String(answers[question.id] || '').trim());
        const hasEssayPhoto = question.type === 'essay' && attachments.length > 0;
        return hasText || hasEssayPhoto;
    });

    if (kind === 'assignment' && !allAnswered) {
        fail('Vui lòng trả lời đủ câu hỏi hoặc nộp ảnh cho phần tự luận.');
    }

    const totalPoints = questions.reduce((sum, question) => {
        return sum + Number(question.points || 1);
    }, 0);

    const objective = questions.filter((question) => {
        return question.type === 'mcq';
    });

    const essay = questions.filter((question) => {
        return question.type !== 'mcq';
    });

    const earnedObjective = objective.reduce((sum, question) => {
        const isCorrect =
            String(answers[question.id] || '').trim() ===
            String(question.correctAnswer).trim();

        return sum + (isCorrect ? Number(question.points || 1) : 0);
    }, 0);

    const normalizedAuto = Math.round(((earnedObjective / totalPoints) * 10) * 100) / 100;

    const result = put('submissions', {
        ...submission,
        answers,
        attachments,
        autoScore: normalizedAuto,
        manualScore: essay.length ? null : 0,
        score: essay.length ? null : normalizedAuto,
        maxScore: 10,
        status: essay.length ? 'submitted' : 'graded',
        submittedAt: now(),
        autoSubmitted: Boolean(auto),
        gradedAt: essay.length ? null : now()
    });

    if (target.authorId) {
        notify(
            target.authorId,
            'Bài nộp mới',
            'Có bài làm mới cần xem xét.',
            'grading.html'
        );
    }

    save();
    return result;
}

export function grade(id, manualScore, feedback) {
    auth(['teacher', 'admin']);

    const submission = ownSubmission(id);

    if (!['submitted', 'graded'].includes(submission.status)) {
        fail('Bài chưa nộp hoặc đã vô hiệu hóa.');
    }

    const questions = questionsFor(submission);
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
    const numericScore = Number(manualScore);

    if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > maxManual + 0.0001) {
        fail('Điểm tự luận cần nằm từ 0 đến ' + maxManual.toFixed(2) + '.');
    }

    requireValue(feedback, 'Vui lòng nhập nhận xét.');

    const totalScore = Math.round((Number(submission.autoScore || 0) + numericScore) * 100) / 100;

    const result = put('submissions', {
        ...submission,
        manualScore: numericScore,
        score: totalScore,
        status: 'graded',
        feedback,
        gradedBy: current().id,
        gradedAt: now()
    });

    const studentUserId = get('students', submission.studentId)?.userId;

    if (studentUserId) {
        notify(
            studentUserId,
            'Bài làm đã được chấm',
            'Điểm: ' + result.score + '/10. ' + feedback
        );
    }

    save();
    return result;
}

export function invalidate(id) {
    auth(['teacher', 'admin']);

    const submission = ownSubmission(id);

    put('submissions', {
        ...submission,
        status: 'invalidated'
    });

    save();
}

export function markRead(id) {
    const me = auth(['student', 'teacher', 'admin']);
    const notification = get('notifications', id);

    if (notification?.recipientUserId !== me.id) {
        fail('Thông báo không thuộc tài khoản.');
    }

    put('notifications', {
        ...notification,
        read: true
    });

    save();
}

export function settingsSave(payload, isSystem = false) {
    const me = auth(isSystem ? ['admin'] : ['student', 'teacher', 'admin']);
    const old = list('settings').find((item) => {
        return isSystem
            ? item.scope === 'system'
            : item.scope === 'user' && item.userId === me.id;
    });

    put('settings', {
        ...old,
        ...payload,
        id: old?.id || uid('set'),
        scope: isSystem ? 'system' : 'user',
        userId: isSystem ? null : me.id
    });

    save();
}

export async function reset() {
    localStorage.removeItem(KEY);
    logout();
    await init();
}
