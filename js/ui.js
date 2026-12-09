/* =========================================================================
   UI helpers – toasts, screen-reader announcements, drawer, range fill
   ========================================================================= */
(function (NS) {
    'use strict';

    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

    /* ---------- Toasts ---------- */
    const MAX_TOASTS = 3;
    function toast(message, opts) {
        const options = Object.assign({ type: 'info', icon: '✦', duration: 2800 }, opts);
        const host = $('#toasts');
        if (!host || !message) return;

        // avoid stacking identical messages
        const dup = $$('.toast', host).find(el => el.dataset.msg === message && !el.classList.contains('is-leaving'));
        if (dup) dup.remove();

        const el = document.createElement('div');
        el.className = 'toast toast--' + options.type;
        el.dataset.msg = message;
        el.setAttribute('role', options.type === 'error' ? 'alert' : 'status');

        const icon = document.createElement('span');
        icon.className = 'toast-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = options.type === 'error' ? '!' : options.icon;

        const text = document.createElement('span');
        text.textContent = message;

        el.append(icon, text);
        host.appendChild(el);

        const toasts = $$('.toast', host);
        if (toasts.length > MAX_TOASTS) toasts.slice(0, toasts.length - MAX_TOASTS).forEach(dismiss);

        setTimeout(() => dismiss(el), options.duration);
    }
    function dismiss(el) {
        if (!el || el.classList.contains('is-leaving')) return;
        el.classList.add('is-leaving');
        el.addEventListener('animationend', () => el.remove(), { once: true });
        setTimeout(() => el.remove(), 600); // fallback
    }

    /* ---------- Screen reader ---------- */
    let srTimer = null;
    function announce(message) {
        const region = $('#srStatus');
        if (!region) return;
        clearTimeout(srTimer);
        region.textContent = '';
        srTimer = setTimeout(() => { region.textContent = message; }, 60);
    }

    /* ---------- Range fill (WebKit progress colour) ---------- */
    function paintRange(input) {
        const min = parseFloat(input.min) || 0;
        const max = parseFloat(input.max) || 100;
        const val = parseFloat(input.value) || 0;
        const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
        input.style.setProperty('--pct', pct + '%');
    }

    /* ---------- Modal drawer with focus management ---------- */
    function createDrawer(panel, backdrop, trigger) {
        let lastFocus = null;
        let isOpen = false;
        let hideTimer = null;

        const focusables = () => $$('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
            .filter(el => el.offsetParent !== null);

        function open() {
            if (isOpen) return;
            isOpen = true;
            clearTimeout(hideTimer);
            lastFocus = document.activeElement;
            panel.hidden = false;
            backdrop.hidden = false;
            // next frame → transition
            requestAnimationFrame(() => requestAnimationFrame(() => {
                panel.classList.add('is-open');
                backdrop.classList.add('is-open');
            }));
            trigger && trigger.setAttribute('aria-expanded', 'true');
            document.addEventListener('keydown', onKey, true);
            setTimeout(() => { const f = focusables()[0]; f && f.focus({ preventScroll: true }); }, 80);
        }

        function close() {
            if (!isOpen) return;
            isOpen = false;
            panel.classList.remove('is-open');
            backdrop.classList.remove('is-open');
            trigger && trigger.setAttribute('aria-expanded', 'false');
            document.removeEventListener('keydown', onKey, true);
            hideTimer = setTimeout(() => { panel.hidden = true; backdrop.hidden = true; }, 460);
            if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
        }

        function onKey(e) {
            if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
            if (e.key !== 'Tab') return;
            const items = focusables();
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }

        backdrop.addEventListener('click', close);
        return { open, close, toggle: () => (isOpen ? close() : open()), get isOpen() { return isOpen; } };
    }

    function setPressed(group, predicate) {
        $$('[aria-pressed]', group).forEach(btn => btn.setAttribute('aria-pressed', String(!!predicate(btn))));
    }

    NS.ui = { $, $$, toast, announce, paintRange, createDrawer, setPressed };
})(window.NCoET = window.NCoET || {});
