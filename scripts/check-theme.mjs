// Verification for the mint theme switcher, palette and gradients.
// Run: node scripts/check-theme.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const classes = new Set(['dark']);
globalThis.document = {
    documentElement: {
        classList: {
            toggle(name, on) {
                if (on) classes.add(name);
                else classes.delete(name);
            },
        },
    },
};

const { THEMES, THEME_META, nextTheme, normalizeTheme, applyTheme } = await import('../src/utils/theme.js');

// 1. Cycle order is dark -> light -> mint -> dark
assert.deepEqual(THEMES, ['dark', 'light', 'mint']);
assert.equal(nextTheme('dark'), 'light');
assert.equal(nextTheme('light'), 'mint');
assert.equal(nextTheme('mint'), 'dark');

// 2. Unknown / missing stored values fall back to dark, never crash
assert.equal(normalizeTheme('weird'), 'dark');
assert.equal(normalizeTheme(null), 'dark');
assert.equal(normalizeTheme(undefined), 'dark');
assert.equal(normalizeTheme(''), 'dark');
assert.equal(normalizeTheme('light'), 'light');
assert.equal(normalizeTheme('mint'), 'mint');

// 3. Every theme has an icon and an i18n label key
for (const theme of THEMES) {
    assert.ok(THEME_META[theme].icon, `missing icon for ${theme}`);
    assert.match(THEME_META[theme].labelKey, /^common\./, `bad label key for ${theme}`);
}

// 4. Applying themes toggles exactly one class on <html> (dark mode unchanged)
applyTheme('mint');
assert.equal(classes.has('theme-mint'), true);
assert.equal(classes.has('dark'), false);

applyTheme('light');
assert.equal(classes.has('theme-mint'), false);
assert.equal(classes.has('dark'), false);

applyTheme('dark');
assert.equal(classes.has('theme-mint'), false);
assert.equal(classes.has('dark'), true);

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const tailwindConfig = readFileSync(new URL('../tailwind.config.js', import.meta.url), 'utf8');
const block = (selector) => {
    const match = css.match(new RegExp(`${selector}\\s*\\{([\\s\\S]*?)\\n  \\}`));
    assert.ok(match, `globals.css must contain a ${selector} block`);
    return match[1];
};
const channels = (body) => {
    const found = {};
    for (const [, name, value] of body.matchAll(/--c-([\w-]+):\s*([\d]+ [\d]+ [\d]+);/g)) found[name] = value;
    return found;
};

// 5. Light is untouched: :root carries the original palette verbatim…
assert.deepEqual(channels(block(':root')), {
    white: '255 255 255',
    'gray-50': '249 250 251',
    'gray-100': '243 244 246',
    'gray-200': '229 231 235',
    'gray-300': '209 213 219',
    'gray-400': '156 163 175',
    'gray-500': '107 114 128',
    'gray-600': '75 85 99',
    'gray-700': '55 65 81',
    'gray-800': '31 41 55',
    'gray-900': '17 24 39',
    'gray-950': '3 7 18',
    'primary-50': '245 247 255',
    'primary-100': '235 240 255',
    'primary-200': '214 224 255',
    'primary-300': '184 201 255',
    'primary-400': '143 163 255',
    'primary-500': '102 126 234',
    'primary-600': '85 104 211',
    'primary-700': '68 81 184',
    'primary-800': '52 61 148',
    'primary-900': '42 49 119',
    'primary-950': '30 27 75',
});

// …and dark never redefines a channel: it relies on `dark:` utilities alone.
assert.ok(!/--c-[\w-]+:/.test(block('.dark')), '.dark must not redefine palette channels');

// 6. Gradients are variables, so classes built with @apply follow the theme.
assert.match(tailwindConfig, /'gradient-primary': 'var\(--gradient-primary\)'/);
assert.match(tailwindConfig, /'gradient-mesh': 'var\(--gradient-mesh\)'/);
assert.match(block(':root'), /--gradient-primary:/);
assert.match(block(':root'), /--gradient-mesh:/);
const mintBody = block('.theme-mint');
assert.match(mintBody, /--gradient-primary:/);
assert.match(mintBody, /--gradient-mesh:/);
assert.ok(!/667eea|764ba2/.test(mintBody), '.theme-mint must not keep indigo/purple gradients');

// 7. Contrast of the mint palette, read from the stylesheet itself.
const palette = {};
for (const [name, value] of Object.entries(channels(mintBody))) {
    palette[name] = value.split(' ').map((n) => Number(n).toString(16).padStart(2, '0')).join('');
}
assert.ok(palette['gray-900'] && palette['primary-500'], 'mint palette channels missing');

const luminance = (hex) => {
    const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((v) => {
        const c = parseInt(v, 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

const checks = [
    ['body text on page background', palette['gray-900'], palette['gray-50'], 7],
    ['secondary text on page background', palette['gray-500'], palette['gray-50'], 4.5],
    ['accent text on page background', palette['primary-600'], palette['gray-50'], 4.5],
    ['link on card surface', palette['primary-600'], palette.white, 4.5],
    ['muted placeholder on card surface', palette['gray-400'], palette.white, 3],
    // Parity with the shipped light theme (white on primary-500 is 3.7:1 there too).
    ['white on accent fill', palette.white, palette['primary-500'], 3],
    ['white on button gradient', palette.white, palette['primary-600'], 4.5],
];
for (const [name, fg, bg, min] of checks) {
    const ratio = contrast(fg, bg);
    assert.ok(ratio >= min, `${name}: ${ratio.toFixed(2)}:1 < ${min}:1`);
    console.log(`  ok  ${name}: ${ratio.toFixed(2)}:1 (min ${min})`);
}

console.log('theme checks passed');
