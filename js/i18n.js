/* =========================================================================
   i18n – English / Sinhala dictionary and DOM translator
   ========================================================================= */
(function (NS) {
    'use strict';

    const STRINGS = {
        en: {
            pageTitle: 'Digital Oil Lamp Ceremony 2026 | NCoET',
            skipToLamps: 'Skip to lamps',
            loading: 'Preparing the ceremony…',
            collegeNameLocal: '',
            eyebrow: 'NCoET · Official Ceremony',
            titleMain: 'Digital Oil Lamp Ceremony',
            hintSingle: 'Single tap to light',
            hintDouble: 'Double tap to extinguish',
            language: 'Language',
            fullscreen: 'Fullscreen',
            exitFullscreen: 'Exit fullscreen',
            settings: 'Settings',
            close: 'Close',
            controls: 'Ceremony controls',
            statistics: 'Lamp statistics',
            totalLamps: 'Total Lamps',
            litLamps: 'Lit Lamps',
            unlitLamps: 'Unlit Lamps',
            lightAll: 'Light All Lamps',
            extinguishAll: 'Extinguish All',
            resetLamps: 'Reset Lamps',
            celebration: 'Celebration Mode',
            lampsHeading: 'Ceremonial Oil Lamps',
            keyboardHint: 'Keyboard: Enter lights · Delete extinguishes · Arrow keys move between lamps',
            lampLabel: 'Lamp {n}',
            lampLit: 'lit',
            lampUnlit: 'unlit',
            lampHintLight: 'Tap to light',
            lampHintOut: 'Double tap to extinguish',

            musicTitle: 'Ceremony Music',
            nowPlaying: 'Current Track',
            stateStopped: 'Stopped',
            statePlaying: 'Playing',
            statePaused: 'Paused',
            stateLoading: 'Loading…',
            selectTrack: 'Select music track',
            track1: 'Traditional Lamp Music 01',
            track2: 'Traditional Lamp Music 02',
            seek: 'Track position',
            play: 'Play music',
            pause: 'Pause music',
            playPause: 'Play / Pause Music',
            mute: 'Mute',
            unmute: 'Unmute',
            loop: 'Loop playback',
            volume: 'Volume',
            musicNote: 'Music starts only when you press play.',

            individualTitle: 'Individual Lamp Controls',
            individualNote: 'Tap a number to light or extinguish that lamp.',
            customizeLamps: 'Customize Lamps',

            theme: 'Theme',
            themeDark: 'Temple Night',
            themeLight: 'Ivory Light',
            lampCount: 'Number of Lamps',
            lampCountDesc: 'Choose between 5 and 30 lamps',
            lampSize: 'Lamp Size',
            sizeSm: 'Small',
            sizeMd: 'Medium',
            sizeLg: 'Large',
            sizeXl: 'Extra Large',
            gridColumns: 'Grid Columns',
            gridColumnsDesc: 'Lamps per row (reduced automatically on small screens)',
            auto: 'Auto',
            flameColor: 'Flame Color',
            flameTraditional: 'Traditional',
            flameGolden: 'Golden',
            flameBlue: 'Blue',
            flameGreen: 'Green',
            flamePurple: 'Purple',
            flameRose: 'Rose',
            animSpeed: 'Animation Speed',
            animSpeedDesc: 'Adjust how fast the flames flicker',
            particles: 'Golden Particles',
            particlesDesc: 'Subtle floating embers in the background',
            welcomeToggle: 'Celebration Welcome Message',
            welcomeToggleDesc: 'Show a welcome banner in Celebration Mode',
            shortcuts: 'Keyboard Shortcuts',
            resetSettings: 'Reset All Settings',

            welcomeTitle: 'Welcome',
            welcomeText: 'to the Digital Oil Lamp Ceremony 2026 of the National College of Education on Technology',
            footerMotto: 'May the light of knowledge shine forever',

            toastAllLit: 'All lamps are now lit',
            toastAllOut: 'All lamps have been extinguished',
            toastReset: 'Lamps have been reset',
            toastCelebrateOn: 'Celebration Mode activated',
            toastCelebrateOff: 'Celebration Mode ended',
            toastComplete: 'Every lamp is glowing — may wisdom illuminate us all',
            toastLang: 'Language changed to English',
            toastTheme: 'Theme updated',
            toastSettingsReset: 'All settings restored to default',
            toastFullscreenError: 'Fullscreen is not available on this device',
            toastAudioError: 'Unable to load the music file. Please check the audio files.',
            toastAudioBlocked: 'Playback was blocked by the browser. Please press play again.',
            toastLampCount: '{n} lamps prepared',
            srLampLit: 'Lamp {n} lit',
            srLampOut: 'Lamp {n} extinguished'
        },

        si: {
            pageTitle: 'ඩිජිටල් තෙල් පහන් දැල්වීමේ උත්සවය 2026 | NCoET',
            skipToLamps: 'පහන් වෙත යන්න',
            loading: 'උත්සවය සූදානම් වෙමින්…',
            collegeNameLocal: 'ජාතික තාක්ෂණ අධ්‍යාපන විද්‍යාපීඨය',
            eyebrow: 'NCoET · නිල උත්සවය',
            titleMain: 'ඩිජිටල් තෙල් පහන් දැල්වීමේ උත්සවය',
            hintSingle: 'දැල්වීමට එක් වරක් තට්ටු කරන්න',
            hintDouble: 'නිවීමට දෙවරක් තට්ටු කරන්න',
            language: 'භාෂාව',
            fullscreen: 'පූර්ණ තිරය',
            exitFullscreen: 'පූර්ණ තිරයෙන් ඉවත් වන්න',
            settings: 'සැකසුම්',
            close: 'වසන්න',
            controls: 'උත්සව පාලන',
            statistics: 'පහන් සංඛ්‍යාලේඛන',
            totalLamps: 'මුළු පහන්',
            litLamps: 'දැල්වූ පහන්',
            unlitLamps: 'නොදැල්වූ පහන්',
            lightAll: 'සියලු පහන් දල්වන්න',
            extinguishAll: 'සියලු පහන් නිවන්න',
            resetLamps: 'පහන් යළි සකසන්න',
            celebration: 'උත්සව ප්‍රකාරය',
            lampsHeading: 'උත්සව තෙල් පහන්',
            keyboardHint: 'යතුරුපුවරුව: Enter – දැල්වීම · Delete – නිවීම · ඊතල යතුරු – පහන් අතර ගමන් කිරීම',
            lampLabel: 'පහන {n}',
            lampLit: 'දැල්වී ඇත',
            lampUnlit: 'නොදැල්වී ඇත',
            lampHintLight: 'දැල්වීමට තට්ටු කරන්න',
            lampHintOut: 'නිවීමට දෙවරක් තට්ටු කරන්න',

            musicTitle: 'උත්සව සංගීතය',
            nowPlaying: 'වත්මන් ගීතය',
            stateStopped: 'නවතා ඇත',
            statePlaying: 'වාදනය වේ',
            statePaused: 'විරාමයකි',
            stateLoading: 'පූරණය වෙමින්…',
            selectTrack: 'සංගීත ගීතය තෝරන්න',
            track1: 'සාම්ප්‍රදායික පහන් සංගීතය 01',
            track2: 'සාම්ප්‍රදායික පහන් සංගීතය 02',
            seek: 'ගීතයේ ස්ථානය',
            play: 'සංගීතය වාදනය කරන්න',
            pause: 'සංගීතය විරාම කරන්න',
            playPause: 'සංගීතය වාදනය / විරාම',
            mute: 'නිහඬ කරන්න',
            unmute: 'ශබ්දය සක්‍රිය කරන්න',
            loop: 'නැවත නැවත වාදනය',
            volume: 'ශබ්ද මට්ටම',
            musicNote: 'ඔබ වාදන බොත්තම එබූ විට පමණක් සංගීතය ආරම්භ වේ.',

            individualTitle: 'තනි පහන් පාලනය',
            individualNote: 'පහනක් දැල්වීමට හෝ නිවීමට එහි අංකය තට්ටු කරන්න.',
            customizeLamps: 'පහන් අභිරුචිකරණය',

            theme: 'තේමාව',
            themeDark: 'විහාර රාත්‍රිය',
            themeLight: 'ඇත්දළ ආලෝකය',
            lampCount: 'පහන් ගණන',
            lampCountDesc: 'පහන් 5 සිට 30 දක්වා තෝරන්න',
            lampSize: 'පහන් ප්‍රමාණය',
            sizeSm: 'කුඩා',
            sizeMd: 'මධ්‍යම',
            sizeLg: 'විශාල',
            sizeXl: 'ඉතා විශාල',
            gridColumns: 'තීරු ගණන',
            gridColumnsDesc: 'පේළියකට පහන් ගණන (කුඩා තිරවල ස්වයංක්‍රීයව අඩු වේ)',
            auto: 'ස්වයංක්‍රීය',
            flameColor: 'ගිනිදැල් වර්ණය',
            flameTraditional: 'සාම්ප්‍රදායික',
            flameGolden: 'රන්වන්',
            flameBlue: 'නිල්',
            flameGreen: 'කොළ',
            flamePurple: 'දම්',
            flameRose: 'රෝස',
            animSpeed: 'සජීවිකරණ වේගය',
            animSpeedDesc: 'ගිනිදැල් සැලෙන වේගය සකසන්න',
            particles: 'රන්වන් අංශු',
            particlesDesc: 'පසුබිමේ පාවෙන සියුම් ගිනි පුපුරු',
            welcomeToggle: 'උත්සව පිළිගැනීමේ පණිවිඩය',
            welcomeToggleDesc: 'උත්සව ප්‍රකාරයේදී පිළිගැනීමේ පණිවිඩයක් පෙන්වන්න',
            shortcuts: 'යතුරු කෙටිමං',
            resetSettings: 'සියලු සැකසුම් යළි පිහිටුවන්න',

            welcomeTitle: 'සාදරයෙන් පිළිගනිමු',
            welcomeText: 'ජාතික තාක්ෂණ අධ්‍යාපන විද්‍යාපීඨයේ ඩිජිටල් තෙල් පහන් දැල්වීමේ උත්සවය 2026 වෙත',
            footerMotto: 'දැනුමේ ආලෝකය සදා බැබළේවා',

            toastAllLit: 'සියලු පහන් දැල්වුණා',
            toastAllOut: 'සියලු පහන් නිවා දැමුණා',
            toastReset: 'පහන් යළි සකස් කළා',
            toastCelebrateOn: 'උත්සව ප්‍රකාරය සක්‍රියයි',
            toastCelebrateOff: 'උත්සව ප්‍රකාරය අවසන්',
            toastComplete: 'සියලු පහන් බැබළේ — ප්‍රඥාව අප සැමට ආලෝකය වේවා',
            toastLang: 'භාෂාව සිංහලට වෙනස් කළා',
            toastTheme: 'තේමාව යාවත්කාලීන කළා',
            toastSettingsReset: 'සියලු සැකසුම් පෙරනිමියට යළි පිහිටුවිණි',
            toastFullscreenError: 'මෙම උපාංගයේ පූර්ණ තිරය ලබා ගත නොහැක',
            toastAudioError: 'සංගීත ගොනුව පූරණය කළ නොහැක. කරුණාකර ශ්‍රව්‍ය ගොනු පරීක්ෂා කරන්න.',
            toastAudioBlocked: 'බ්‍රවුසරය මඟින් වාදනය අවහිර කළා. කරුණාකර නැවත වාදනය ඔබන්න.',
            toastLampCount: 'පහන් {n}ක් සූදානම්',
            srLampLit: 'පහන {n} දැල්වුණා',
            srLampOut: 'පහන {n} නිවුණා'
        }
    };

    let current = 'en';

    function t(key, vars) {
        const table = STRINGS[current] || STRINGS.en;
        let str = (key in table) ? table[key] : (STRINGS.en[key] !== undefined ? STRINGS.en[key] : key);
        if (vars) {
            Object.keys(vars).forEach(k => { str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]); });
        }
        return str;
    }

    /** Translate all elements carrying data-i18n / data-i18n-attr. */
    function apply(lang, root) {
        current = STRINGS[lang] ? lang : 'en';
        const scope = root || document;
        document.documentElement.lang = current;
        document.title = t('pageTitle');

        scope.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = t(el.dataset.i18n);
        });
        // data-i18n-attr="aria-label:key;title:key"
        scope.querySelectorAll('[data-i18n-attr]').forEach(el => {
            el.dataset.i18nAttr.split(';').forEach(pair => {
                const [attr, key] = pair.split(':').map(s => s && s.trim());
                if (attr && key) el.setAttribute(attr, t(key));
            });
        });
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.lang === current));
        });
    }

    NS.i18n = {
        t,
        apply,
        get lang() { return current; },
        languages: Object.keys(STRINGS)
    };
})(window.NCoET = window.NCoET || {});
