import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#b9dffd",
          300: "#7cc5fb",
          400: "#36a8f6",
          500: "#0c8de7",
          600: "#0070c5",
          700: "#0059a0",
          800: "#054c84",
          900: "#0a3f6e",
          950: "#072849",
        },
      },
    },
  },
  plugins: [],
};
export default config;
