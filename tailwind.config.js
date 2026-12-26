/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f7',
          100: '#d7e1ed',
          200: '#b0c3db',
          600: '#1a3f6b',
          700: '#133256',
          800: '#0b2545',
          900: '#071930'
        },
        saffron: {
          50: '#fff8ec',
          100: '#ffefd0',
          200: '#ffdca0',
          500: '#d97706',
          600: '#c2610c',
          700: '#9a4a0a'
        },
        ivory: {
          50: '#ffffff',
          100: '#fafafa',
          200: '#f5f3ee',
          300: '#eae6dc'
        }
      },
      fontFamily: {
        serif: ['"Literata"', '"Charter"', '"Georgia"', '"Cambria"', 'serif'],
        sans: ['"Inter"', '"Barlow"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        mono: ['ui-monospace', '"SFMono-Regular"', '"Menlo"', 'monospace']
      }
    }
  },
  plugins: []
};
