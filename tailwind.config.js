/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#fcfcfc',
        surface: '#ffffff',
        surfaceHover: '#f9fafb',
        primary: '#2563eb', // Blue 600
        secondary: '#4b5563', // Gray 600
        accent: '#3b82f6', // Blue 500
        textPrimary: '#111827', // Gray 900
        textSecondary: '#6b7280', // Gray 500
        border: '#e5e7eb', // Gray 200
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.05)',
        'soft-lg': '0 8px 30px rgba(0, 0, 0, 0.08)',
      }
    },
  },
  plugins: [],
}
