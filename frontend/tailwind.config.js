/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      colors: {
        aurora: {
          mint: '#00F5A0',
          cyan: '#00D9F5',
          teal: '#10E7B2',
          purple: '#8B5CF6',
          rose: '#FF3366',
          amber: '#FFB800',
        },
        obsidian: {
          950: '#030708',
          900: '#060D10',
          850: '#0A1318',
          800: '#0F1D24',
          700: '#162832',
        }
      }
    },
  },
  plugins: [],
}
