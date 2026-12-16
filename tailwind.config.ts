import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/context/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas, #F4F1EC)",
        surface: "var(--bg-surface, #EAE5DC)",
        card: "var(--bg-card, #FAF8F4)",
        ink: {
          DEFAULT: "var(--ink-primary, #141311)",
          muted: "var(--ink-muted, #5B5750)",
        },
        hairline: "var(--border-hairline, #D8D1C5)",
        forest: {
          DEFAULT: "var(--accent-primary, #223F30)",
          hover: "#182E22",
        },
        status: {
          available: "var(--status-available, #223F30)",
          reserved: "var(--status-reserved, #9A6316)",
          "reserved-bg": "#F7ECD7",
          sold: "var(--status-sold, #9B2C2C)",
          "sold-bg": "#F7E3E3",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
