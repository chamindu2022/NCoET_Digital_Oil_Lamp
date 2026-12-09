/* =========================================================================
   App controller – wires modules, preferences, shortcuts and modes
   ========================================================================= */
(function (NS) {
    'use strict';

    const { i18n, prefs, ui, particles, lamps, music } = NS;
    const { $, $$, toast, setPressed, paintRange } = ui;
    const t = i18n.t;
    const root = document.documentElement;

    let drawer;
    let celebrating = false;
    let welcomeTimer = null;
    let prevLit = 0;

    /* ---------- Logo (graceful fallback if the file is missing) ---------- */
    function initLogos() {
        $$('.js-logo').forEach(img => {
            const frame = img.closest('.logo-frame');
            const markMissing = () => {
                if (frame.classList.contains('logo-missing')) return;
                frame.classList.add('logo-missing');
            };
            if (img.complete && img.naturalWidth === 0) markMissing();
            img.addEventListener('error', markMissing);
            img.addEventListener('load', () => frame.classList.remove('logo-missing'));
        });
    }

    /* ---------- Statistics ---------- */
    let statEls = null;
    const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    function getStatEls() {
        if (!statEls) {
            statEls = {
                total: $('#statTotal'),
                lit: $('#statLit'),
                unlit: $('#statUnlit'),
                progress: $('#statProgress')
            };
        }
        return statEls;
    }

    function setStat(el, value, shouldBump) {
        const next = String(value);
        if (el.textContent === next) return;
        el.textContent = next;
        if (shouldBump === false) return;
        if (el.animate && !(reduceMotionQuery && reduceMotionQuery.matches)) {
            el.animate(
                [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: 0.4 }, { transform: 'scale(1)' }],
                { duration: 420, easing: 'cubic-bezier(.22, .8, .24, 1)' }
            );
        }
    }

    function onLampsChange(s, detail) {
        const els = getStatEls();
        const shouldBump = !detail.settling;
        const ratio = s.total ? (s.lit / s.total) : 0;
        setStat(els.total, s.total, shouldBump);
        setStat(els.lit, s.lit, shouldBump);
        setStat(els.unlit, s.unlit, shouldBump);
        els.progress.style.width = (ratio * 100) + '%';
        root.style.setProperty('--lit-ratio', ratio.toFixed(3));
        if (particles.setLitRatio) particles.setLitRatio(ratio);

        // gentle milestone when the final lamp is lit by hand
        if (detail.source === 'single' && s.total > 0 && s.lit === s.total && prevLit < s.total) {
            toast(t('toastComplete'), { icon: '🪔', duration: 3600 });
        }
        prevLit = s.lit;
    }

    /* ---------- Theme / language / flame ---------- */
    function applyTheme(theme) {
        root.dataset.theme = theme;
        setPressed($('#themeGroup'), b => b.dataset.themeValue === theme);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = theme === 'light' ? '#F7EFE1' : '#100C08';
        particles.setTheme(theme);
    }

    function applyLanguage(lang) {
        i18n.apply(lang);
        lamps.relabel();
        updateFullscreenLabel();
    }

    function applyFlame(flame) {
        root.dataset.flame = flame;
        setPressed($('#flameGroup'), b => b.dataset.flame === flame);
    }

    function applySpeed(speed) {
        root.style.setProperty('--speed', speed);
        $('#speedInput').value = speed;
        $('#speedValue').textContent = (+speed).toString() + '×';
        paintRange($('#speedInput'));
    }

    function applySwitch(el, on) { el.setAttribute('aria-checked', String(!!on)); }

    /** Push every preference into the UI (used at start and on reset). */
    function applyAllPrefs(p, opts) {
        applyTheme(p.theme);
        applyLanguage(p.lang);
        applyFlame(p.flame);
        applySpeed(p.speed);

        $('#lampCountInput').value = p.lampCount;
        $('#lampCountValue').textContent = p.lampCount;
        paintRange($('#lampCountInput'));
        setPressed($('#sizeGroup'), b => b.dataset.size === p.lampSize);
        $('#columnsSelect').value = p.columns;

        lamps.setSize(p.lampSize);
        lamps.setColumns(p.columns);
        if (opts && opts.rerender && lamps.count !== p.lampCount) lamps.render(p.lampCount);

        applySwitch($('#particlesToggle'), p.particles);
        particles.setEnabled(p.particles);
        applySwitch($('#welcomeToggle'), p.welcome);
    }

    /* ---------- Fullscreen ---------- */
    const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;

    function toggleFullscreen() {
        try {
            if (fsElement()) {
                (document.exitFullscreen || document.webkitExitFullscreen).call(document);
                return;
            }
            const req = root.requestFullscreen || root.webkitRequestFullscreen;
            if (!req) { toast(t('toastFullscreenError'), { type: 'error' }); return; }
            const p = req.call(root);
            if (p && p.catch) p.catch(() => toast(t('toastFullscreenError'), { type: 'error' }));
        } catch (err) {
            console.warn('[NCoET] Fullscreen failed:', err);
            toast(t('toastFullscreenError'), { type: 'error' });
        }
    }

    function updateFullscreenLabel() {
        const on = !!fsElement();
        root.classList.toggle('is-fullscreen', on);
        const btn = $('#fullscreenBtn');
        const key = on ? 'exitFullscreen' : 'fullscreen';
        btn.dataset.i18nAttr = 'aria-label:' + key + ';title:' + key;
        btn.setAttribute('aria-label', t(key));
        btn.setAttribute('title', t(key));
        btn.setAttribute('aria-pressed', String(on));
    }

    /* ---------- Celebration ---------- */
    function setCelebration(on, opts) {
        celebrating = !!on;
        root.classList.toggle('celebrating', celebrating);
        $('#celebrateBtn').setAttribute('aria-pressed', String(celebrating));
        particles.setMode(celebrating ? 'celebrate' : 'normal');

        if (celebrating) {
            // particles appear even if the user turned them off – this is a special moment
            particles.setEnabled(true);
            lamps.lightAll({ stagger: true, fromCenter: true, step: 85 });
            if (prefs.get('welcome')) showWelcome();
            if (!(opts && opts.silent)) toast(t('toastCelebrateOn'), { icon: '✦' });
        } else {
            particles.setEnabled(prefs.get('particles'));
            hideWelcome();
            if (!(opts && opts.silent)) toast(t('toastCelebrateOff'));
        }
    }

    function showWelcome() {
        const el = $('#welcomeBanner');
        const bd = $('#welcomeBackdrop');
        clearTimeout(welcomeTimer);
        el.hidden = false;
        if (bd) bd.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            el.classList.add('is-open');
            if (bd) bd.classList.add('is-open');
        }));
        welcomeTimer = setTimeout(hideWelcome, 7000);
    }

    function hideWelcome() {
        const el = $('#welcomeBanner');
        const bd = $('#welcomeBackdrop');
        clearTimeout(welcomeTimer);
        if (el.hidden) return;
        el.classList.remove('is-open');
        if (bd) bd.classList.remove('is-open');
        welcomeTimer = setTimeout(() => {
            el.hidden = true;
            if (bd) bd.hidden = true;
        }, 620);
    }

    /* ---------- Actions ---------- */
    function lightAll() {
        const n = lamps.lightAll({ stagger: true });
        toast(t('toastAllLit'), { icon: '🪔' });
        return n;
    }

    function extinguishAll() {
        if (celebrating) setCelebration(false, { silent: true });
        lamps.extinguishAll();
        toast(t('toastAllOut'), { icon: '〰' });
    }

    function resetLamps() {
        if (celebrating) setCelebration(false, { silent: true });
        lamps.reset();
        toast(t('toastReset'), { icon: '↺' });
    }

    /* ---------- Event wiring ---------- */
    function bind() {
        $('#lightAllBtn').addEventListener('click', lightAll);
        $('#extinguishAllBtn').addEventListener('click', extinguishAll);
        $('#resetLampsBtn').addEventListener('click', resetLamps);
        $('#celebrateBtn').addEventListener('click', () => setCelebration(!celebrating));
        $('#fullscreenBtn').addEventListener('click', toggleFullscreen);
        document.addEventListener('fullscreenchange', updateFullscreenLabel);
        document.addEventListener('webkitfullscreenchange', updateFullscreenLabel);

        drawer = ui.createDrawer($('#settingsPanel'), $('#drawerBackdrop'), $('#settingsBtn'));
        $('#settingsBtn').addEventListener('click', drawer.toggle);
        $('#openSettingsInline').addEventListener('click', drawer.open);
        $('#closeSettingsBtn').addEventListener('click', drawer.close);

        $('#welcomeClose').addEventListener('click', hideWelcome);
        if ($('#welcomeBackdrop')) $('#welcomeBackdrop').addEventListener('click', hideWelcome);

        // language (header + drawer)
        $$('.lang-btn').forEach(btn => btn.addEventListener('click', () => {
            const lang = btn.dataset.lang;
            if (lang === i18n.lang) return;
            prefs.set('lang', lang);
            applyLanguage(lang);
            toast(t('toastLang'), { icon: 'අ' });
        }));

        // theme
        $('#themeGroup').addEventListener('click', e => {
            const btn = e.target.closest('[data-theme-value]');
            if (!btn || btn.dataset.themeValue === root.dataset.theme) return;
            prefs.set('theme', btn.dataset.themeValue);
            applyTheme(btn.dataset.themeValue);
            toast(t('toastTheme'), { icon: '◐' });
        });

        // lamp count – live preview while dragging, rebuild once released
        const countInput = $('#lampCountInput');
        let countTimer = null;
        countInput.addEventListener('input', () => {
            $('#lampCountValue').textContent = countInput.value;
            paintRange(countInput);
            clearTimeout(countTimer);
            countTimer = setTimeout(() => applyCount(+countInput.value), 180);
        });
        countInput.addEventListener('change', () => { clearTimeout(countTimer); applyCount(+countInput.value, true); });

        // size
        $('#sizeGroup').addEventListener('click', e => {
            const btn = e.target.closest('[data-size]');
            if (!btn) return;
            prefs.set('lampSize', btn.dataset.size);
            setPressed($('#sizeGroup'), b => b === btn);
            lamps.setSize(btn.dataset.size);
        });

        // columns
        $('#columnsSelect').addEventListener('change', e => {
            prefs.set('columns', e.target.value);
            lamps.setColumns(e.target.value);
        });

        // flame colour
        $('#flameGroup').addEventListener('click', e => {
            const btn = e.target.closest('[data-flame]');
            if (!btn) return;
            prefs.set('flame', btn.dataset.flame);
            applyFlame(btn.dataset.flame);
        });

        // speed
        $('#speedInput').addEventListener('input', e => {
            const v = parseFloat(e.target.value);
            prefs.set('speed', v);
            applySpeed(v);
        });

        // switches
        $('#particlesToggle').addEventListener('click', e => {
            const on = e.currentTarget.getAttribute('aria-checked') !== 'true';
            prefs.set('particles', on);
            applySwitch(e.currentTarget, on);
            if (!celebrating) particles.setEnabled(on);
        });
        $('#welcomeToggle').addEventListener('click', e => {
            const on = e.currentTarget.getAttribute('aria-checked') !== 'true';
            prefs.set('welcome', on);
            applySwitch(e.currentTarget, on);
        });

        // reset settings
        $('#resetSettingsBtn').addEventListener('click', () => {
            const p = prefs.reset();
            applyAllPrefs(p, { rerender: true });
            music.applyPrefs(p);
            toast(t('toastSettingsReset'), { icon: '↺' });
        });

        // all range inputs get a painted progress track
        $$('.range').forEach(r => { paintRange(r); r.addEventListener('input', () => paintRange(r)); });

        document.addEventListener('keydown', onShortcut);
    }

    let lastCountToast = 0;
    function applyCount(n, announce) {
        if (n === lamps.count) return;
        prefs.set('lampCount', n);
        lamps.render(n);
        if (announce && Date.now() - lastCountToast > 800) {
            lastCountToast = Date.now();
            toast(t('toastLampCount', { n }), { icon: '🪔', duration: 1800 });
        }
    }

    function onShortcut(e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        const tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.target.isContentEditable) return;

        if (e.key === 'Escape') {
            if (!$('#welcomeBanner').hidden) hideWelcome();
            return;
        }
        if (drawer && drawer.isOpen) return;

        const map = {
            l: lightAll,
            x: extinguishAll,
            r: resetLamps,
            c: () => setCelebration(!celebrating),
            m: () => music.togglePlay(),
            f: toggleFullscreen,
            s: () => drawer.open()
        };
        const fn = map[e.key.toLowerCase()];
        if (fn) { e.preventDefault(); fn(); }
    }

    /* ---------- Loader ---------- */
    function finishLoading() {
        const loader = $('#loader');
        if (!loader || loader.classList.contains('is-done')) return;
        loader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        setTimeout(() => loader.remove(), 900);
    }

    /* ---------- Boot ---------- */
    function boot() {
        document.body.classList.add('is-loading');
        const p = prefs.load();

        initLogos();
        particles.init($('#particles'));
        lamps.init({
            grid: $('#lampsGrid'),
            chips: $('#lampChips'),
            count: p.lampCount,
            size: p.lampSize,
            columns: p.columns,
            onChange: onLampsChange
        });
        music.init({ prefs: p, onPrefChange: (k, v) => prefs.set(k, v) });

        applyAllPrefs(p);
        bind();
        updateFullscreenLabel();

        const started = performance.now();
        const done = () => setTimeout(finishLoading, Math.max(0, 900 - (performance.now() - started)));
        if (document.readyState === 'complete') done();
        else window.addEventListener('load', done, { once: true });
        setTimeout(finishLoading, 3500); // never block the ceremony on slow fonts
    }

    // expose a tiny API (handy for testing / presenters)
    NS.app = {
        lightAll, extinguishAll, resetLamps, toggleFullscreen,
        setCelebration, get celebrating() { return celebrating; }
    };

    try {
        boot();
    } catch (err) {
        console.error('[NCoET] Failed to start the application:', err);
        finishLoading();
    }
})(window.NCoET = window.NCoET || {});
