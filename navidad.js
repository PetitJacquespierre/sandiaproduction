// ==========================================================================
// MODO NAVIDAD - SANDÍA PRODUCTION (BY GROW STUDIO)
// Nieve interactiva con acumulación física + giroscopio móvil + gorro SVG
// ==========================================================================
(function initSandiaNavidad() {
    if (document.getElementById('navidad-snow-canvas')) return;

    // 1. Inyectar gorrito de Santa SVG sobre el logo del navbar
    function injectSantaHat() {
        const logoLink = document.querySelector('.navbar-sandia .logo-wrapper a');
        if (!logoLink || logoLink.querySelector('.navidad-santa-hat')) return;

        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'navidad-santa-hat');
        svg.setAttribute('viewBox', '0 0 64 56');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = `
            <defs>
                <linearGradient id="santaHatRed" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ff3b52"/>
                    <stop offset="55%" stop-color="#e62035"/>
                    <stop offset="100%" stop-color="#960c1b"/>
                </linearGradient>
                <linearGradient id="santaHatFur" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="100%" stop-color="#e4ebf5"/>
                </linearGradient>
            </defs>
            <!-- Cuerpo principal del gorro -->
            <path d="M12 38 C14 18, 28 7, 46 11 C53 13, 57 20, 55 28 C48 25, 43 22, 41 18 C38 25, 42 32, 46 38 Z" fill="url(#santaHatRed)"/>
            <!-- Sombra sutil del pliegue -->
            <path d="M35 16 C40 16, 46 21, 51 26 C46 24, 41 21, 35 16 Z" fill="rgba(0,0,0,0.2)"/>
            <!-- Borde de peluche blanco -->
            <rect x="6" y="34" width="44" height="12" rx="6" fill="url(#santaHatFur)"/>
            <!-- Pompón blanco -->
            <circle cx="55" cy="29" r="6.5" fill="url(#santaHatFur)"/>
        `;
        logoLink.appendChild(svg);
    }

    injectSantaHat();

    // Respetar preferencia de movimiento reducido
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // 2. Crear Canvas de nieve
    const canvas = document.createElement('canvas');
    canvas.id = 'navidad-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const BIN_W = 4;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let numBins = Math.max(1, Math.ceil(width / BIN_W));
    let pile = new Float32Array(numBins);

    function getMaxPileHeight() {
        return width < 768 ? 32 : 38;
    }

    function seedInitialDusting(arr) {
        for (let i = 0; i < arr.length; i++) {
            arr[i] = 3.5 + Math.sin(i * 0.14) * 1.4 + Math.cos(i * 0.05) * 0.8;
        }
    }

    function resizeCanvas(isInitial) {
        const prevBins = pile;
        const prevLen = prevBins.length;

        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        numBins = Math.max(1, Math.ceil(width / BIN_W));
        const nextPile = new Float32Array(numBins);

        if (isInitial || prevLen <= 1) {
            seedInitialDusting(nextPile);
        } else {
            for (let i = 0; i < numBins; i++) {
                const srcIdx = Math.min(prevLen - 1, Math.floor((i / numBins) * prevLen));
                nextPile[i] = prevBins[srcIdx];
            }
        }
        pile = nextPile;
    }

    resizeCanvas(true);
    window.addEventListener('resize', () => resizeCanvas(false), { passive: true });

    // 3. Copos de nieve
    const targetFlakeCount = width < 768 ? 65 : 95;
    const flakes = [];

    function createFlake(startTop) {
        const radius = 1.2 + Math.random() * 2.8;
        return {
            x: Math.random() * width,
            y: startTop ? -Math.random() * 40 : Math.random() * height,
            r: radius,
            vy: 0.65 + (radius * 0.35) + Math.random() * 0.55,
            vx: 0,
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: 0.015 + Math.random() * 0.025,
            swayAmp: 0.25 + Math.random() * 0.55,
            alpha: 0.45 + Math.random() * 0.5,
            kicked: false
        };
    }

    for (let i = 0; i < targetFlakeCount; i++) {
        flakes.push(createFlake(false));
    }

    // 4. Sensores de movimiento (Giroscopio + Acelerómetro + Mouse fallback)
    let rawTiltX = 0;
    let tiltX = 0;
    let prevTiltX = 0;
    let mouseWindX = 0;
    let lastMouseX = null;
    let lastShakeAt = 0;

    function handleOrientation(e) {
        if (typeof e.gamma !== 'number' || Number.isNaN(e.gamma)) return;
        const clamped = Math.max(-45, Math.min(45, e.gamma));
        rawTiltX = clamped / 45;
    }

    function kickSnowBurst(intensity) {
        const count = Math.min(28, Math.floor(10 + intensity * 12));
        let spawned = 0;
        for (let i = 0; i < flakes.length && spawned < count; i++) {
            if (!flakes[i].kicked && Math.random() < 0.45) {
                const col = Math.floor(Math.random() * numBins);
                const baseH = pile[col] || 4;
                flakes[i].x = col * BIN_W;
                flakes[i].y = height - baseH - 2;
                flakes[i].vy = -(2.2 + Math.random() * 2.6 * intensity);
                flakes[i].vx = tiltX * 2.4 + (Math.random() - 0.5) * 2.2;
                flakes[i].kicked = true;
                spawned++;
            }
        }
    }

    function handleMotion(e) {
        const acc = e.accelerationIncludingGravity || e.acceleration;
        if (!acc) return;
        const x = acc.x || 0;
        const y = acc.y || 0;
        const z = acc.z || 0;
        const mag = Math.sqrt(x * x + y * y + z * z);
        const now = performance.now();

        if (mag > 19 && now - lastShakeAt > 750) {
            lastShakeAt = now;
            for (let i = 0; i < numBins; i++) {
                pile[i] = Math.max(2, pile[i] * 0.7);
            }
            kickSnowBurst(1.3);
        }
    }

    function attachSensorListeners() {
        window.addEventListener('deviceorientation', handleOrientation, { passive: true });
        window.addEventListener('devicemotion', handleMotion, { passive: true });
    }

    // Soporte iOS 13+ (requiere gesto del usuario para giroscopio) + botón manual de limpieza
    const needsIOSPermission =
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function';
    let iosSensorsRequested = false;

    if (!needsIOSPermission) {
        attachSensorListeners();
    }

    const plowBtn = document.createElement('button');
    plowBtn.id = 'navidad-plow-btn';
    plowBtn.type = 'button';
    plowBtn.textContent = '🧹 Limpiar nieve';
    plowBtn.setAttribute('aria-label', 'Mandar a la mascota a limpiar la nieve');
    document.body.appendChild(plowBtn);

    plowBtn.addEventListener('click', async () => {
        if (needsIOSPermission && !iosSensorsRequested) {
            iosSensorsRequested = true;
            try {
                const orientPerm = await DeviceOrientationEvent.requestPermission();
                if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
                    await DeviceMotionEvent.requestPermission().catch(() => {});
                }
                if (orientPerm === 'granted') {
                    attachSensorListeners();
                }
            } catch (_) {
                // Silencioso si el usuario cancela
            }
        }
        startPlow();
    });

    // Fallback suave en escritorio con el mouse
    window.addEventListener('mousemove', (e) => {
        if (lastMouseX !== null) {
            const dx = e.clientX - lastMouseX;
            mouseWindX = Math.max(-1.6, Math.min(1.6, dx * 0.04));
        }
        lastMouseX = e.clientX;
    }, { passive: true });

    // 5. Física de acumulación y deslizamiento de la nieve
    function updateSnowPile() {
        const maxH = getMaxPileHeight();

        // Suavizado por ángulo de reposo (evita picos artificiales)
        const maxDiff = 1.6;
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < numBins - 1; i++) {
                const diff = pile[i] - pile[i + 1];
                if (diff > maxDiff) {
                    const transfer = (diff - maxDiff) * 0.35;
                    pile[i] -= transfer;
                    pile[i + 1] += transfer;
                } else if (diff < -maxDiff) {
                    const transfer = (-diff - maxDiff) * 0.35;
                    pile[i + 1] -= transfer;
                    pile[i] += transfer;
                }
            }
        }

        // Flujo direccional por gravedad al inclinar el teléfono
        if (Math.abs(tiltX) > 0.08) {
            const flowRate = Math.min(0.42, Math.abs(tiltX) * 0.36);
            if (tiltX > 0) {
                // Inclina a la derecha -> nieve desliza de izquierda a derecha
                for (let i = numBins - 2; i >= 0; i--) {
                    const movable = Math.max(0, pile[i] - 1.5);
                    if (movable > 0 && pile[i + 1] < maxH) {
                        const amount = Math.min(movable * flowRate, maxH - pile[i + 1]);
                        pile[i] -= amount;
                        pile[i + 1] += amount;
                    }
                }
            } else {
                // Inclina a la izquierda -> nieve desliza de derecha a izquierda
                for (let i = 1; i < numBins; i++) {
                    const movable = Math.max(0, pile[i] - 1.5);
                    if (movable > 0 && pile[i - 1] < maxH) {
                        const amount = Math.min(movable * flowRate, maxH - pile[i - 1]);
                        pile[i] -= amount;
                        pile[i - 1] += amount;
                    }
                }
            }
        }

        // Clamp final de seguridad
        for (let i = 0; i < numBins; i++) {
            if (pile[i] > maxH) pile[i] = maxH;
            if (pile[i] < 0) pile[i] = 0;
        }
    }

    function depositSnow(x, r) {
        const maxH = getMaxPileHeight();
        const col = Math.max(0, Math.min(numBins - 1, Math.floor(x / BIN_W)));
        const amount = 0.14 + r * 0.09;

        pile[col] = Math.min(maxH, pile[col] + amount);
        if (col > 0) pile[col - 1] = Math.min(maxH, pile[col - 1] + amount * 0.55);
        if (col < numBins - 1) pile[col + 1] = Math.min(maxH, pile[col + 1] + amount * 0.55);
    }

    // 5b. Mascota RunFree Quitanieves (limpia el banco cuando sube demasiado)
    const plowImg = new Image();
    plowImg.src = 'img/runfreenavidad.png';

    const initAt = performance.now();
    const plow = {
        active: false,
        x: -140,
        phase: 0,
        size: 108,
        speed: 3.4,
        lastSweepAt: 0,
        hasSweptOnce: false
    };

    const spray = [];

    function startPlow() {
        if (plow.active) return;
        if (!plowImg.complete || plowImg.naturalWidth === 0) return;

        plow.size = width < 768 ? 88 : 114;
        plow.speed = width < 768 ? 2.6 : 3.4;
        plow.x = -plow.size;
        plow.phase = 0;
        plow.active = true;
        plow.hasSweptOnce = true;

        plowBtn.classList.add('is-sweeping');
        plowBtn.textContent = '🧹 Limpiando...';
    }

    window.triggerSandiaPlow = startPlow;

    function maybeTriggerPlow() {
        if (plow.active) return;
        if (!plowImg.complete || plowImg.naturalWidth === 0) return;

        const now = performance.now();

        // Primera pasada a los ~18s para que todo visitante la vea rápido
        if (!plow.hasSweptOnce && now - initAt >= 18000) {
            startPlow();
            return;
        }

        // Pasada automática cada ~55s (aprox. 1 minuto)
        if (plow.hasSweptOnce && now - plow.lastSweepAt >= 55000) {
            startPlow();
            return;
        }

        // Respaldo si se acumula mucha nieve antes del minuto
        if (now - plow.lastSweepAt >= 15000) {
            let sum = 0;
            for (let i = 0; i < numBins; i++) sum += pile[i];
            const avg = sum / numBins;
            const threshold = width < 768 ? 15 : 18;
            if (avg >= threshold) {
                startPlow();
            }
        }
    }

    function updateAndDrawPlow() {
        if (!plow.active) return;

        plow.x += plow.speed;
        plow.phase += 1;

        const shovelX = plow.x + plow.size * 0.84;
        const startCol = Math.max(0, Math.floor((shovelX - 18) / BIN_W));
        const endCol = Math.min(numBins - 1, Math.ceil((shovelX + 6) / BIN_W));

        for (let c = startCol; c <= endCol; c++) {
            const clearedH = pile[c];
            if (clearedH > 3.0 && spray.length < 70 && Math.random() < 0.65) {
                spray.push({
                    x: shovelX + (Math.random() - 0.5) * 8,
                    y: height - clearedH,
                    vx: 1.6 + Math.random() * 2.6,
                    vy: -(1.8 + Math.random() * 2.4),
                    r: 1.5 + Math.random() * 2.0,
                    alpha: 0.9
                });
            }
            pile[c] = Math.min(pile[c], 1.5);
        }

        const bobY = Math.abs(Math.sin(plow.phase * 0.22)) * -5;
        const tiltAngle = Math.sin(plow.phase * 0.22) * 0.055 + 0.04;
        const drawX = plow.x + plow.size * 0.5;
        const drawY = height - plow.size * 0.5 + 6 + bobY;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(tiltAngle);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 10;
        ctx.drawImage(plowImg, -plow.size * 0.5, -plow.size * 0.5, plow.size, plow.size);
        ctx.restore();

        if (plow.x > width + plow.size * 0.4) {
            plow.active = false;
            plow.lastSweepAt = performance.now();
            plowBtn.classList.remove('is-sweeping');
            plowBtn.textContent = '🧹 Limpiar nieve';
        }
    }

    function updateAndDrawSpray() {
        for (let i = spray.length - 1; i >= 0; i--) {
            const p = spray[i];
            p.vy += 0.14;
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= 0.025;

            if (p.alpha <= 0 || p.y > height + 10) {
                spray.splice(i, 1);
                continue;
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
            ctx.fill();
        }
    }

    function drawSnowbank() {
        if (numBins < 2) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height - pile[0]);

        for (let i = 0; i < numBins - 1; i++) {
            const x0 = i * BIN_W;
            const y0 = height - pile[i];
            const x1 = (i + 1) * BIN_W;
            const y1 = height - pile[i + 1];
            const cx = (x0 + x1) * 0.5;
            const cy = (y0 + y1) * 0.5;
            ctx.quadraticCurveTo(x0, y0, cx, cy);
        }

        const lastX = width;
        const lastY = height - pile[numBins - 1];
        ctx.lineTo(lastX, lastY);
        ctx.lineTo(width, height);
        ctx.closePath();

        const maxH = getMaxPileHeight();
        const grad = ctx.createLinearGradient(0, height - maxH, 0, height);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        grad.addColorStop(1, 'rgba(208, 232, 255, 0.88)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Brillo especular superior sutil en la cresta de nieve
        ctx.beginPath();
        ctx.moveTo(0, height - pile[0]);
        for (let i = 0; i < numBins - 1; i++) {
            const x0 = i * BIN_W;
            const y0 = height - pile[i];
            const x1 = (i + 1) * BIN_W;
            const y1 = height - pile[i + 1];
            const cx = (x0 + x1) * 0.5;
            const cy = (y0 + y1) * 0.5;
            ctx.quadraticCurveTo(x0, y0, cx, cy);
        }
        ctx.lineTo(lastX, lastY);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
    }

    // 6. Bucle principal de animación
    let rafId = null;

    function frame() {
        if (document.hidden) {
            rafId = null;
            return;
        }

        ctx.clearRect(0, 0, width, height);

        // Suavizado del giroscopio y decaimiento del viento de mouse
        prevTiltX = tiltX;
        tiltX += (rawTiltX - tiltX) * 0.14;
        mouseWindX *= 0.92;

        // Si el usuario inclina rápido el teléfono, levanta algunos copos de la base
        if (Math.abs(tiltX - prevTiltX) > 0.12) {
            kickSnowBurst(0.65);
        }

        const wind = tiltX * 2.1 + mouseWindX;

        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.swayPhase += f.swaySpeed;

            if (f.kicked) {
                f.vy += 0.08; // gravedad al caer tras levantarse
                f.x += f.vx + Math.sin(f.swayPhase) * f.swayAmp;
                f.y += f.vy;
                if (f.vy > 0.8) f.kicked = false;
            } else {
                f.x += wind * (0.45 + f.r * 0.15) + Math.sin(f.swayPhase) * f.swayAmp;
                f.y += f.vy;
            }

            // Envolver horizontalmente
            if (f.x < -10) f.x = width + 10;
            if (f.x > width + 10) f.x = -10;

            const col = Math.max(0, Math.min(numBins - 1, Math.floor(f.x / BIN_W)));
            const groundY = height - pile[col];

            if (!f.kicked && f.y >= groundY) {
                depositSnow(f.x, f.r);
                f.x = Math.random() * width;
                f.y = -8 - Math.random() * 20;
                f.vy = 0.65 + (f.r * 0.35) + Math.random() * 0.55;
            } else {
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
                if (f.r > 2.6) {
                    ctx.shadowColor = 'rgba(215, 240, 255, 0.7)';
                    ctx.shadowBlur = 4;
                } else {
                    ctx.shadowBlur = 0;
                }
                ctx.fill();
            }
        }

        ctx.shadowBlur = 0;
        maybeTriggerPlow();
        updateSnowPile();
        drawSnowbank();
        updateAndDrawPlow();
        updateAndDrawSpray();

        rafId = requestAnimationFrame(frame);
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && rafId === null) {
            rafId = requestAnimationFrame(frame);
        }
    });

    rafId = requestAnimationFrame(frame);
})();
