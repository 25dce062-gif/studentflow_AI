/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#fcfcfc',
        surface: '#ffffff',
        surfaceHover: '#f9fafb',
        primary: '#2563eb', // Blue 600
        secondary: '#4b5563', // Gray 600
        accent: '#f97316', // Orange 500
        brandOrange: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        darkBg: '#090d16',
        darkSurface: '#111827',
        darkSurfaceHover: '#1f2937',
        darkBorder: '#1f2937',
        textPrimary: '#111827', // Gray 900
        textSecondary: '#6b7280', // Gray 500
        border: '#e5e7eb', // Gray 200
      },
      fontFamily: {
        sans: ['Inter', 'Outfit', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.05)',
        'soft-lg': '0 8px 30px rgba(0, 0, 0, 0.08)',
        'glow-orange': '0 0 25px rgba(249, 115, 22, 0.35)',
        'glow-blue': '0 0 25px rgba(37, 99, 235, 0.35)',
      }
    },
  },
  plugins: [],
}
