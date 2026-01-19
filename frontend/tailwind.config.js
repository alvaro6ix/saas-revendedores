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
        primary: {
          DEFAULT: '#10B981',
          hover: '#059669',
        },
        dark: {
          bg: '#09090b',
          card: '#18181b',
          input: '#27272a'
        }
      },
    },
  },
  plugins: [],
}