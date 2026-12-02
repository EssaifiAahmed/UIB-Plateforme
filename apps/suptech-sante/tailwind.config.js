/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      colors: {
        /* ── SUPTECH Santé Primary (#0AAAC7) ───────────────────── */
        primary: {
          50: '#f0fbfe', /* Very light cyan tint for background */
          100: '#c1ebf3',
          200: '#83dae9',
          300: '#46c8dd',
          400: '#19bad4',
          500: '#0AAAC7',  /* Main Cyan Updated */
          600: '#099ab2',
          700: '#077689',
          800: '#055866',
          900: '#043f49',
          950: '#021f24',
        },
        /* ── SUPTECH Santé Secondary (#2E2C7F) ─────────────────── */
        secondary: {
          50: '#ebebf5',
          100: '#d1d0e8',
          200: '#a3a1d1',
          300: '#7573ba',
          400: '#5250a8',
          500: '#2E2C7F',  /* Main Indigo */
          600: '#252366',
          700: '#1c1a4d',
          800: '#131233',
          900: '#0a091a',
          950: '#05040d',
        },
        /* ── SUPTECH Santé Accent (#139E95) ────────────────────── */
        accent: {
          50: '#e7f6f5',
          100: '#bce6e4',
          200: '#7dcecc',
          300: '#3eb6b3',
          400: '#22a9a1',
          500: '#139E95',  /* Main Teal */
          600: '#0f7f77',
          700: '#0b6059',
          800: '#07403b',
          900: '#03201d',
        },
        /* ── Tinted Surface for Modern Look ─────────────────────── */
        surface: {
          0: '#f0fbfe',  /* Tinted White matching Main Cyan */
          50: '#f4f4fa',
          100: '#e9e9f5',
          200: '#dedef0',
          300: '#c5c5db',
          400: '#98a2b3',
          500: '#667085',
          800: '#1d2939',
          900: '#101828',
          950: '#0c111d',
        },
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        marquee: 'marquee 30s linear infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
}
