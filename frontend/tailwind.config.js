/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0d1117",
        surface: "#161b22",
        border: "#30363d",
        accent: "#58a6ff",
        success: "#3fb950",
        danger: "#f85149",
        warning: "#ffa657",
        muted: "#7d8590",
        "text-main": "#e6edf3",
      },
    },
  },
  plugins: [],
};
