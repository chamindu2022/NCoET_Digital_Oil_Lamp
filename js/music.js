/* =========================================================================
   Music player – the two original traditional tracks
   Never autoplays: playback only starts from a user gesture.
   ========================================================================= */
(function (NS) {
    'use strict';

    const { t } = NS.i18n;
    const { $, toast, paintRange } = NS.ui;

    const TRACKS = [
        { file: 'Traditional lamp Music-01.mp3', key: 'track1' },
        { file: 'Traditional lamp Music-02.mp3', key: 'track2' }
    ];

    let audio, card, playBtn, muteBtn, loopBtn, seekBar, volumeBar, volumeValue,
        timeCurrent, timeTotal, trackList, currentTrackEl, stateEl;
    let index = 0;
    let seeking = false;
    let lastErrorAt = 0;
    let onPrefChange = () => {};

    const fmt = s => {
        if (!isFinite(s) || s < 0) return '0:00';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return m + ':' + String(sec).padStart(2, '0');
    };

    function setState(key) {
        stateEl.dataset.i18n = key;
        stateEl.textContent = t(key);
    }

    function renderTracks() {
        const frag = document.createDocumentFragment();
        TRACKS.forEach((track, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'track';
            btn.setAttribute('role', 'radio');
            btn.dataset.index = i;
            btn.innerHTML = '<span class="track-num" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span>';
            const name = document.createElement('span');
            name.className = 'track-name';
            name.dataset.i18n = track.key;
            name.textContent = t(track.key);
            btn.appendChild(name);
            frag.appendChild(btn);
        });
        trackList.replaceChildren(frag);
    }

    function syncTrackUI() {
        trackList.querySelectorAll('.track').forEach((btn, i) => {
            const active = i === index;
            btn.setAttribute('aria-checked', String(active));
            btn.tabIndex = active ? 0 : -1;
        });
        currentTrackEl.dataset.i18n = TRACKS[index].key;
        currentTrackEl.textContent = t(TRACKS[index].key);
    }

    function isPlaying() { return audio && !audio.paused && !audio.ended; }

    function syncPlayUI() {
        const playing = isPlaying();
        card.classList.toggle('is-playing', playing);
        playBtn.dataset.i18nAttr = 'aria-label:' + (playing ? 'pause' : 'play');
        playBtn.setAttribute('aria-label', t(playing ? 'pause' : 'play'));
    }

    function syncVolumeUI() {
        const vol = Math.round(audio.volume * 100);
        volumeBar.value = vol;
        volumeValue.textContent = vol + '%';
        paintRange(volumeBar);
        const muted = audio.muted || vol === 0;
        muteBtn.setAttribute('aria-pressed', String(muted));
        muteBtn.dataset.i18nAttr = 'aria-label:' + (muted ? 'unmute' : 'mute') + ';title:' + (muted ? 'unmute' : 'mute');
        muteBtn.setAttribute('aria-label', t(muted ? 'unmute' : 'mute'));
        muteBtn.setAttribute('title', t(muted ? 'unmute' : 'mute'));
    }

    function syncLoopUI() {
        loopBtn.setAttribute('aria-pressed', String(audio.loop));
    }

    function load(i) {
        index = (i + TRACKS.length) % TRACKS.length;
        audio.src = encodeURI(TRACKS[index].file);
        audio.load();
        seekBar.value = 0;
        paintRange(seekBar);
        timeCurrent.textContent = '0:00';
        timeTotal.textContent = '0:00';
        syncTrackUI();
    }

    function play() {
        if (!audio.src) load(index);
        setState('stateLoading');
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
            p.catch(err => {
                syncPlayUI();
                setState(audio.currentTime > 0 ? 'statePaused' : 'stateStopped');
                if (err && err.name === 'NotAllowedError') toast(t('toastAudioBlocked'), { type: 'error' });
                else if (err && err.name !== 'AbortError') reportError(err);
            });
        }
    }

    function pause() { audio.pause(); }
    function togglePlay() { isPlaying() ? pause() : play(); }

    function select(i) {
        if (i === index && audio.src) return;
        const wasPlaying = isPlaying();
        load(i);
        onPrefChange('track', index);
        if (wasPlaying) play(); else setState('stateStopped');
    }

    function setVolume(pct) {
        const v = Math.min(100, Math.max(0, +pct || 0));
        audio.volume = v / 100;
        if (v > 0 && audio.muted) audio.muted = false;
        onPrefChange('volume', v);
        onPrefChange('muted', audio.muted);
    }

    function toggleMute() {
        if (audio.volume === 0) { setVolume(50); return; }
        audio.muted = !audio.muted;
        onPrefChange('muted', audio.muted);
    }

    function setLoop(on) {
        audio.loop = !!on;
        syncLoopUI();
        onPrefChange('loop', audio.loop);
    }

    function reportError(err) {
        const now = Date.now();
        if (now - lastErrorAt < 1500) return;
        lastErrorAt = now;
        console.warn('[NCoET] Audio problem with "' + TRACKS[index].file + '":', err || (audio.error && audio.error.message));
        toast(t('toastAudioError'), { type: 'error', duration: 4500 });
    }

    function applyPrefs(p) {
        audio.loop = p.loop;
        audio.volume = p.volume / 100;
        audio.muted = p.muted;
        if (p.track !== index || !audio.src) {
            const wasPlaying = isPlaying();
            load(p.track);
            if (wasPlaying) play();
        }
        syncLoopUI();
        syncVolumeUI();
    }

    function init(opts) {
        audio = $('#bgMusic');
        card = $('.music');
        playBtn = $('#playBtn');
        muteBtn = $('#muteBtn');
        loopBtn = $('#loopBtn');
        seekBar = $('#seekBar');
        volumeBar = $('#volumeBar');
        volumeValue = $('#volumeValue');
        timeCurrent = $('#timeCurrent');
        timeTotal = $('#timeTotal');
        trackList = $('#trackList');
        currentTrackEl = $('#currentTrack');
        stateEl = $('#musicState');
        onPrefChange = opts.onPrefChange || onPrefChange;

        if (!audio) return;
        audio.autoplay = false;
        renderTracks();
        index = opts.prefs.track % TRACKS.length;
        applyPrefs(opts.prefs);
        setState('stateStopped');

        /* UI events */
        playBtn.addEventListener('click', togglePlay);
        muteBtn.addEventListener('click', toggleMute);
        loopBtn.addEventListener('click', () => setLoop(!audio.loop));
        volumeBar.addEventListener('input', () => setVolume(volumeBar.value));
        trackList.addEventListener('click', e => {
            const btn = e.target.closest('.track');
            if (btn) select(+btn.dataset.index);
        });
        trackList.addEventListener('keydown', e => {
            if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return;
            e.preventDefault();
            const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
            select((index + dir + TRACKS.length) % TRACKS.length);
            trackList.querySelectorAll('.track')[index].focus();
        });
        seekBar.addEventListener('input', () => {
            seeking = true;
            paintRange(seekBar);
            if (isFinite(audio.duration)) timeCurrent.textContent = fmt(seekBar.value / 100 * audio.duration);
        });
        seekBar.addEventListener('change', () => {
            if (isFinite(audio.duration)) audio.currentTime = seekBar.value / 100 * audio.duration;
            seeking = false;
        });

        /* Audio events */
        audio.addEventListener('play', syncPlayUI);
        audio.addEventListener('playing', () => { setState('statePlaying'); syncPlayUI(); });
        audio.addEventListener('pause', () => { syncPlayUI(); if (!audio.ended) setState('statePaused'); });
        audio.addEventListener('ended', () => { syncPlayUI(); setState('stateStopped'); });
        audio.addEventListener('waiting', () => { if (!audio.paused) setState('stateLoading'); });
        audio.addEventListener('volumechange', syncVolumeUI);
        audio.addEventListener('loadedmetadata', () => { timeTotal.textContent = fmt(audio.duration); });
        audio.addEventListener('timeupdate', () => {
            if (seeking || !isFinite(audio.duration) || !audio.duration) return;
            seekBar.value = (audio.currentTime / audio.duration) * 100;
            paintRange(seekBar);
            timeCurrent.textContent = fmt(audio.currentTime);
        });
        audio.addEventListener('error', () => {
            syncPlayUI();
            setState('stateStopped');
            reportError(audio.error);
        });
    }

    NS.music = {
        init, play, pause, togglePlay, select, setVolume, toggleMute, setLoop, applyPrefs,
        get isPlaying() { return isPlaying(); },
        get trackIndex() { return index; },
        tracks: TRACKS
    };
})(window.NCoET = window.NCoET || {});
