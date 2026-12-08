/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "Inter", "sans-serif"]
      },
      colors: {
        canvas: "#FAF8F9",
        surface: "#FFFFFF",
        borderSoft: "#EFE7EB",
        plum: {
          50: "#FDF2F8",
          100: "#FCE7F3",
          200: "#FBCFE8",
          600: "#BE185D",
          700: "#9D174D",
          800: "#831843",
          900: "#500724"
        },
        expert: {
          50: "#F0FDFA",
          100: "#CCFBF1",
          200: "#99F6E4",
          600: "#0D9488",
          700: "#0F766E",
          800: "#115E59"
        }
      }
    }
  },
  plugins: []
};
