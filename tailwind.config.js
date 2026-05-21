/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ing: {
          orange: '#FD6200',
          light: '#FFD1B0',
          tint: '#FFF4EC',
        },
      },
    },
  },
  plugins: [],
}
