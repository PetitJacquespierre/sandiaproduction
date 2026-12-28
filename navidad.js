/* ==========================================================================
   MODO FIN DE AÑO 2027 - SANDÍA PRODUCTION
   Pirotecnia sutil en canvas (dorado, rojo sandía y blanco) + estallido extra
   al tocar la pantalla o agitar el teléfono + chapita 2027 en el logo.
   ========================================================================== */
(function initSandiaFinDeAno() {
    if (window.__sandiaFinDeAnoInitialized) return;
    window.__sandiaFinDeAnoInitialized = true;

    const COLORS = ['#fbbf24', '#fde68a', '#e62035', '#ffffff'];
    const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function injectNewYearBadge() {
        document.querySelectorAll('.navidad-santa-hat').forEach(el => el.remove());

        const logoLinks = document.querySelectorAll('.navbar-sandia .logo-wrapper a');
        logoLinks.forEach(link => {
            if (link.querySelector('.findeano-badge-2027')) return;
            const badge = document.createElement('span');
            badge.className = 'findeano-badge-2027';
            badge.setAttribute('aria-hidden', 'true');
            badge.innerHTML = '<span class="sparkle">✦</span><span>2027</span>';
            link.appendChild(badge);
        });
    }

    function initFireworks() {
        if (REDUCED_MOTION) return;

        let canvas = document.getElementById('findeano-fireworks-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'findeano-fireworks-canvas';
            canvas.setAttribute('aria-hidden', 'true');
            document.body.appendChild(canvas);
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0;
        let h = 0;
        let dpr = 1;
        let rafId = null;
        let isPaused = false;

        const rockets = [];
        const sparks = [];
        const embers = [];

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function createEmbers() {
            embers.length = 0;
            const count = w < 640 ? 10 : 16;
            for (let i = 0; i < count; i++) {
                embers.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    r: 0.9 + Math.random() * 1.4,
                    vy: -(0.12 + Math.random() * 0.25),
                    vx: (Math.random() - 0.5) * 0.18,
                    alpha: 0.15 + Math.random() * 0.28,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        function explodeAt(x, y, countOverride, isBigBurst) {
            const count = countOverride || (w < 640 ? 24 : 32);
            const primaryColor = COLORS[Math.floor(Math.random() * COLORS.length)];
            const secondaryColor = COLORS[Math.floor(Math.random() * COLORS.length)];
            const maxSpeed = isBigBurst ? 4.4 : 3.1;
            const baseSpeed = isBigBurst ? 1.7 : 1.4;
            const baseRadius = isBigBurst ? 1.45 : 1.1;

            if (isBigBurst) {
                sparks.push({
                    x,
                    y,
                    vx: 0,
                    vy: 0,
                    r: w < 640 ? 14 : 18,
                    color: primaryColor,
                    alpha: 0.45,
                    decay: 0.06,
                    gravity: 0
                });
            }

            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
                const speed = baseSpeed + Math.random() * maxSpeed;
                sparks.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    r: baseRadius + Math.random() * (isBigBurst ? 1.9 : 1.5),
                    color: i % 3 === 0 ? secondaryColor : primaryColor,
                    alpha: isBigBurst ? 0.96 : 0.82,
                    decay: isBigBurst ? (0.01 + Math.random() * 0.009) : (0.013 + Math.random() * 0.012),
                    gravity: 0.042
                });
            }
        }

        function launchRocket(targetX, targetY) {
            const sx = targetX !== undefined ? targetX + (Math.random() - 0.5) * 40 : w * (0.12 + Math.random() * 0.76);
            const sy = h + 10;
            const tx = targetX !== undefined ? targetX : sx + (Math.random() - 0.5) * 90;
            const ty = targetY !== undefined ? targetY : h * (0.14 + Math.random() * 0.28);

            const dx = tx - sx;
            const dy = ty - sy;
            const steps = 32 + Math.floor(Math.random() * 16);

            rockets.push({
                x: sx,
                y: sy,
                vx: dx / steps,
                vy: dy / steps,
                stepsLeft: steps,
                color: COLORS[Math.floor(Math.random() * COLORS.length)]
            });
        }

        function triggerBurstSalvo(x, y) {
            if (x !== undefined && y !== undefined) {
                explodeAt(x, y, w < 640 ? 28 : 36, true);
                return;
            }
            // Salva festiva distribuida por toda la pantalla al agitar o activar sensor
            const zones = [
                [0.24, 0.20],
                [0.76, 0.22],
                [0.50, 0.34],
                [0.22, 0.52],
                [0.78, 0.50],
                [0.52, 0.16]
            ];
            const bursts = w < 640 ? 5 : 6;
            for (let i = 0; i < bursts; i++) {
                const [zx, zy] = zones[i % zones.length];
                setTimeout(() => {
                    explodeAt(
                        w * (zx + (Math.random() - 0.5) * 0.1),
                        h * (zy + (Math.random() - 0.5) * 0.08),
                        w < 640 ? 36 : 44,
                        true
                    );
                }, i * 140);
            }
        }

        let nextAutoAt = performance.now() + 900;

        function tick(now) {
            if (isPaused) {
                rafId = null;
                return;
            }

            ctx.clearRect(0, 0, w, h);

            if (now >= nextAutoAt) {
                launchRocket();
                nextAutoAt = now + (2800 + Math.random() * 2200);
            }

            // Chispas ambientales suaves
            for (let i = 0; i < embers.length; i++) {
                const e = embers[i];
                e.x += e.vx;
                e.y += e.vy;
                e.phase += 0.03;
                if (e.y < -10) e.y = h + 10;
                if (e.x < -10) e.x = w + 10;
                if (e.x > w + 10) e.x = -10;

                const twinkle = e.alpha * (0.65 + 0.35 * Math.sin(e.phase));
                ctx.globalAlpha = twinkle;
                ctx.fillStyle = '#fde68a';
                ctx.beginPath();
                ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Cohetes subiendo
            for (let i = rockets.length - 1; i >= 0; i--) {
                const r = rockets[i];
                r.x += r.vx;
                r.y += r.vy;
                r.stepsLeft -= 1;

                ctx.globalAlpha = 0.75;
                ctx.fillStyle = r.color;
                ctx.beginPath();
                ctx.arc(r.x, r.y, 1.8, 0, Math.PI * 2);
                ctx.fill();

                if (r.stepsLeft <= 0) {
                    explodeAt(r.x, r.y);
                    rockets.splice(i, 1);
                }
            }

            // Chispas de estallidos
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.vx *= 0.982;
                s.vy = s.vy * 0.982 + s.gravity;
                s.x += s.vx;
                s.y += s.vy;
                s.alpha -= s.decay;

                if (s.alpha <= 0.02) {
                    sparks.splice(i, 1);
                    continue;
                }

                ctx.globalAlpha = s.alpha * 0.78;
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = 1;
            rafId = requestAnimationFrame(tick);
        }

        // Estallido extra al tocar/hacer clic en zonas libres (sin interferir en botones o formularios)
        document.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            const target = e.target;
            if (target && target.closest && target.closest('a, button, input, select, textarea, label, form, .xmas-card, .ua-card')) {
                return;
            }
            triggerBurstSalvo(e.clientX, e.clientY);
        }, { passive: true });

        // Estallido extra al agitar el teléfono
        let lastShakeAt = 0;
        let lastGrav = { x: null, y: null, z: null };
        function attachMotion() {
            window.addEventListener('devicemotion', (e) => {
                const now = Date.now();
                if (now - lastShakeAt < 800) return;

                const acc = e.acceleration;
                const accG = e.accelerationIncludingGravity;
                let shook = false;

                if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
                    const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
                    if (mag > 4.6) shook = true;
                }
                if (!shook && accG && accG.x !== null) {
                    if (lastGrav.x !== null) {
                        const delta = Math.abs(accG.x - lastGrav.x) + Math.abs((accG.y || 0) - lastGrav.y) + Math.abs((accG.z || 0) - lastGrav.z);
                        if (delta > 5.2) shook = true;
                    }
                    lastGrav = { x: accG.x || 0, y: accG.y || 0, z: accG.z || 0 };
                }

                if (shook) {
                    lastShakeAt = now;
                    triggerBurstSalvo();
                }
            }, { passive: true });
        }

        // Soporte iOS 13+ para permiso de movimiento si el usuario quiere activarlo
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
            const sensorBtn = document.createElement('button');
            sensorBtn.id = 'findeano-sensor-btn';
            sensorBtn.type = 'button';
            sensorBtn.textContent = '✨ Activar pirotecnia al agitar';
            sensorBtn.addEventListener('click', async () => {
                try {
                    const res = await DeviceMotionEvent.requestPermission();
                    if (res === 'granted') {
                        attachMotion();
                        triggerBurstSalvo();
                        sensorBtn.remove();
                    }
                } catch (_) {
                    sensorBtn.remove();
                }
            });
            document.body.appendChild(sensorBtn);
        } else {
            attachMotion();
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                isPaused = true;
                if (rafId) cancelAnimationFrame(rafId);
                rafId = null;
            } else {
                isPaused = false;
                if (!rafId) rafId = requestAnimationFrame(tick);
            }
        });

        window.addEventListener('resize', () => {
            resize();
            createEmbers();
        }, { passive: true });

        resize();
        createEmbers();
        rafId = requestAnimationFrame(tick);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            injectNewYearBadge();
            initFireworks();
        });
    } else {
        injectNewYearBadge();
        initFireworks();
    }
})();
