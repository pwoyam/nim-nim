/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F3EFE5",
        ink: "#211C18",
        tomato: "#D94B3D",
        aged: "#E7D9BD",
      },
      boxShadow: {
        'offset-sm': '3px 3px 0px 0px #211C18',
        'offset': '5px 5px 0px 0px #211C18',
        'offset-lg': '8px 8px 0px 0px #211C18',
      },
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        display: ['Fredoka', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
