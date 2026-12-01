/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf8f6',
          100: '#f2e8e5',
          500: '#8c5a3c',
          700: '#5c3a24',
          900: '#2d1b10'
        }
      }
    }
  },
  plugins: []
};