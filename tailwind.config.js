const tokens = require('./src/shared/ui/theme/tokens.json');

// Each semantic color reads the `--color-<name>` variable that ThemeRoot sets,
// so one class follows the scheme, and opacity
// modifiers such as `bg-primary/50` still work.
const colors = Object.fromEntries(
  Object.keys(tokens.light).map((name) => [name, `rgb(var(--color-${name}) / <alpha-value>)`]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      // The same name as `DISPLAY_FONT` in `src/shared/ui/theme/fonts.ts`, loaded at the root.
      fontFamily: { display: 'Figtree' },
      // Display type in sp. No line heights: Android scales a large line height less than
      // its font size, which cuts off descenders at large font scales. Body text uses the
      // default scale (`text-base` is 16).
      fontSize: {
        display: '28px',
        headline: '26px',
        title: '22px',
        timer: '44px',
      },
      // Pills use `rounded-full`.
      borderRadius: {
        cover: '12px',
        card: '20px',
        sheet: '28px',
      },
    },
  },
  plugins: [],
};
