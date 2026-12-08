// Theme registry for the app. The palette itself lives in globals.css
// (`.theme-mint` overrides the --c-* channels); this module only decides which
// class lands on <html> and in which order the toggle cycles.

export const THEMES = ['dark', 'light', 'mint'];

export const THEME_META = {
    dark: { icon: '🌙', labelKey: 'common.darkMode' },
    light: { icon: '☀️', labelKey: 'common.lightMode' },
    mint: { icon: '🌿', labelKey: 'common.greenMode' },
};

const FALLBACK_THEME = 'dark';

// Stored values come from Supabase profiles.theme, which is free text:
// anything that is not a known theme is treated as the default dark mode.
export function normalizeTheme(value) {
    return THEMES.includes(value) ? value : FALLBACK_THEME;
}

export function nextTheme(current) {
    const index = THEMES.indexOf(normalizeTheme(current));
    return THEMES[(index + 1) % THEMES.length];
}

// Theming is done with two mutually exclusive classes on <html>:
// `dark` drives every dark: utility, `theme-mint` swaps the palette channels.
// `color-scheme` is set in CSS instead of inline, so dark mode keeps the native
// widget colors it always had.
export function applyTheme(theme) {
    if (typeof document === 'undefined') return;
    const normalized = normalizeTheme(theme);
    const root = document.documentElement;
    root.classList.toggle('dark', normalized === 'dark');
    root.classList.toggle('theme-mint', normalized === 'mint');
}
