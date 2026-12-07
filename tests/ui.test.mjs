import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const seed = JSON.parse(
    await readFile(new URL('../db.json', import.meta.url), 'utf8')
);

const dom = new JSDOM(
    '<!doctype html><header id="header"></header><main id="main"></main><dialog id="modal"></dialog><div id="toast"></div>',
    { url: 'http://localhost:4173/index.html' }
);

const domGlobals = [
    'window',
    'document',
    'location',
    'history',
    'localStorage',
    'sessionStorage',
    'FormData',
    'Event',
    'FileReader'
];

for (const key of domGlobals) {
    globalThis[key] = dom.window[key];
}

dom.window.HTMLCanvasElement.prototype.getContext = () => {
    return null;
};

dom.window.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
};

dom.window.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
};

globalThis.fetch = async () => {
    return {
        ok: true,
        json: async () => {
            return structuredClone(seed);
        }
    };
};

const api = await import('../js/api.js');
const app = await import('../js/app.js');

await api.init();

function loginAs(role) {
    api.logout();

    if (role) {
        const user = api.list('users').find((item) => {
            return item.role === role && item.status === 'active';
        });
        api.login(user.email, user.demoPasscode);
    }
}

after(() => {
    app.dispose();
    dom.window.close();
});

test('all 24 entry points render for the intended role without a screen error', async () => {
    const routes = {
        guest: [
            'index',
            'courses',
            'gallery',
            'login',
            'register',
            'forgot-password',
            '403',
            '404'
        ],
        student: [
            'lesson-view',
            'practice',
            'exam-taking',
            'my-progress',
            'flashcards',
            'profile',
            'settings',
            'notifications'
        ],
        teacher: [
            'lesson-editor',
            'assignment-manager',
            'grading',
            'class-stats',
            'question-bank'
        ],
        admin: [
            'admin-users',
            'admin-courses',
            'admin-dashboard'
        ]
    };

    for (const [role, pages] of Object.entries(routes)) {
        loginAs(role === 'guest' ? null : role);

        for (const page of pages) {
            document.body.dataset.page = page;
            history.replaceState(null, '', '/pages/' + page + '.html');
            await app.render();

            assert(document.querySelector('#main h1'), page);
            assert(!document.getElementById('main').textContent.includes('Chưa thể tải màn hình'), page);
            assert(document.querySelector('.nav'), page);
        }
    }
});

test('editors and grading details render, including dependent selectors', async () => {
    loginAs('teacher');

    const pendingSubmission = api.list('submissions').find((item) => {
        return item.status === 'submitted';
    });

    const cases = [
        ['lesson-editor', '?new=1'],
        ['grading', '?id=' + pendingSubmission.id]
    ];

    for (const [page, query] of cases) {
        document.body.dataset.page = page;
        history.replaceState(null, '', '/pages/' + page + '.html' + query);
        await app.render();

        assert(!document.getElementById('main').textContent.includes('Chưa thể tải màn hình'), page);
        assert(document.querySelector('form'), page);
    }
});

test('student direct access to admin screen is denied', async () => {
    loginAs('student');
    document.body.dataset.page = 'admin-users';
    await app.render();

    assert(document.getElementById('main').textContent.includes('chưa có quyền'));
});

test('registration form creates pending student and rejects mismatched passwords', async () => {
    loginAs(null);
    document.body.dataset.page = 'register';
    history.replaceState(null, '', '/pages/register.html');
    await app.render();

    const form = document.getElementById('register-form');
    const fields = {
        fullName: 'DOM user',
        studentCode: 'DOM-01',
        email: 'dom@example.com',
        password: 'student123',
        confirmPassword: 'different'
    };

    for (const [key, value] of Object.entries(fields)) {
        form.elements[key].value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => {
        setTimeout(resolve, 5);
    });

    assert(form.querySelector('.form-error').textContent);
    assert(!api.list('users').some((item) => {
        return item.email === 'dom@example.com';
    }));

    form.elements.confirmPassword.value = 'student123';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => {
        setTimeout(resolve, 5);
    });

    const createdUser = api.list('users').find((item) => {
        return item.email === 'dom@example.com';
    });
    assert.equal(createdUser.status, 'pending');
});
