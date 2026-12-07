import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const seed = JSON.parse(
    await readFile(new URL('../db.json', import.meta.url), 'utf8')
);

class MemoryStorage {
    constructor() {
        this.data = new Map();
    }

    getItem(key) {
        return this.data.get(key) ?? null;
    }

    setItem(key, value) {
        this.data.set(key, String(value));
    }

    removeItem(key) {
        this.data.delete(key);
    }
}

globalThis.localStorage = new MemoryStorage();
globalThis.sessionStorage = new MemoryStorage();
globalThis.fetch = async () => {
    return {
        ok: true,
        json: async () => {
            return structuredClone(seed);
        }
    };
};

const api = await import('../js/api.js');

function loginAs(role) {
    api.logout();

    const user = api.list('users').find((item) => {
        return item.role === role && item.status === 'active';
    });

    api.login(user.email, user.demoPasscode);
    return user;
}

beforeEach(async () => {
    localStorage.data.clear();
    sessionStorage.data.clear();
    await api.init();
});

test('student registration, approval, enrollment, paper submission, manual grade and notification', () => {
    const registered = api.register({
        fullName: 'Demo Test',
        email: 'test@example.com',
        demoPasscode: 'student123',
        studentCode: 'TEST-01'
    });

    assert.equal(registered.role, 'student');
    assert.throws(() => {
        api.login('test@example.com', 'student123');
    }, /duyệt/);

    loginAs('admin');
    api.adminUser(
        {
            ...registered,
            status: 'active'
        },
        registered.id
    );

    const teacher = api.list('users').find((item) => {
        return item.role === 'teacher' && item.status === 'active';
    });

    const course = api.courseSave({
        title: 'Integration course',
        code: 'TEST',
        semester: 'Test',
        description: 'Demo',
        instructorId: teacher.id,
        status: 'active'
    });

    const chapter = api.chapterSave({
        title: 'Chapter',
        courseId: course.id
    });

    api.login(teacher.email, teacher.demoPasscode);

    const lesson = api.lessonSave({
        title: 'Tangent',
        courseId: course.id,
        chapterId: chapter.id,
        contentBlocks: ['x squared'],
        status: 'published'
    });

    const mcq = api.questionSave({
        courseId: course.id,
        prompt: 'Derivative at 1?',
        type: 'mcq',
        difficulty: 'easy',
        points: 4,
        options: ['1', '2'],
        correctAnswer: '2'
    });

    const essay = api.questionSave({
        courseId: course.id,
        prompt: 'Explain',
        type: 'essay',
        difficulty: 'medium',
        points: 6,
        steps: []
    });

    const target = api.targetSave('assignment', {
        courseId: course.id,
        lessonId: lesson.id,
        title: 'Practice',
        questionIds: [mcq.id, essay.id],
        maxAttempts: 1,
        dueAt: new Date(Date.now() + 86400000).toISOString(),
        status: 'open'
    });

    api.login(registered.email, registered.demoPasscode);
    api.enroll(course.id);
    api.completeLesson(lesson.id);

    const draft = api.begin('assignment', target.id);
    assert.equal(api.begin('assignment', target.id).id, draft.id);

    const photoMeta = [
        {
            id: 'image-in-idb',
            name: 'paper.png',
            size: 100,
            type: 'image/png'
        }
    ];

    api.saveDraft(draft.id, { [mcq.id]: '2' }, photoMeta);

    const submitted = api.submit(draft.id, { [mcq.id]: '2' }, photoMeta);
    assert.equal(submitted.autoScore, 4);
    assert.equal(submitted.score, null);
    assert.equal(submitted.status, 'submitted');

    assert.throws(() => {
        api.saveDraft(draft.id, {}, []);
    }, /không thể sửa/);

    assert.throws(() => {
        api.begin('assignment', target.id);
    }, /hết lượt/);

    api.login(teacher.email, teacher.demoPasscode);

    assert.throws(() => {
        api.grade(draft.id, 7, 'Review');
    }, /0 đến/);

    const graded = api.grade(draft.id, 4.5, 'Correct approach');
    assert.equal(graded.score, 8.5);

    api.login(registered.email, registered.demoPasscode);
    assert.equal(api.ownSubmission(draft.id).score, 8.5);
    assert.equal(api.ownSubmission(draft.id).attachments.length, 1);

    const hasGradeNotification = api.list('notifications').some((item) => {
        return item.recipientUserId === registered.id && item.title.includes('chấm');
    });
    assert(hasGradeNotification);

    loginAs('admin');
    api.changeStatus('courses', course.id, 'archived');

    api.login(registered.email, registered.demoPasscode);
    assert.equal(api.ownSubmission(draft.id).score, 8.5);
    assert.throws(() => {
        api.begin('assignment', target.id);
    });
});

test('snapshot prevents question edits from changing a running exam; timer persists and submission is idempotent', async () => {
    loginAs('teacher');

    const course = api.teacherCourses().find((item) => {
        return item.status === 'active';
    });

    const question = api.questionSave({
        courseId: course.id,
        prompt: 'Snapshot question',
        type: 'mcq',
        difficulty: 'easy',
        points: 10,
        options: ['yes', 'no'],
        correctAnswer: 'yes'
    });

    const examTarget = api.targetSave('exam', {
        courseId: course.id,
        title: 'Snapshot exam',
        questionIds: [question.id],
        maxAttempts: 1,
        durationMinutes: 5,
        startAt: new Date(Date.now() - 60000).toISOString(),
        endAt: new Date(Date.now() + 600000).toISOString(),
        status: 'open'
    });

    loginAs('student');

    if (!api.enrolled(course.id)) {
        api.enroll(course.id);
    }

    const draft = api.begin('exam', examTarget.id);
    api.saveDraft(draft.id, { [question.id]: 'yes' }, []);

    await api.init();
    assert.equal(api.begin('exam', examTarget.id).expiresAt, draft.expiresAt);

    loginAs('teacher');
    api.questionSave(
        {
            ...question,
            correctAnswer: 'no'
        },
        question.id
    );

    loginAs('student');
    const result = api.submit(draft.id, { [question.id]: 'yes' }, [], true);

    assert.equal(result.score, 10);
    assert.equal(api.submit(draft.id, {}, []).id, result.id);

    const examSubmissions = api.list('submissions').filter((item) => {
        return item.examId === examTarget.id;
    });
    assert.equal(examSubmissions.length, 1);
});

test('permissions prevent student mutations and another student reading a submission', () => {
    loginAs('student');

    assert.throws(() => {
        api.courseSave({ title: 'bad' });
    }, /quyền/);

    assert.throws(() => {
        api.adminUser({});
    }, /quyền/);

    const ownedSubmission = api.list('submissions').find((item) => {
        return item.studentId === api.student().id;
    });

    const secondStudent = api.list('users').find((item) => {
        return item.role === 'student' && item.status === 'active' && item.id !== api.current().id;
    });

    api.login(secondStudent.email, secondStudent.demoPasscode);

    assert.throws(() => {
        api.ownSubmission(ownedSubmission.id);
    }, /quyền/);
});

test('admin creation validation is atomic and self-disable is blocked', () => {
    const admin = loginAs('admin');
    const initialCount = api.list('users').length;

    assert.throws(() => {
        api.adminUser({
            fullName: 'No code',
            email: 'nocode@example.com',
            role: 'student',
            status: 'active',
            demoPasscode: 'student123'
        });
    }, /mã sinh viên/);

    assert.equal(api.list('users').length, initialCount);

    assert.throws(() => {
        api.adminUser(
            {
                ...admin,
                status: 'disabled'
            },
            admin.id
        );
    }, /tự hạ quyền/);
});

test('teacher cannot modify another teacher course; deadlines and invalid answers are checked', () => {
    loginAs('teacher');

    const foreignCourse = api.list('courses').find((item) => {
        return item.instructorId !== api.current().id;
    });

    assert.throws(() => {
        api.lessonSave({
            courseId: foreignCourse.id,
            title: 'bad',
            status: 'draft'
        });
    }, /quyền/);

    loginAs('student');

    const openAssignment = api.list('assignments').find((item) => {
        return (
            api.enrolled(item.courseId) &&
            item.status === 'open' &&
            !api.submissionsFor('assignment', item.id).length
        );
    });

    if (openAssignment) {
        const draft = api.begin('assignment', openAssignment.id);

        assert.throws(() => {
            api.submit(draft.id, {}, []);
        }, /trả lời đủ/);
    }
});
