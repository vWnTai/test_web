const presets = {
    x2: {
        label: 'f(x) = x²',
        f: (x) => {
            return x * x;
        },
        d: (x) => {
            return 2 * x;
        },
        exactInt: (a, b) => {
            return (b ** 3 - a ** 3) / 3;
        }
    },
    x3: {
        label: 'f(x) = x³',
        f: (x) => {
            return x ** 3;
        },
        d: (x) => {
            return 3 * x * x;
        },
        exactInt: (a, b) => {
            return (b ** 4 - a ** 4) / 4;
        }
    },
    cubic: {
        label: 'f(x) = x³ − 3x',
        f: (x) => {
            return x ** 3 - 3 * x;
        },
        d: (x) => {
            return 3 * x * x - 3;
        },
        exactInt: (a, b) => {
            return (b ** 4 / 4 - 1.5 * b * b) - (a ** 4 / 4 - 1.5 * a * a);
        }
    },
    sin: {
        label: 'f(x) = sin(x)',
        f: Math.sin,
        d: Math.cos,
        exactInt: (a, b) => {
            return -Math.cos(b) + Math.cos(a);
        }
    },
    cos: {
        label: 'f(x) = cos(x)',
        f: Math.cos,
        d: (x) => {
            return -Math.sin(x);
        },
        exactInt: (a, b) => {
            return Math.sin(b) - Math.sin(a);
        }
    },
    sinc: {
        label: 'f(x) = sin(x)/x',
        f: (x) => {
            return Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x;
        },
        d: (x) => {
            return Math.abs(x) < 1e-5
                ? 0
                : (x * Math.cos(x) - Math.sin(x)) / (x * x);
        },
        holeAt: 0
    },
    exp: {
        label: 'f(x) = eˣ',
        f: Math.exp,
        d: Math.exp,
        exactInt: (a, b) => {
            return Math.exp(b) - Math.exp(a);
        }
    },
    piecewise: {
        label: 'Hàm phân nhánh (x < 0: x²; x ≥ 0: x + 1)',
        f: (x) => {
            return x < 0 ? x * x : x + 1;
        },
        d: (x) => {
            return x < 0 ? 2 * x : 1;
        },
        jumpAt: 0
    },
    'polar-rose': {
        label: 'Hoa hồng cực r = a·sin(kθ)',
        kind: 'polar',
        r: (t, a, k) => {
            return a * Math.sin(k * t);
        }
    },
    'polar-cardioid': {
        label: 'Đường hình tim r = a(1 + cos θ)',
        kind: 'polar',
        r: (t, a) => {
            return a * (1 + Math.cos(t));
        }
    },
    'contour-saddle': {
        label: 'Mặt yên ngựa z = x² − y²',
        kind: 'contour',
        f2: (x, y) => {
            return x * x - y * y;
        },
        fx: (x) => {
            return 2 * x;
        },
        fy: (_, y) => {
            return -2 * y;
        }
    },
    'contour-paraboloid': {
        label: 'Paraboloid z = x² + y²',
        kind: 'contour',
        f2: (x, y) => {
            return x * x + y * y;
        },
        fx: (x) => {
            return 2 * x;
        },
        fy: (_, y) => {
            return 2 * y;
        }
    },
    'contour-cubic': {
        label: 'Cực trị z = x³ + y³ − 3xy',
        kind: 'contour',
        f2: (x, y) => {
            return x ** 3 + y ** 3 - 3 * x * y;
        },
        fx: (x, y) => {
            return 3 * x * x - 3 * y;
        },
        fy: (x, y) => {
            return 3 * y * y - 3 * x;
        }
    },
    'region-parabolas': {
        label: 'Miền D: y = x² và y = √x',
        kind: 'region'
    },
    'vector-vortex': {
        label: 'Trường xoáy F = (−y, x)',
        kind: 'vector',
        vf: (x, y) => {
            return [-y, x];
        },
        curl: '∂N/∂x − ∂M/∂y = 1 − (−1) = 2 ≠ 0 (Không bảo toàn)'
    },
    'vector-conservative': {
        label: 'Trường bảo toàn F = (x, y)',
        kind: 'vector',
        vf: (x, y) => {
            return [x, y];
        },
        curl: '∂N/∂x − ∂M/∂y = 0 (Bảo toàn, thế vị f = ½(x² + y²))'
    },
    'vector-green': {
        label: 'Định lý Green: F = (−(y+1), x+1)',
        kind: 'vector',
        vf: (x, y) => {
            return [-(y + 1), x + 1];
        },
        curl: '∂N/∂x − ∂M/∂y = 2 ⇒ ∮_C F·dr = 2·S(D) = 2/3',
        showRegion: true
    }
};

function normalizeMode(mode, presetKey) {
    const normalized = String(mode || '').toLowerCase();

    if (normalized.includes('polar') || presets[presetKey]?.kind === 'polar') {
        return 'polar';
    }

    if (
        normalized.includes('contour') ||
        normalized.includes('gradient') ||
        presets[presetKey]?.kind === 'contour'
    ) {
        return 'contour';
    }

    if (normalized.includes('region') || presets[presetKey]?.kind === 'region') {
        return 'region';
    }

    if (normalized.includes('vector') || presets[presetKey]?.kind === 'vector') {
        return 'vector';
    }

    if (normalized.includes('taylor')) {
        return 'taylor';
    }

    if (normalized.includes('integral') || normalized.includes('riemann')) {
        return 'integral';
    }

    if (normalized.includes('limit')) {
        return 'limit';
    }

    return 'tangent';
}

function taylorPoly(presetKey, degree, x) {
    let sum = 0;

    if (presetKey === 'sin') {
        for (let k = 0; 2 * k + 1 <= degree; k++) {
            const power = 2 * k + 1;
            let factorial = 1;

            for (let j = 2; j <= power; j++) {
                factorial *= j;
            }

            sum += ((-1) ** k) * (x ** power) / factorial;
        }

        return sum;
    }

    if (presetKey === 'cos') {
        for (let k = 0; 2 * k <= degree; k++) {
            const power = 2 * k;
            let factorial = 1;

            for (let j = 2; j <= power; j++) {
                factorial *= j;
            }

            sum += ((-1) ** k) * (x ** power) / factorial;
        }

        return sum;
    }

    let factorial = 1;

    for (let k = 0; k <= degree; k++) {
        if (k > 1) {
            factorial *= k;
        }

        sum += (x ** k) / factorial;
    }

    return sum;
}

export function graphMarkup(id = 'graph') {
    const presetOptions = Object.entries(presets)
        .map(([key, item]) => {
            return `<option value="${key}">${item.label}</option>`;
        })
        .join('');

    return `
        <div class="graph-widget" data-graph="${id}">
            <div class="graph-stage">
                <canvas
                    class="graph-canvas"
                    aria-label="Đồ thị tương tác giải tích. Kết quả bằng chữ hiển thị ngay bên dưới."
                    role="img"
                ></canvas>
                <div
                    class="graph-zoom-tools"
                    role="group"
                    aria-label="Phóng to thu nhỏ đồ thị"
                >
                    <button
                        type="button"
                        data-zoom-in
                        aria-label="Phóng to đồ thị"
                        title="Phóng to (+)"
                    >
                        +
                    </button>
                    <button
                        type="button"
                        data-zoom-out
                        aria-label="Thu nhỏ đồ thị"
                        title="Thu nhỏ (−)"
                    >
                        −
                    </button>
                </div>
                <span class="graph-zoom-hint" data-zoom-hint>
                    Click đồ thị để bật cuộn zoom
                </span>
            </div>
            <div class="graph-controls">
                <div>
                    <label>
                        Hàm / mô hình
                        <select name="preset">
                            ${presetOptions}
                        </select>
                    </label>
                </div>
                <div>
                    <label>
                        Chế độ
                        <select name="mode">
                            <option value="tangent">Đạo hàm & tiếp tuyến</option>
                            <option value="limit">Giới hạn & cát tuyến</option>
                            <option value="integral">Tổng Riemann & tích phân</option>
                            <option value="taylor">Xấp xỉ chuỗi Taylor</option>
                            <option value="polar">Đường cong tọa độ cực</option>
                            <option value="contour">Đường mức & Gradient (GT2)</option>
                            <option value="region">Miền tích phân bội hai (GT2)</option>
                            <option value="vector">Trường vectơ & Green (GT2)</option>
                        </select>
                    </label>
                </div>
                <div>
                    <label>
                        <span data-label="a">Điểm a / x₀</span>
                        <output data-output="a"></output>
                        <input type="range" name="a" min="-2.5" max="2.5" step=".05" value="1">
                    </label>
                </div>
                <div>
                    <label>
                        <span data-label="b">Δx / cận phải / y₀</span>
                        <output data-output="b"></output>
                        <input type="range" name="b" min="-2" max="3" step=".05" value="1">
                    </label>
                </div>
                <div>
                    <label>
                        <span data-label="n">Số hình / bậc N / k</span>
                        <output data-output="n"></output>
                        <input type="range" name="n" min="1" max="60" value="10">
                    </label>
                </div>
                <div>
                    <label>
                        Phóng to
                        <output data-output="zoom">100%</output>
                        <input type="range" name="zoom" min=".4" max="5" step=".05" value="1">
                    </label>
                </div>
            </div>
            <output class="graph-summary" aria-live="polite"></output>
            <small>Kéo để dịch chuyển; bấm nút + / − hoặc click vào đồ thị rồi cuộn chuột để phóng to, thu nhỏ.</small>
            <div class="actions">
                <button type="button" data-reset-graph>Đặt lại đồ thị</button>
            </div>
        </div>
    `;
}

function prepareCanvas(canvas, width, height) {
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        return null;
    }

    const dpr = globalThis.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    return ctx;
}

function drawAxes(ctx, width, height, toScreen) {
    ctx.font = '12px Segoe UI';
    ctx.lineWidth = 1;

    for (let i = -25; i <= 25; i++) {
        const [x, y] = toScreen(i, i);
        ctx.strokeStyle = '#e0e6f0';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        if (i !== 0 && x > 10 && x < width - 10) {
            ctx.fillStyle = '#5d6b82';
            const labelY = Math.min(height - 8, Math.max(15, toScreen(0, 0)[1] + 15));
            ctx.fillText(i, x + 3, labelY);
        }

        if (i !== 0 && y > 12 && y < height - 10) {
            ctx.fillStyle = '#5d6b82';
            const labelX = Math.min(width - 22, Math.max(6, toScreen(0, 0)[0] + 6));
            ctx.fillText(i, labelX, y - 3);
        }
    }

    ctx.strokeStyle = '#8d9cb5';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(...toScreen(-100, 0));
    ctx.lineTo(...toScreen(100, 0));
    ctx.moveTo(...toScreen(0, -100));
    ctx.lineTo(...toScreen(0, 100));
    ctx.stroke();

    ctx.fillStyle = '#5d6b82';
    ctx.fillText('x', width - 14, Math.min(height - 10, Math.max(15, toScreen(0, 0)[1] - 8)));
    ctx.fillText('y', Math.min(width - 14, Math.max(10, toScreen(0, 0)[0] + 8)), 15);
}

function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.min(9, Math.hypot(x2 - x1, y2 - y1) * 0.4);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - 0.45), y2 - head * Math.sin(angle - 0.45));
    ctx.lineTo(x2 - head * Math.cos(angle + 0.45), y2 - head * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
}

export function mountGraph(root, config = {}) {
    if (!root) {
        return () => {};
    }

    const canvas = root.querySelector('canvas');
    const summary = root.querySelector('.graph-summary');
    const controls = root.querySelectorAll('select, input');

    let cx = 0;
    let cy = 0;
    let drag = null;

    const byName = (name) => {
        return root.querySelector(`[name="${name}"]`);
    };

    const presetKey = presets[config.presetKey] ? config.presetKey : 'x2';
    const initMode = normalizeMode(config.mode, presetKey);

    const initial = {
        preset: presetKey,
        mode: initMode,
        a:
            config.a ??
            config.params?.a ??
            config.x0 ??
            config.params?.x0 ??
            config.xApproach ??
            config.params?.xApproach ??
            (initMode === 'integral' ? 0 : 1),
        b:
            config.b ??
            config.params?.b ??
            config.dx ??
            config.params?.dx ??
            config.y0 ??
            config.params?.y0 ??
            config.sliceY ??
            config.params?.sliceY ??
            1,
        n:
            config.n ??
            config.params?.n ??
            config.degree ??
            config.params?.degree ??
            config.k ??
            config.params?.k ??
            (initMode === 'taylor' ? 5 : initMode === 'polar' ? 2 : 10),
        zoom: config.zoom ?? 1
    };

    function syncLabels(mode) {
        const labelA = root.querySelector('[data-label="a"]');
        const labelB = root.querySelector('[data-label="b"]');
        const labelN = root.querySelector('[data-label="n"]');

        if (!labelA) {
            return;
        }

        if (mode === 'integral') {
            labelA.textContent = 'Cận trái a';
            labelB.textContent = 'Cận phải b';
            labelN.textContent = 'Số hình chữ nhật n';
        } else if (mode === 'taylor') {
            labelA.textContent = 'Điểm kiểm tra x';
            labelB.textContent = 'Độ dịch Δx';
            labelN.textContent = 'Bậc đa thức N';
        } else if (mode === 'polar') {
            labelA.textContent = 'Bán kính a';
            labelB.textContent = 'Góc đánh dấu θ';
            labelN.textContent = 'Số cánh k';
        } else if (mode === 'contour') {
            labelA.textContent = 'Hoành độ x₀';
            labelB.textContent = 'Tung độ y₀';
            labelN.textContent = 'Số đường mức';
        } else if (mode === 'region') {
            labelA.textContent = 'Đổi thứ tự (>0: dxdy, ≤0: dydx)';
            labelB.textContent = 'Vị trí lát quét';
            labelN.textContent = 'Số dải quét';
        } else if (mode === 'vector') {
            labelA.textContent = 'Tỷ lệ mũi tên';
            labelB.textContent = 'Điểm thử x₀';
            labelN.textContent = 'Mật độ lưới';
        } else {
            labelA.textContent = 'Điểm a';
            labelB.textContent = 'Độ lệch Δx';
            labelN.textContent = 'Số đoạn n';
        }
    }

    function restore() {
        for (const [key, value] of Object.entries(initial)) {
            byName(key).value = value;
        }

        cx = initMode === 'region' ? 0.5 : 0;
        cy = initMode === 'region' ? 0.5 : 0;
        draw();
    }

    function draw() {
        const selectedKey = byName('preset').value;
        let preset = presets[selectedKey] || presets.x2;
        let mode = byName('mode').value;

        if (preset.kind === 'polar') {
            mode = 'polar';
        } else if (preset.kind === 'contour') {
            mode = 'contour';
        } else if (preset.kind === 'region') {
            mode = 'region';
        } else if (preset.kind === 'vector') {
            mode = 'vector';
        } else if (['polar', 'contour', 'region', 'vector'].includes(mode)) {
            if (mode === 'polar') {
                preset = presets['polar-rose'];
            } else if (mode === 'contour') {
                preset = presets['contour-saddle'];
            } else if (mode === 'region') {
                preset = presets['region-parabolas'];
            } else if (mode === 'vector') {
                preset = presets['vector-vortex'];
            }
        }

        syncLabels(mode);

        const a = Number(byName('a').value);
        const b = Number(byName('b').value);
        const n = Number(byName('n').value);
        const zoom = Number(byName('zoom').value);

        for (const key of ['a', 'b', 'n']) {
            root.querySelector(`[data-output="${key}"]`).textContent = byName(key).value;
        }

        const zoomOutput = root.querySelector('[data-output="zoom"]');

        if (zoomOutput) {
            zoomOutput.textContent = Math.round(zoom * 100) + '%';
        }

        const zoomInBtn = root.querySelector('[data-zoom-in]');
        const zoomOutBtn = root.querySelector('[data-zoom-out]');

        if (zoomInBtn) {
            zoomInBtn.disabled = zoom >= 4.99;
        }

        if (zoomOutBtn) {
            zoomOutBtn.disabled = zoom <= 0.41;
        }

        const width = canvas.clientWidth || 640;
        const height = canvas.clientHeight || 340;
        const scale = Math.min(width / 8, height / 6.5) * zoom;

        const toScreen = (x, y) => {
            return [width / 2 + (x - cx) * scale, height / 2 - (y - cy) * scale];
        };

        if (mode === 'polar') {
            const petals = Math.max(1, Math.min(8, Math.round(n)));
            const amp = Math.max(0.4, Math.abs(a) || 2);
            const markedR = preset.r(b, amp, petals);

            summary.textContent = `${preset.label} với a = ${amp.toFixed(2)}, k = ${petals}. Tại θ = ${b.toFixed(2)} rad: r = ${markedR.toFixed(3)}.`;

            const ctx = prepareCanvas(canvas, width, height);

            if (!ctx) {
                return;
            }

            drawAxes(ctx, width, height, toScreen);

            ctx.strokeStyle = '#cbd5e1';
            ctx.setLineDash([4, 4]);

            for (let radius = 1; radius <= 3; radius++) {
                ctx.beginPath();
                ctx.arc(...toScreen(0, 0), radius * scale, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.setLineDash([]);
            ctx.strokeStyle = '#4338ca';
            ctx.lineWidth = 2.4;
            ctx.beginPath();

            for (let i = 0; i <= 720; i++) {
                const theta = (i / 720) * Math.PI * 2;
                const radius = preset.r(theta, amp, petals);
                const [px, py] = toScreen(radius * Math.cos(theta), radius * Math.sin(theta));

                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }

            ctx.stroke();

            const [mx, my] = toScreen(markedR * Math.cos(b), markedR * Math.sin(b));
            ctx.strokeStyle = '#b56813';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(...toScreen(0, 0));
            ctx.lineTo(mx, my);
            ctx.stroke();

            ctx.fillStyle = '#b42336';
            ctx.beginPath();
            ctx.arc(mx, my, 5, 0, Math.PI * 2);
            ctx.fill();
            return;
        }

        if (mode === 'contour') {
            const x0 = a;
            const y0 = b;
            const z0 = preset.f2(x0, y0);
            const gx = preset.fx(x0, y0);
            const gy = preset.fy(x0, y0);
            const magnitude = Math.hypot(gx, gy);

            summary.textContent = `${preset.label} tại (${x0.toFixed(2)}, ${y0.toFixed(2)}): z = ${z0.toFixed(3)}; ∇f = (${gx.toFixed(2)}, ${gy.toFixed(2)}), ‖∇f‖ = ${magnitude.toFixed(2)}. Tiếp diện: z = ${z0.toFixed(2)} + ${gx.toFixed(2)}(x − ${x0.toFixed(2)}) + ${gy.toFixed(2)}(y − ${y0.toFixed(2)}).`;

            const ctx = prepareCanvas(canvas, width, height);

            if (!ctx) {
                return;
            }

            const pixelStep = 6;

            for (let px = 0; px < width; px += pixelStep) {
                for (let py = 0; py < height; py += pixelStep) {
                    const x = (px - width / 2) / scale + cx;
                    const y = -(py - height / 2) / scale + cy;
                    const val = preset.f2(x, y);
                    const norm = Math.tanh(val / 3);
                    const red = norm > 0 ? Math.round(238 + 17 * norm) : Math.round(238 + 110 * norm);
                    const green = Math.round(240 - 45 * Math.abs(norm));
                    const blue = norm < 0 ? Math.round(240 - 12 * norm) : Math.round(240 - 90 * norm);

                    ctx.fillStyle = `rgb(${Math.max(40, red)}, ${Math.max(40, green)}, ${Math.max(40, blue)})`;
                    ctx.fillRect(px, py, pixelStep, pixelStep);
                }
            }

            drawAxes(ctx, width, height, toScreen);

            const levelCount = Math.max(4, Math.min(18, Math.round(n / 3) + 4));

            for (let levelIndex = -levelCount; levelIndex <= levelCount; levelIndex++) {
                const levelValue = levelIndex * 0.6;
                ctx.fillStyle = Math.abs(levelValue - z0) < 0.35 ? '#b42336' : '#31269f55';

                for (let px = 0; px < width; px += 4) {
                    for (let py = 0; py < height; py += 4) {
                        const x = (px - width / 2) / scale + cx;
                        const y = -(py - height / 2) / scale + cy;

                        if (Math.abs(preset.f2(x, y) - levelValue) < 0.08) {
                            ctx.fillRect(px, py, 2, 2);
                        }
                    }
                }
            }

            const [sx, sy] = toScreen(x0, y0);
            const arrowFactor = magnitude > 1e-4 ? Math.min(1.1, magnitude * 0.25) / magnitude : 0;
            const [tx, ty] = toScreen(x0 + gx * arrowFactor, y0 + gy * arrowFactor);

            if (magnitude > 1e-4) {
                drawArrow(ctx, sx, sy, tx, ty, '#b42336', 2.6);
            }

            ctx.fillStyle = '#4338ca';
            ctx.beginPath();
            ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
            ctx.fill();

            if (selectedKey === 'contour-cubic') {
                const criticalPoints = [
                    [0, 0, 'M₁(0,0) yên ngựa'],
                    [1, 1, 'M₂(1,1) cực tiểu']
                ];

                for (const [cxp, cyp, label] of criticalPoints) {
                    const [mx, my] = toScreen(cxp, cyp);
                    ctx.fillStyle = '#146c52';
                    ctx.beginPath();
                    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillText(label, mx + 7, my - 6);
                }
            }

            return;
        }

        if (mode === 'region') {
            const vertical = a >= 0;
            const slicePos = Math.max(0.05, Math.min(0.95, Math.abs(b) % 1 || 0.5));

            summary.textContent = vertical
                ? `Quét dọc (dx dy): 0 ≤ x ≤ 1, x² ≤ y ≤ √x. Tại x = ${slicePos.toFixed(2)}: y đi từ ${(slicePos * slicePos).toFixed(2)} đến ${Math.sqrt(slicePos).toFixed(2)}. Diện tích S(D) = 1/3 ≈ 0.3333.`
                : `Đổi thứ tự — Quét ngang (dy dx): 0 ≤ y ≤ 1, y² ≤ x ≤ √y. Tại y = ${slicePos.toFixed(2)}: x đi từ ${(slicePos * slicePos).toFixed(2)} đến ${Math.sqrt(slicePos).toFixed(2)}. Diện tích S(D) = 1/3 ≈ 0.3333.`;

            const ctx = prepareCanvas(canvas, width, height);

            if (!ctx) {
                return;
            }

            const regionScale = Math.min(width / 2.6, height / 2.2) * zoom;
            const regionPos = (x, y) => {
                return [width / 2 + (x - cx) * regionScale, height / 2 - (y - cy) * regionScale];
            };

            drawAxes(ctx, width, height, regionPos);

            ctx.fillStyle = '#4338ca28';
            ctx.beginPath();

            for (let i = 0; i <= 100; i++) {
                const x = i / 100;
                const [px, py] = regionPos(x, Math.sqrt(x));

                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }

            for (let i = 100; i >= 0; i--) {
                const x = i / 100;
                ctx.lineTo(...regionPos(x, x * x));
            }

            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#4338ca';
            ctx.lineWidth = 2.4;
            ctx.beginPath();

            for (let i = 0; i <= 120; i++) {
                const x = i / 100;
                const [px, py] = regionPos(x, x * x);

                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }

            ctx.stroke();

            ctx.strokeStyle = '#146c52';
            ctx.beginPath();

            for (let i = 0; i <= 120; i++) {
                const x = i / 100;
                const [px, py] = regionPos(x, Math.sqrt(x));

                if (i === 0) {
                    ctx.moveTo(px, py);
                } else {
                    ctx.lineTo(px, py);
                }
            }

            ctx.stroke();

            const slices = Math.max(4, Math.min(16, Math.round(n / 4) + 3));

            for (let i = 1; i < slices; i++) {
                const posVal = i / slices;

                if (vertical) {
                    drawArrow(
                        ctx,
                        ...regionPos(posVal, posVal * posVal),
                        ...regionPos(posVal, Math.sqrt(posVal)),
                        '#b5681366',
                        1.4
                    );
                } else {
                    drawArrow(
                        ctx,
                        ...regionPos(posVal * posVal, posVal),
                        ...regionPos(Math.sqrt(posVal), posVal),
                        '#b5681366',
                        1.4
                    );
                }
            }

            if (vertical) {
                drawArrow(
                    ctx,
                    ...regionPos(slicePos, slicePos * slicePos),
                    ...regionPos(slicePos, Math.sqrt(slicePos)),
                    '#b42336',
                    2.8
                );
            } else {
                drawArrow(
                    ctx,
                    ...regionPos(slicePos * slicePos, slicePos),
                    ...regionPos(Math.sqrt(slicePos), slicePos),
                    '#b42336',
                    2.8
                );
            }

            ctx.fillStyle = '#4338ca';
            ctx.fillText('y = x²', ...regionPos(1.04, 1.08));
            ctx.fillStyle = '#146c52';
            ctx.fillText('y = √x', ...regionPos(0.18, 0.72));
            return;
        }

        if (mode === 'vector') {
            const lenScale = Math.max(0.25, Math.abs(a) * 0.35 + 0.25);
            const [fx, fy] = preset.vf(b, 0.5);

            summary.textContent = `${preset.label}. ${preset.curl}. Ví dụ tại (${b.toFixed(2)}, 0.50): F = (${fx.toFixed(2)}, ${fy.toFixed(2)}).`;

            const ctx = prepareCanvas(canvas, width, height);

            if (!ctx) {
                return;
            }

            drawAxes(ctx, width, height, toScreen);

            if (preset.showRegion) {
                ctx.fillStyle = '#146c5222';
                ctx.strokeStyle = '#146c52';
                ctx.lineWidth = 2.2;
                ctx.beginPath();

                for (let i = 0; i <= 80; i++) {
                    const x = i / 80;
                    const [px, py] = toScreen(x, x * x);

                    if (i === 0) {
                        ctx.moveTo(px, py);
                    } else {
                        ctx.lineTo(px, py);
                    }
                }

                for (let i = 80; i >= 0; i--) {
                    const x = i / 80;
                    ctx.lineTo(...toScreen(x, Math.sqrt(x)));
                }

                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            const gridStep = Math.max(0.45, 1.4 - Math.min(0.85, n * 0.018));

            for (let x = -3.5; x <= 3.5; x += gridStep) {
                for (let y = -2.5; y <= 2.5; y += gridStep) {
                    const [vx, vy] = preset.vf(x, y);
                    const mag = Math.hypot(vx, vy);

                    if (mag < 1e-4) {
                        continue;
                    }

                    const drawLen = Math.min(gridStep * 0.72, Math.log1p(mag) * lenScale);
                    const [x1, y1] = toScreen(x, y);
                    const [x2, y2] = toScreen(x + (vx / mag) * drawLen, y + (vy / mag) * drawLen);
                    drawArrow(ctx, x1, y1, x2, y2, '#4338ca99', 1.6);
                }
            }

            const [sx, sy] = toScreen(b, 0.5);
            const sampleMag = Math.hypot(fx, fy) || 1;

            drawArrow(
                ctx,
                sx,
                sy,
                ...toScreen(b + (fx / sampleMag) * 0.8, 0.5 + (fy / sampleMag) * 0.8),
                '#b42336',
                2.8
            );
            return;
        }

        const dx = Math.abs(b) < 0.02 ? 0.05 : b;
        const rectCount = Math.max(1, n);
        const areaStep = (b - a) / rectCount;
        let area = 0;

        for (let i = 0; i < rectCount; i++) {
            area += preset.f(a + (i + 0.5) * areaStep) * areaStep;
        }

        if (mode === 'integral') {
            const exactText = preset.exactInt
                ? ` | Giá trị chính xác Newton–Leibniz = ${preset.exactInt(a, b).toFixed(4)} (sai số ≈ ${Math.abs(area - preset.exactInt(a, b)).toFixed(4)})`
                : '';

            summary.textContent = `Tổng Riemann trung điểm của ${preset.label} trên [${a.toFixed(2)}, ${b.toFixed(2)}] với n = ${n}: Sₙ ≈ ${area.toFixed(4)}${exactText}.`;
        } else if (mode === 'taylor') {
            const degree = Math.max(1, Math.min(11, Math.round(n)));
            const approxValue = taylorPoly(selectedKey, degree, a);
            const exactValue = preset.f(a);

            summary.textContent = `Đa thức Maclaurin bậc N = ${degree} của ${preset.label} tại x = ${a.toFixed(2)}: P_${degree}(x) ≈ ${approxValue.toFixed(4)} so với f(x) = ${exactValue.toFixed(4)} (sai số ≈ ${Math.abs(approxValue - exactValue).toFixed(4)}).`;
        } else {
            const secantSlope = (preset.f(a + dx) - preset.f(a)) / dx;

            summary.textContent = `${preset.label}: f(${a.toFixed(2)}) = ${preset.f(a).toFixed(3)}; f′(${a.toFixed(2)}) = ${preset.d(a).toFixed(3)}. Tiếp tuyến: y = ${preset.d(a).toFixed(3)}(x − ${a.toFixed(2)}) + ${preset.f(a).toFixed(3)}. Cát tuyến Δx = ${dx.toFixed(2)}: hệ số góc ≈ ${secantSlope.toFixed(3)}.`;
        }

        const ctx = prepareCanvas(canvas, width, height);

        if (!ctx) {
            return;
        }

        drawAxes(ctx, width, height, toScreen);

        function drawCurve(fn, color, dashed = false, jumpAt = null) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.2;
            ctx.setLineDash(dashed ? [7, 5] : []);
            ctx.beginPath();

            let started = false;
            let prevX = null;

            for (let px = 0; px <= width; px += 2) {
                const x = (px - width / 2) / scale + cx;

                if (jumpAt !== null && prevX !== null && prevX < jumpAt && x >= jumpAt) {
                    ctx.stroke();
                    ctx.beginPath();
                    started = false;
                }

                prevX = x;

                const y = fn(x);
                const py = toScreen(x, y)[1];

                if (!Number.isFinite(py) || Math.abs(py) > height * 10) {
                    started = false;
                    continue;
                }

                if (!started) {
                    ctx.moveTo(px, py);
                    started = true;
                } else {
                    ctx.lineTo(px, py);
                }
            }

            ctx.stroke();
            ctx.setLineDash([]);
        }

        if (mode === 'integral') {
            ctx.fillStyle = '#4338ca28';
            ctx.strokeStyle = '#4338ca77';
            ctx.lineWidth = 1;

            for (let i = 0; i < rectCount; i++) {
                const left = a + i * areaStep;
                const right = left + areaStep;
                const value = preset.f((left + right) / 2);
                const [xPos, yPos] = toScreen(left, value);
                const [rightPos, zeroPos] = toScreen(right, 0);

                ctx.fillRect(xPos, yPos, rightPos - xPos, zeroPos - yPos);
                ctx.strokeRect(xPos, yPos, rightPos - xPos, zeroPos - yPos);
            }
        }

        drawCurve(preset.f, '#4338ca', false, preset.jumpAt ?? null);

        if (preset.holeAt !== undefined) {
            const [hx, hy] = toScreen(preset.holeAt, preset.f(preset.holeAt));
            ctx.fillStyle = '#fff';
            ctx.strokeStyle = '#4338ca';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        if (preset.jumpAt !== undefined) {
            const [lx, ly] = toScreen(preset.jumpAt, 0);
            const [rx, ry] = toScreen(preset.jumpAt, 1);

            ctx.fillStyle = '#fff';
            ctx.strokeStyle = '#4338ca';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(lx, ly, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#4338ca';
            ctx.beginPath();
            ctx.arc(rx, ry, 5, 0, Math.PI * 2);
            ctx.fill();
        }

        if (mode === 'taylor') {
            const degree = Math.max(1, Math.min(11, Math.round(n)));

            drawCurve((x) => {
                return taylorPoly(selectedKey, degree, x);
            }, '#b42336', true);

            ctx.fillStyle = '#b42336';
            ctx.beginPath();
            ctx.arc(...toScreen(a, taylorPoly(selectedKey, degree, a)), 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (mode !== 'integral') {
            drawCurve((x) => {
                return preset.d(a) * (x - a) + preset.f(a);
            }, '#b56813', true);

            if (mode === 'limit') {
                const secantSlope = (preset.f(a + dx) - preset.f(a)) / dx;

                drawCurve((x) => {
                    return secantSlope * (x - a) + preset.f(a);
                }, '#146c52', true);

                ctx.fillStyle = '#146c52';
                ctx.beginPath();
                ctx.arc(...toScreen(a + dx, preset.f(a + dx)), 5, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = '#4338ca';
            ctx.beginPath();
            ctx.arc(...toScreen(a, preset.f(a)), 5.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const MIN_ZOOM = 0.4;
    const MAX_ZOOM = 5.0;
    const stage = root.querySelector('.graph-stage');
    const zoomHint = root.querySelector('[data-zoom-hint]');
    let wheelZoomActive = false;

    function setWheelZoomActive(active) {
        wheelZoomActive = active;
        stage?.classList.toggle('is-zoom-active', active);

        if (zoomHint) {
            zoomHint.textContent = active
                ? 'Đang bật cuộn zoom · Click ngoài để thoát'
                : 'Click đồ thị để bật cuộn zoom';
        }
    }

    function applyZoom(nextZoom, anchorX = null, anchorY = null) {
        const zoomInput = byName('zoom');
        const currentZoom = Number(zoomInput.value) || 1;
        const clamped = Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom)) * 100) / 100;

        if (clamped === currentZoom) {
            return;
        }

        if (anchorX !== null && anchorY !== null) {
            const width = canvas.clientWidth || 640;
            const height = canvas.clientHeight || 340;
            const activePreset = presets[byName('preset').value];
            const isRegion = byName('mode').value === 'region' || activePreset?.kind === 'region';
            const baseScale = isRegion
                ? Math.min(width / 2.6, height / 2.2)
                : Math.min(width / 8, height / 6.5);

            const oldScale = baseScale * currentZoom;
            const newScale = baseScale * clamped;
            const worldX = (anchorX - width / 2) / oldScale + cx;
            const worldY = -(anchorY - height / 2) / oldScale + cy;

            cx = worldX - (anchorX - width / 2) / newScale;
            cy = worldY + (anchorY - height / 2) / newScale;
        }

        zoomInput.value = String(clamped);
        draw();
    }

    const handleInput = () => {
        draw();
    };

    controls.forEach((element) => {
        element.addEventListener('input', handleInput);
    });

    root.querySelector('[data-reset-graph]').addEventListener('click', restore);

    root.querySelector('[data-zoom-in]')?.addEventListener('click', () => {
        setWheelZoomActive(true);
        const currentZoom = Number(byName('zoom').value) || 1;
        applyZoom(currentZoom * 1.25);
    });

    root.querySelector('[data-zoom-out]')?.addEventListener('click', () => {
        setWheelZoomActive(true);
        const currentZoom = Number(byName('zoom').value) || 1;
        applyZoom(currentZoom / 1.25);
    });

    canvas.addEventListener(
        'wheel',
        (event) => {
            if (!wheelZoomActive) {
                return;
            }

            event.preventDefault();

            const rect = canvas.getBoundingClientRect();
            const mouseX = event.clientX - rect.left;
            const mouseY = event.clientY - rect.top;
            const currentZoom = Number(byName('zoom').value) || 1;
            const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;

            applyZoom(currentZoom * factor, mouseX, mouseY);
        },
        { passive: false }
    );

    canvas.addEventListener('pointerdown', (event) => {
        setWheelZoomActive(true);
        drag = {
            x: event.clientX,
            y: event.clientY,
            cx,
            cy
        };
        canvas.setPointerCapture?.(event.pointerId);
    });

    canvas.addEventListener('click', () => {
        setWheelZoomActive(true);
    });

    const handleOutsidePointerDown = (event) => {
        if (wheelZoomActive && stage && !stage.contains(event.target)) {
            setWheelZoomActive(false);
        }
    };

    const handleKeyDown = (event) => {
        if (wheelZoomActive && event.key === 'Escape') {
            setWheelZoomActive(false);
        }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    canvas.addEventListener('pointermove', (event) => {
        if (!drag) {
            return;
        }

        const scale =
            Math.min((canvas.clientWidth || 640) / 8, (canvas.clientHeight || 340) / 6.5) *
            Number(byName('zoom').value);

        cx = drag.cx - (event.clientX - drag.x) / scale;
        cy = drag.cy + (event.clientY - drag.y) / scale;
        draw();
    });

    canvas.addEventListener('pointerup', () => {
        drag = null;
    });

    canvas.addEventListener('pointercancel', () => {
        drag = null;
    });

    const resizeObserver = typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(draw);

    resizeObserver?.observe(canvas);
    restore();

    return () => {
        resizeObserver?.disconnect();
        document.removeEventListener('pointerdown', handleOutsidePointerDown);
        document.removeEventListener('keydown', handleKeyDown);
    };
}
