/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#dc2626',
          600: '#b91c1c',
          700: '#991b1b',
          800: '#7f1d1d',
          900: '#450a0a',
          950: '#2a0a0a',
        },
        safety: {
          amber: '#d97706',
          yellow: '#ca8a04',
          green: '#166534',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 3px 0 rgb(28 25 23 / 0.08), 0 1px 2px -1px rgb(28 25 23 / 0.06)',
        'panel-dark': '0 4px 24px -4px rgb(0 0 0 / 0.45)',
      },
      backgroundImage: {
        'safety-stripes':
          'repeating-linear-gradient(-45deg, #ca8a04, #ca8a04 8px, #991b1b 8px, #991b1b 16px)',
        'auth-grid':
          'linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px)',
      },
      backgroundSize: {
        'auth-grid': '32px 32px',
      },
    },
  },
  plugins: [],
};
