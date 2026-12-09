/* =========================================================================
   Preferences – persisted safely in localStorage
   ========================================================================= */
(function (NS) {
    'use strict';

    const KEY = 'ncoet-oil-lamp-prefs-v2';

    const DEFAULTS = Object.freeze({
        lang: 'en',
        theme: 'dark',
        lampCount: 15,
        lampSize: 'md',
        columns: '5',
        flame: 'traditional',
        speed: 1,
        particles: true,
        welcome: true,
        track: 0,
        volume: 70,
        muted: false,
        loop: true
    });

    const VALID = {
        lang: v => v === 'en' || v === 'si',
        theme: v => v === 'dark' || v === 'light',
        lampCount: v => Number.isInteger(v) && v >= 5 && v <= 30,
        lampSize: v => ['sm', 'md', 'lg', 'xl'].includes(v),
        columns: v => v === 'auto' || (/^\d+$/.test(v) && +v >= 2 && +v <= 10),
        flame: v => ['traditional', 'golden', 'blue', 'green', 'purple', 'rose'].includes(v),
        speed: v => typeof v === 'number' && v >= 0.5 && v <= 3,
        particles: v => typeof v === 'boolean',
        welcome: v => typeof v === 'boolean',
        track: v => Number.isInteger(v) && v >= 0 && v < 10,
        volume: v => typeof v === 'number' && v >= 0 && v <= 100,
        muted: v => typeof v === 'boolean',
        loop: v => typeof v === 'boolean'
    };

    let state = Object.assign({}, DEFAULTS);
    let storageOk = true;

    function load() {
        try {
            const raw = window.localStorage.getItem(KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                Object.keys(DEFAULTS).forEach(k => {
                    if (k in saved && VALID[k](saved[k])) state[k] = saved[k];
                });
            }
        } catch (err) {
            storageOk = false;
            console.warn('[NCoET] Preferences could not be loaded:', err);
        }
        return state;
    }

    let saveTimer = null;
    function persist() {
        if (!storageOk) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            try {
                window.localStorage.setItem(KEY, JSON.stringify(state));
            } catch (err) {
                storageOk = false;
                console.warn('[NCoET] Preferences could not be saved:', err);
            }
        }, 150);
    }

    function get(key) { return state[key]; }

    function set(key, value) {
        if (!(key in DEFAULTS) || !VALID[key](value)) return false;
        state[key] = value;
        persist();
        return true;
    }

    function reset() {
        state = Object.assign({}, DEFAULTS);
        persist();
        return state;
    }

    NS.prefs = { load, get, set, reset, DEFAULTS };
})(window.NCoET = window.NCoET || {});
