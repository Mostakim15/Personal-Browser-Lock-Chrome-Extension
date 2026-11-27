/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'natural-green': '#6D9773',
        'forest-green': '#0C3B2E',
        'warm-brown': '#BB8A52',
        'golden-yellow': '#FFBA00',
        'bg-main': '#F3F4EE',
        'card-bg': '#FFFFFF',
        'primary-text': '#26352D',
        'soft-border': '#DDE5DA',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Oxygen', 'Ubuntu', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(12, 59, 46, 0.08)',
        'premium': '0 10px 30px -5px rgba(12, 59, 46, 0.12), 0 4px 6px -2px rgba(12, 59, 46, 0.04)',
        'card': '0 2px 8px rgba(12, 59, 46, 0.04), 0 1px 2px rgba(12, 59, 46, 0.06)'
      }
    },
  },
  plugins: [],
}
