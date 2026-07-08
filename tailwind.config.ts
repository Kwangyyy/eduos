import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d9eaff",
          200: "#bcd9ff",
          300: "#8ec1ff",
          400: "#589fff",
          500: "#317bf6",
          600: "#1e5eeb",
          700: "#1849d0",
          800: "#1a3ea8",
          900: "#1b3885",
        },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Prompt", "Sarabun", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
