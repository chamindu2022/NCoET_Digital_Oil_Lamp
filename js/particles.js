/* =========================================================================
   Golden particle field – multi-depth pre-rendered sprite <canvas>
   Pauses automatically when hidden, offscreen, or disabled; honours reduced motion.
   ========================================================================= */
(function (NS) {
    'use strict';

    const MODES = {
        normal:    { density: 0.000038, max: 72,  speed: 0.36, glow: 0.58 },
        celebrate: { density: 0.000118, max: 180, speed: 0.64, glow: 0.94 }
    };

    let canvas, ctx, dpr = 1, width = 0, height = 0;
    let particles = [];
    let enabled = true;
    let canvasVisible = true;
    let mode = 'normal';
    let litRatio = 0;
    let rafId = 0;
    let lastTime = 0;
    let lightTheme = false;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    function rand(a, b) { return a + Math.random() * (b - a); }

    /* Pre-rendered 64x64 glow sprites (zero per-frame gradient allocations) */
    const sprites = { pale: null, deep: null, spark: null };
    function makeSprite(core, mid, outer) {
        const s = document.createElement('canvas');
        s.width = s.height = 64;
        const c = s.getContext('2d');
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, core);
        g.addColorStop(0.24, mid);
        g.addColorStop(0.58, outer);
        g.addColorStop(1, 'rgba(233,173,56,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
        return s;
    }

    function buildSprites() {
        if (lightTheme) {
            sprites.pale  = makeSprite('rgba(218,154,32,1)', 'rgba(202,132,20,.48)', 'rgba(190,120,16,.12)');
            sprites.deep  = makeSprite('rgba(188,112,14,1)', 'rgba(170,96,10,.46)',  'rgba(155,84,8,.11)');
            sprites.spark = makeSprite('rgba(245,185,48,1)', 'rgba(218,142,20,.58)', 'rgba(195,118,14,.14)');
        } else {
            sprites.pale  = makeSprite('rgba(255,244,204,1)', 'rgba(255,204,96,.5)',  'rgba(233,173,56,.12)');
            sprites.deep  = makeSprite('rgba(255,216,132,1)', 'rgba(236,154,42,.5)',  'rgba(204,116,20,.12)');
            sprites.spark = makeSprite('rgba(255,255,242,1)', 'rgba(255,216,112,.68)','rgba(233,158,38,.16)');
        }
    }

    function spawn(atBottom) {
        const cfg = MODES[mode];
        const roll = Math.random();
        // 3 depth tiers: 0 = distant dust (45%), 1 = mid embers (38%), 2 = foreground sparks (17%)
        const tier = roll < 0.45 ? 0 : (roll < 0.83 ? 1 : 2);
        const rMin = tier === 0 ? 0.45 : (tier === 1 ? 1.05 : 1.9);
        const rMax = tier === 0 ? 0.95 : (tier === 1 ? 1.85 : (mode === 'celebrate' ? 3.0 : 2.55));
        const speedMul = tier === 0 ? 0.58 : (tier === 1 ? 1.0 : 1.48);
        const maxLife = rand(7, 16) / speedMul;

        return {
            tier,
            x: rand(0, Math.max(1, width)),
            y: atBottom ? height + rand(4, 48) : rand(0, Math.max(1, height)),
            r: rand(rMin, rMax),
            vy: -rand(11, 34) * cfg.speed * speedMul,
            vx: rand(-7, 7) * speedMul,
            amp1: rand(6, 18) * (0.65 + tier * 0.25),
            amp2: rand(2, 8),
            sway1: rand(0.35, 1.15),
            sway2: rand(1.1, 2.3),
            phase1: rand(0, Math.PI * 2),
            phase2: rand(0, Math.PI * 2),
            alpha: tier === 0 ? rand(0.2, 0.55) : (tier === 1 ? rand(0.38, 0.82) : rand(0.62, 0.98)),
            twinkle: rand(0.9, 2.8),
            life: atBottom ? 0 : rand(0, maxLife * 0.85),
            maxLife,
            spriteKey: tier === 2 ? 'spark' : (Math.random() > 0.48 ? 'pale' : 'deep')
        };
    }

    function targetCount() {
        const cfg = MODES[mode];
        const count = Math.round(width * height * cfg.density);
        return Math.min(cfg.max, Math.max(16, count));
    }

    function resize() {
        if (!canvas) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        adjustPopulation();
    }

    function adjustPopulation() {
        const target = targetCount();
        while (particles.length < target) particles.push(spawn(false));
        if (particles.length > target) particles.length = target;
    }

    function envelope(t) {
        if (t < 0.14) return t / 0.14;
        if (t > 0.8) return Math.max(0, (1 - t) / 0.2);
        return 1;
    }

    function frame(time) {
        rafId = 0;
        if (!running()) { ctx && ctx.clearRect(0, 0, width, height); return; }
        const dt = Math.min(0.05, (time - (lastTime || time)) / 1000);
        lastTime = time;
        const cfg = MODES[mode];
        const thermalBoost = 1 + litRatio * 0.32;
        const glowBoost = cfg.glow * (0.92 + litRatio * 0.22);

        ctx.clearRect(0, 0, width, height);
        ctx.globalCompositeOperation = lightTheme ? 'source-over' : 'lighter';

        const sec = time * 0.001;
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.life += dt;
            p.phase1 += dt * p.sway1;
            p.phase2 += dt * p.sway2;

            // dual-harmonic lateral air-current drift + thermal buoyancy
            const driftX = p.vx + Math.sin(p.phase1) * p.amp1 + Math.cos(p.phase2) * p.amp2;
            p.x += driftX * dt;
            p.y += p.vy * thermalBoost * dt;

            if (p.life >= p.maxLife || p.y < -28 || p.x < -28 || p.x > width + 28) {
                particles[i] = spawn(true);
                continue;
            }

            const env = envelope(p.life / p.maxLife);
            const tw = 0.64 + 0.36 * Math.sin(sec * p.twinkle + p.phase1);
            const glowR = p.r * 4.1;
            const alpha = p.alpha * env * tw * glowBoost;
            if (alpha <= 0.01) continue;

            ctx.globalAlpha = alpha > 1 ? 1 : alpha;
            ctx.drawImage(sprites[p.spriteKey], p.x - glowR, p.y - glowR, glowR * 2, glowR * 2);
        }
        ctx.globalAlpha = 1;
        schedule();
    }

    function running() {
        return enabled && canvas && canvasVisible && !document.hidden && !(reduceMotion && reduceMotion.matches);
    }

    function schedule() {
        if (!rafId && running()) rafId = requestAnimationFrame(frame);
    }

    function init(el) {
        canvas = el;
        if (!canvas || !canvas.getContext) return;
        ctx = canvas.getContext('2d');
        if (!ctx) { canvas = null; return; }
        buildSprites();
        resize();
        let resizeTimer;
        window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 120); });
        document.addEventListener('visibilitychange', () => { lastTime = 0; schedule(); });
        window.addEventListener('pagehide', () => { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } });
        window.addEventListener('pageshow', () => { lastTime = 0; schedule(); });
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(entries => {
                canvasVisible = entries.some(e => e.isIntersecting);
                lastTime = 0;
                schedule();
            });
            io.observe(canvas);
        }
        if (reduceMotion && reduceMotion.addEventListener) reduceMotion.addEventListener('change', schedule);
        schedule();
    }

    function setEnabled(on) {
        enabled = !!on;
        if (canvas) canvas.style.opacity = enabled ? '1' : '0';
        lastTime = 0;
        schedule();
    }

    function setMode(next) {
        if (!MODES[next]) return;
        mode = next;
        adjustPopulation();
        if (next === 'celebrate') {
            for (let i = 0; i < 44 && particles.length; i++) {
                const idx = Math.floor(Math.random() * particles.length);
                particles[idx] = spawn(true);
                particles[idx].y = height - rand(0, height * 0.32);
                particles[idx].life = rand(0.2, 1.4);
            }
        }
        schedule();
    }

    function setLitRatio(ratio) {
        litRatio = Math.max(0, Math.min(1, +ratio || 0));
    }

    function setTheme(theme) {
        lightTheme = theme === 'light';
        if (canvas) buildSprites();
    }

    NS.particles = { init, setEnabled, setMode, setLitRatio, setTheme };
})(window.NCoET = window.NCoET || {});
