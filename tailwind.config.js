/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F7F3EC",
        ink: "#241E2B",
        plum: "#302936",
        lavender: "#C7B9E5",
        periwinkle: "#7E83D8",
        coral: "#E78673",
        butter: "#E8B85C",
        mist: "#C7D6DE"
      },
      fontFamily: {
        display: ["Newsreader Variable", "Newsreader", "Georgia", "serif"],
        sans: ["Manrope Variable", "Manrope", "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 18px 44px rgba(36, 30, 43, 0.08)",
        lift: "0 12px 26px rgba(36, 30, 43, 0.1)"
      }
    }
  },
  plugins: []
};
