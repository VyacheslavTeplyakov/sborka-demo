/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--paper)',
        surface: 'var(--surface)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        field: 'var(--field)',
        accent: 'var(--accent)',
        hot: 'var(--hot)',
        warm: 'var(--warm)',
        good: 'var(--good)',
        mint: 'var(--mint)',
      },
      borderRadius: {
        panel: '16px',
        field: '13px',
        thumb: '11px',
        btn: '15px',
        sheet: '27px',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Inter"',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
