/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        emerald: { 950: "#032f25", 900: "#064e3b", 800: "#08634b", 700: "#087653", 600: "#0b8a61" },
        gold: { 400: "#fbbf24", 500: "#f59e0b", 600: "#d97706" },
        slate: { 25: "#fbfdfe" }
      },
      fontFamily: { sans: ["Plus Jakarta Sans", "Inter", "sans-serif"] },
      boxShadow: {
        card: "0 12px 35px rgba(15, 23, 42, .055)",
        float: "0 22px 65px rgba(6, 78, 59, .15)"
      },
      borderRadius: { "4xl": "2rem" }
    }
  },
  plugins: []
};
