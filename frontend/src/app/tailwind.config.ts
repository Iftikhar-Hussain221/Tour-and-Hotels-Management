import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}", // only if you add this later
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
