/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        "warm-brown": {
          DEFAULT: "#8B6914",
          50: "#FDF8ED",
          100: "#FAF0D4",
          200: "#F5E0A8",
          300: "#EFCB71",
          400: "#E8B13C",
          500: "#8B6914",
          600: "#735810",
          700: "#5A450D",
          800: "#42320A",
          900: "#2A1F06",
        },
        cream: {
          DEFAULT: "#FDF8F3",
          50: "#FFFEFC",
          100: "#FEFBF7",
          200: "#FBF3E8",
          300: "#F8E9D7",
          400: "#F5DFC6",
          500: "#FDF8F3",
          600: "#E8D0B0",
          700: "#C9A97F",
          800: "#A88452",
          900: "#6B5433",
        },
        "forest-green": {
          DEFAULT: "#4A7C59",
          50: "#EEF5F1",
          100: "#D6E7DC",
          200: "#AECFBA",
          300: "#86B798",
          400: "#5E9F76",
          500: "#4A7C59",
          600: "#3B6347",
          700: "#2C4A35",
          800: "#1D3224",
          900: "#0E1912",
        },
        "burnt-sienna": {
          DEFAULT: "#A0522D",
          50: "#F8EEEA",
          100: "#F0D9CF",
          200: "#E0B39F",
          300: "#D18D6F",
          400: "#C1673F",
          500: "#A0522D",
          600: "#824224",
          700: "#61311B",
          800: "#412112",
          900: "#201009",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', "serif"],
        sans: ['"Noto Sans SC"', "sans-serif"],
      },
      boxShadow: {
        "warm-sm": "0 1px 3px rgba(139, 105, 20, 0.1)",
        "warm-md": "0 4px 6px rgba(139, 105, 20, 0.1), 0 2px 4px rgba(139, 105, 20, 0.06)",
        "warm-lg": "0 10px 15px rgba(139, 105, 20, 0.1), 0 4px 6px rgba(139, 105, 20, 0.05)",
        "warm-xl": "0 20px 25px rgba(139, 105, 20, 0.15), 0 10px 10px rgba(139, 105, 20, 0.04)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-down": {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out",
        "fade-in-up": "fade-in-up 0.4s ease-out",
        "fade-in-down": "fade-in-down 0.4s ease-out",
        "slide-in-right": "slide-in-right 0.3s ease-out",
        "scale-in": "scale-in 0.25s ease-out",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
