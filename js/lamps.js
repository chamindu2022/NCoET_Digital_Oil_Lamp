/* =========================================================================
   Lamp manager – rendering, state, interaction and layout
   ========================================================================= */
(function (NS) {
    'use strict';

    const { t } = NS.i18n;
    const DOUBLE_TAP_MS = 380;
    const SIZES = { sm: 88, md: 116, lg: 148, xl: 184 };
    const MIN_COLUMN_PX = 84;

    let grid, chipHost;
    let lamps = [];            // [{ lit: boolean, last: number, el, hint, item, chip }]
    let count = 15;
    let litCount = 0;
    let size = 'md';
    let columns = '5';
    let pending = [];          // staggered timers
    let bulkRaf = 0;
    let onChange = () => {};
    let resizeObserver = null;

    /* ---------- Rendering ---------- */
    function lampMarkup() {
        return '' +
            '<span class="lamp-glow"></span>' +
            '<span class="lamp-caustic"></span>' +
            '<svg class="lamp-svg" viewBox="0 0 120 240" aria-hidden="true" focusable="false"><use href="#lamp-shape"></use></svg>' +
            '<span class="lamp-sheen"></span>' +
            '<span class="flame" aria-hidden="true">' +
                '<span class="flame-aura"></span>' +
                '<span class="flame-base"></span><span class="flame-outer"></span>' +
                '<span class="flame-mid"></span><span class="flame-core"></span>' +
                '<span class="flame-flash"></span>' +
            '</span>' +
            '<span class="sparks" aria-hidden="true"><i class="sp-1"></i><i class="sp-2"></i><i class="sp-3"></i></span>' +
            '<span class="extinguish-fx" aria-hidden="true">' +
                '<i class="wick-ember"></i><i class="em-1"></i><i class="em-2"></i>' +
                '<i class="smoke-a"></i><i class="smoke-b"></i>' +
            '</span>' +
            '<span class="lamp-hint" aria-hidden="true"></span>';
    }

    function buildLamp(index, lit) {
        const item = document.createElement('div');
        item.className = 'lamp-item';
        item.setAttribute('role', 'listitem');
        item.style.setProperty('--i', index);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lamp';
        btn.dataset.index = index;
        btn.innerHTML = lampMarkup();
        // de-synchronise phase, tempo, and subtle breeze lean so every flame feels unique
        btn.style.setProperty('--d', (-Math.random() * 2.6).toFixed(2) + 's');
        btn.style.setProperty('--f-tempo', (0.86 + Math.random() * 0.32).toFixed(3));
        btn.style.setProperty('--f-lean', ((Math.random() - 0.5) * 2.2).toFixed(2) + 'deg');

        const num = document.createElement('span');
        num.className = 'lamp-number';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = String(index + 1).padStart(2, '0');

        item.append(btn, num);

        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip';
        chip.dataset.index = index;
        chip.textContent = index + 1;

        const lamp = { lit: !!lit, last: 0, el: btn, hint: btn.querySelector('.lamp-hint'), item, chip };
        paint(lamp, index, false);
        return lamp;
    }

    function render(newCount, opts) {
        const options = Object.assign({ keepState: true, animate: true }, opts);
        cancelPending();
        const previous = options.keepState ? lamps.map(l => l.lit) : [];
        count = clamp(parseInt(newCount, 10) || 15, 5, 30);

        const lampFrag = document.createDocumentFragment();
        const chipFrag = document.createDocumentFragment();
        lamps = [];
        litCount = 0;
        for (let i = 0; i < count; i++) {
            const lamp = buildLamp(i, previous[i]);
            if (lamp.lit) litCount++;
            if (!options.animate) lamp.item.style.animation = 'none';
            lamps.push(lamp);
            lampFrag.appendChild(lamp.item);
            chipFrag.appendChild(lamp.chip);
        }
        grid.replaceChildren(lampFrag);
        chipHost.replaceChildren(chipFrag);
        layout();
        emit();
    }

    /* Update DOM for one lamp */
    function paint(lamp, index, animate) {
        const { el, hint, item, chip, lit } = lamp;
        el.classList.toggle('is-lit', lit);
        item.classList.toggle('is-lit', lit);
        el.setAttribute('aria-pressed', String(lit));
        el.setAttribute('aria-label', t('lampLabel', { n: index + 1 }) + ', ' + (lit ? t('lampLit') : t('lampUnlit')));
        hint.textContent = lit ? t('lampHintOut') : t('lampHintLight');
        chip.setAttribute('aria-pressed', String(lit));
        chip.setAttribute('aria-label', t('lampLabel', { n: index + 1 }));

        if (!animate) return;
        if (lit) {
            el.classList.remove('is-out', 'is-smoking');
            restartClass(el, 'is-igniting', 900);
        } else {
            el.classList.add('is-out');
            restartClass(el, 'is-smoking', 2250);
        }
    }

    function restartClass(el, cls, ms) {
        clearTimeout(el['_t_' + cls]);
        cancelAnimationFrame(el['_raf_' + cls]);
        if (el.classList.contains(cls)) {
            el.classList.remove(cls);
            el['_raf_' + cls] = requestAnimationFrame(() => {
                el.classList.add(cls);
                el['_t_' + cls] = setTimeout(() => el.classList.remove(cls), ms);
            });
        } else {
            el.classList.add(cls);
            el['_t_' + cls] = setTimeout(() => el.classList.remove(cls), ms);
        }
    }

    /* ---------- State changes ---------- */
    function setLit(index, lit, opts) {
        const lamp = lamps[index];
        if (!lamp || lamp.lit === lit) return false;
        lamp.lit = lit;
        litCount += lit ? 1 : -1;
        paint(lamp, index, true);
        if (!(opts && opts.silent)) {
            NS.ui.announce(t(lit ? 'srLampLit' : 'srLampOut', { n: index + 1 }));
            emit({ source: 'single', index, lit });
        }
        return true;
    }

    const light = (i, o) => setLit(i, true, o);
    const extinguish = (i, o) => setLit(i, false, o);
    const toggle = i => lamps[i] && setLit(i, !lamps[i].lit);

    function cancelPending() {
        pending.forEach(clearTimeout);
        pending = [];
        if (bulkRaf) {
            cancelAnimationFrame(bulkRaf);
            bulkRaf = 0;
        }
    }

    function scheduleBulkEmit(isFinal) {
        if (isFinal) {
            if (bulkRaf) { cancelAnimationFrame(bulkRaf); bulkRaf = 0; }
            emit({ source: 'bulk', settling: false });
            return;
        }
        if (bulkRaf) return;
        bulkRaf = requestAnimationFrame(() => {
            bulkRaf = 0;
            emit({ source: 'bulk', settling: true });
        });
    }

    /** Light every lamp; optionally staggered outward from the centre. */
    function lightAll(opts) {
        const options = Object.assign({ stagger: true, step: 55 }, opts);
        cancelPending();
        const order = lamps.map((_, i) => i).filter(i => !lamps[i].lit);
        if (!order.length) return 0;
        if (options.fromCenter) {
            const mid = (lamps.length - 1) / 2;
            order.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
        }
        if (!options.stagger || prefersReducedMotion()) {
            order.forEach(i => light(i, { silent: true }));
            emit({ source: 'bulk', settling: false });
            return order.length;
        }
        const lastIdx = order.length - 1;
        order.forEach((idx, n) => {
            pending.push(setTimeout(() => {
                light(idx, { silent: true });
                scheduleBulkEmit(n === lastIdx);
            }, n * options.step));
        });
        return order.length;
    }

    function extinguishAll() {
        cancelPending();
        let changed = 0;
        lamps.forEach((lamp, i) => { if (extinguish(i, { silent: true })) changed++; });
        emit({ source: 'bulk' });
        return changed;
    }

    function reset() {
        cancelPending();
        lamps.forEach(l => { l.lit = false; });
        render(count, { keepState: false, animate: true });
    }

    /* ---------- Interaction ---------- */
    function handleLampClick(e) {
        const btn = e.target.closest('.lamp');
        if (!btn || !grid.contains(btn)) return;
        const index = +btn.dataset.index;
        const lamp = lamps[index];
        if (!lamp) return;

        // keyboard-triggered click (Enter / Space): always light
        if (e.detail === 0) { light(index); return; }

        const now = performance.now();
        const gap = now - lamp.last;
        if (e.detail >= 2 || (gap > 0 && gap < DOUBLE_TAP_MS)) {
            extinguish(index);
            lamp.last = 0;                       // a third tap starts a new sequence
        } else {
            light(index);
            lamp.last = now;
        }
    }

    function handleLampKeys(e) {
        const btn = e.target.closest('.lamp');
        if (!btn) return;
        const index = +btn.dataset.index;
        const cols = effectiveColumns();
        let target = null;

        switch (e.key) {
            case 'Delete':
            case 'Backspace':
                e.preventDefault(); extinguish(index); return;
            case 'ArrowRight': target = index + 1; break;
            case 'ArrowLeft': target = index - 1; break;
            case 'ArrowDown': target = index + cols; break;
            case 'ArrowUp': target = index - cols; break;
            case 'Home': target = 0; break;
            case 'End': target = lamps.length - 1; break;
            default: return;
        }
        e.preventDefault();
        if (target >= 0 && target < lamps.length) lamps[target].el.focus();
    }

    function handleChipClick(e) {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        toggle(+chip.dataset.index);
    }

    /* ---------- Layout ---------- */
    function lampWidth() {
        const base = SIZES[size] || SIZES.md;
        const vw = window.innerWidth;
        const factor = vw < 420 ? 0.72 : vw < 640 ? 0.8 : vw < 1024 ? 0.9 : 1;
        return Math.round(base * factor);
    }

    function effectiveColumns() {
        if (!grid) return 1;
        if (columns === 'auto') {
            const style = getComputedStyle(grid);
            return Math.max(1, style.gridTemplateColumns.split(' ').filter(Boolean).length);
        }
        const width = grid.clientWidth;
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 12;
        const minCol = Math.max(MIN_COLUMN_PX, lampWidth() * 0.8);
        const fit = Math.max(1, Math.floor((width + gap) / (minCol + gap)));
        return Math.max(1, Math.min(parseInt(columns, 10) || 5, fit, count));
    }

    function layout() {
        if (!grid) return;
        grid.style.setProperty('--lamp-w', lampWidth() + 'px');
        grid.classList.toggle('is-auto', columns === 'auto');
        if (columns !== 'auto') grid.style.setProperty('--cols', effectiveColumns());
    }

    function setSize(next) {
        if (!SIZES[next]) return;
        size = next;
        layout();
    }

    function setColumns(next) {
        columns = String(next);
        layout();
    }

    /* ---------- Misc ---------- */
    function stats() {
        return { total: lamps.length, lit: litCount, unlit: lamps.length - litCount };
    }

    function emit(detail) { onChange(stats(), detail || {}); }

    function relabel() { lamps.forEach((l, i) => paint(l, i, false)); }

    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function prefersReducedMotion() {
        return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function init(opts) {
        grid = opts.grid;
        chipHost = opts.chips;
        onChange = opts.onChange || onChange;
        size = opts.size || size;
        columns = String(opts.columns || columns);

        grid.addEventListener('click', handleLampClick);
        grid.addEventListener('keydown', handleLampKeys);
        // stop the browser from selecting text / zooming on rapid double taps, and ensure native dblclick extinguishes
        grid.addEventListener('dblclick', e => {
            e.preventDefault();
            const btn = e.target.closest('.lamp');
            if (btn && grid.contains(btn)) extinguish(+btn.dataset.index);
        });
        chipHost.addEventListener('click', handleChipClick);

        if ('ResizeObserver' in window) {
            let raf = 0;
            resizeObserver = new ResizeObserver(() => {
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(layout);
            });
            resizeObserver.observe(grid);
        } else {
            window.addEventListener('resize', layout);
        }
        render(opts.count || count, { keepState: false });
    }

    NS.lamps = {
        init, render, light, extinguish, toggle, lightAll, extinguishAll, reset,
        setSize, setColumns, relabel, stats, effectiveColumns,
        get count() { return count; },
        isLit: i => !!(lamps[i] && lamps[i].lit)
    };
})(window.NCoET = window.NCoET || {});
