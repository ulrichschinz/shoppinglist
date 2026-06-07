/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dunkles, ruhiges Theme — gut bei Tageslicht im Supermarkt.
        bg: '#0f172a',
        surface: '#1e293b',
        accent: '#22c55e',
      },
    },
  },
  plugins: [],
};
