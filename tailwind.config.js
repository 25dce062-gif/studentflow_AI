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
        background: '#09090f',
        surface: '#12111d',
        surfaceHover: '#1a1829',
        primary: '#8b5cf6', // Violet 500
        secondary: '#94a3b8',
        accent: '#8b5cf6',
        darkBg: '#09090f',
        darkSurface: '#12111d',
        darkSurfaceHover: '#1a1829',
        darkBorder: 'rgba(255, 255, 255, 0.08)',
        textPrimary: '#f8fafc',
        textSecondary: '#94a3b8',
        border: 'rgba(255, 255, 255, 0.08)',
        purpleAccent: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#2e1065',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Outfit', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.25)',
        'soft-lg': '0 8px 30px rgba(0, 0, 0, 0.4)',
        'glow-purple': '0 0 30px rgba(139, 92, 246, 0.35)',
        'glow-purple-lg': '0 0 50px rgba(139, 92, 246, 0.55)',
        'glow-sm': '0 0 15px rgba(139, 92, 246, 0.25)',
      }
    },
  },
  plugins: [],
}
