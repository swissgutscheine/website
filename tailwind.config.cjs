/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.js', './public/app.js', './server.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'] },
      colors: { brand: { DEFAULT: '#e30613', dark: '#b8050f' } }
    }
  },
  plugins: []
};
